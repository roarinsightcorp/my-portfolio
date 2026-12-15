from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import sqlite3
import uuid
from contextlib import asynccontextmanager, closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal
from urllib.parse import quote, urlparse

from cryptography.fernet import Fernet, InvalidToken
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.exceptions import RefreshError
from google.auth.transport.requests import Request as GoogleAuthRequest
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from google_auth_oauthlib.flow import Flow
from oauthlib.oauth2.rfc6749.errors import OAuth2Error
from pydantic import BaseModel, Field, ValidationError, field_validator
from requests.exceptions import RequestException
from starlette.staticfiles import StaticFiles

from decision_makers import WebSearchError, extract_candidate_details, search_brave
from company_research import build_research_queries, extract_research_facts
from gmail_ingestion import parse_alert_content, parse_alert_message
from structured_extraction import (
    ExtractionError,
    extract_alert_fields,
    extract_research_people,
)
from application_generation import generate_application_materials


logger = logging.getLogger(__name__)
GMAIL_SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"]

RESEARCH_STATUSES = (
    "new",
    "collating_resources",
    "collating_completed",
    "searching_personnel",
    "searching_personnel_parameters",
    "search_completed",
    "record_parameters_complete",
    "categorizing_record",
    "category_completed",
    "analyzing_to_find_offers",
    "offers_found",
)

RESEARCH_TRANSITIONS = {
    current: {following}
    for current, following in zip(RESEARCH_STATUSES, RESEARCH_STATUSES[1:])
}
RESEARCH_TRANSITIONS["offers_found"] = set()

OUTREACH_STATUSES = (
    "not_started",
    "generating_cold_email",
    "cold_email_awaiting_approval",
    "email_approved",
    "email_sent",
    "awaiting_response",
    "follow_up_is_due",
    "follow_up_generated_awaiting_approval",
    "follow_up_approved",
    "follow_up_email_sent",
    "closed",
    "suppressed",
)

PASSWORD_N = 2**14
PASSWORD_R = 8
PASSWORD_P = 1
TOKEN_LIFETIME = timedelta(days=7)
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
INBOUND_EMAIL_PATTERN = re.compile(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", re.IGNORECASE)
MAX_INBOUND_WEBHOOK_BYTES = 1_000_000
bearer_scheme = HTTPBearer(auto_error=False)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def timestamp() -> str:
    return utc_now().isoformat()


def inbound_email_domain() -> str:
    domain = os.environ.get(
        "INBOUND_EMAIL_DOMAIN", "inbound.leadsrein.com"
    ).strip().lower().rstrip(".")
    if not re.fullmatch(
        r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}",
        domain,
    ):
        raise ValueError("INBOUND_EMAIL_DOMAIN must be a valid DNS hostname.")
    return domain


def new_inbound_alias() -> str:
    return f"lr-{secrets.token_hex(10)}@{inbound_email_domain()}"


def validate_source_url(value: str | None) -> str | None:
    if value is None:
        return None
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ValueError("Source URLs must use HTTPS.")
    return value


def hash_password(password: str, salt: bytes | None = None) -> tuple[str, str]:
    salt_bytes = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt_bytes,
        n=PASSWORD_N,
        r=PASSWORD_R,
        p=PASSWORD_P,
    )
    return salt_bytes.hex(), digest.hex()


def verify_password(password: str, salt_hex: str, expected_hash: str) -> bool:
    _, actual_hash = hash_password(password, bytes.fromhex(salt_hex))
    return hmac.compare_digest(actual_hash, expected_hash)


def apply_structured_extraction(parsed: dict) -> dict:
    """Use optional AI extraction, retaining only fields with source-text evidence."""
    try:
        extracted = extract_alert_fields(str(parsed.get("body_excerpt", "")))
    except ExtractionError:
        logger.warning("Structured alert extraction failed; keeping the heuristic extraction. %s", exc)
        return parsed
    if not extracted:
        return parsed
    logger.info(
        "Evidence-checked AI extraction applied to alert (%d fields).",
        len(extracted),
    )

    for field in ("company_guess", "job_title", "location"):
        if extracted.get(field):
            parsed[field] = extracted[field]
    if extracted.get("company_guess"):
        existing = parsed.get("companies", [])
        primary = dict(existing[0]) if existing else {"name": extracted["company_guess"]}
        primary["name"] = extracted["company_guess"]
        for source_field, target_field in (
            ("industry", "industry"),
            ("company_summary", "summary"),
        ):
            if extracted.get(source_field):
                primary[target_field] = extracted[source_field]
        parsed["companies"] = [primary]
    elif parsed.get("companies"):
        primary = dict(parsed["companies"][0])
        for source_field, target_field in (
            ("industry", "industry"),
            ("company_summary", "summary"),
        ):
            if extracted.get(source_field):
                primary[target_field] = extracted[source_field]
        parsed["companies"][0] = primary
    return parsed


class Database:
    def __init__(self, path: Path):
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.connect()) as connection:
            connection.executescript(
                """
                PRAGMA journal_mode = WAL;
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    email TEXT NOT NULL UNIQUE,
                    password_salt TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    inbound_alias TEXT UNIQUE,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    expires_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS business_profiles (
                    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                    business_name TEXT NOT NULL DEFAULT '',
                    truth_document TEXT NOT NULL DEFAULT '',
                    verified_capabilities TEXT NOT NULL DEFAULT '[]',
                    updated_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS companies (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    name TEXT NOT NULL,
                    website TEXT NOT NULL DEFAULT '',
                    industry TEXT NOT NULL DEFAULT '',
                    category TEXT NOT NULL DEFAULT '',
                    tags TEXT NOT NULL DEFAULT '[]',
                    summary TEXT NOT NULL DEFAULT '',
                    hiring_signal TEXT NOT NULL DEFAULT '',
                    source_url TEXT,
                    research_status TEXT NOT NULL DEFAULT 'new',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    UNIQUE(owner_id, name, website)
                );
                CREATE TABLE IF NOT EXISTS contacts (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    full_name TEXT NOT NULL DEFAULT '',
                    role TEXT NOT NULL DEFAULT '',
                    email TEXT NOT NULL,
                    source_url TEXT NOT NULL,
                    source_type TEXT NOT NULL,
                    verified INTEGER NOT NULL DEFAULT 0,
                    do_not_contact INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    UNIQUE(owner_id, email)
                );
                CREATE TABLE IF NOT EXISTS decision_maker_sources (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    source_title TEXT NOT NULL,
                    source_url TEXT NOT NULL,
                    snippet TEXT NOT NULL DEFAULT '',
                    candidate_name TEXT NOT NULL DEFAULT '',
                    candidate_role TEXT NOT NULL DEFAULT '',
                    public_email TEXT NOT NULL DEFAULT '',
                    provider TEXT NOT NULL DEFAULT 'brave_search',
                    contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
                    searched_at TEXT NOT NULL,
                    UNIQUE(owner_id, company_id, source_url)
                );
                CREATE TABLE IF NOT EXISTS decision_maker_search_runs (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    searched_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS company_research_facts (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    kind TEXT NOT NULL,
                    value TEXT NOT NULL,
                    label TEXT NOT NULL DEFAULT '',
                    confidence TEXT NOT NULL DEFAULT 'low',
                    source_title TEXT NOT NULL DEFAULT '',
                    source_url TEXT NOT NULL,
                    evidence TEXT NOT NULL DEFAULT '',
                    provider TEXT NOT NULL DEFAULT 'brave_search',
                    first_seen_at TEXT NOT NULL,
                    last_seen_at TEXT NOT NULL,
                    UNIQUE(owner_id, company_id, kind, value, source_url)
                );
                CREATE TABLE IF NOT EXISTS company_people (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    full_name TEXT NOT NULL,
                    role TEXT NOT NULL,
                    category TEXT NOT NULL,
                    confidence TEXT NOT NULL DEFAULT 'low',
                    source_title TEXT NOT NULL DEFAULT '',
                    source_url TEXT NOT NULL,
                    evidence TEXT NOT NULL DEFAULT '',
                    provider TEXT NOT NULL DEFAULT 'brave_search',
                    first_seen_at TEXT NOT NULL,
                    last_seen_at TEXT NOT NULL,
                    UNIQUE(owner_id, company_id, full_name, role, source_url)
                );
                CREATE TABLE IF NOT EXISTS drafts (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    contact_id TEXT NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
                    subject TEXT NOT NULL,
                    body TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'cold_email_awaiting_approval',
                    approved_at TEXT,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS gmail_oauth_states (
                    state_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    encrypted_code_verifier BLOB,
                    expires_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS gmail_integrations (
                    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                    encrypted_credentials BLOB NOT NULL,
                    connected_email TEXT NOT NULL,
                    connected_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS job_alerts (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    message_id TEXT NOT NULL,
                    sender TEXT NOT NULL DEFAULT '',
                    subject TEXT NOT NULL DEFAULT '',
                    received_at TEXT NOT NULL DEFAULT '',
                    company_guess TEXT NOT NULL DEFAULT '',
                    job_title TEXT NOT NULL DEFAULT '',
                    location TEXT NOT NULL DEFAULT '',
                    website_candidates TEXT NOT NULL DEFAULT '[]',
                    body_excerpt TEXT NOT NULL DEFAULT '',
                    source_type TEXT NOT NULL DEFAULT 'gmail',
                    status TEXT NOT NULL DEFAULT 'needs_review',
                    company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
                    created_at TEXT NOT NULL,
                    UNIQUE(user_id, message_id)
                );
                CREATE TABLE IF NOT EXISTS job_alert_companies (
                    alert_id TEXT NOT NULL REFERENCES job_alerts(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    PRIMARY KEY (alert_id, company_id)
                );
                CREATE TABLE IF NOT EXISTS job_opportunities (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    alert_id TEXT NOT NULL REFERENCES job_alerts(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    job_title TEXT NOT NULL,
                    location TEXT NOT NULL DEFAULT '',
                    source_url TEXT NOT NULL,
                    position INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    UNIQUE(owner_id, alert_id, source_url)
                );
                CREATE TABLE IF NOT EXISTS research_jobs (
                    id TEXT PRIMARY KEY,
                    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                    status TEXT NOT NULL DEFAULT 'queued',
                    attempts INTEGER NOT NULL DEFAULT 0,
                    next_attempt_at TEXT NOT NULL,
                    last_error TEXT NOT NULL DEFAULT '',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS job_seeker_profiles (
                    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                    full_name TEXT NOT NULL DEFAULT '', contact_email TEXT NOT NULL DEFAULT '',
                    phone TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '',
                    professional_summary TEXT NOT NULL DEFAULT '', skills_json TEXT NOT NULL DEFAULT '[]',
                    cv_encrypted BLOB, cv_filename TEXT NOT NULL DEFAULT '',
                    ai_processing_consent INTEGER NOT NULL DEFAULT 0,
                    auto_generate INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS application_materials (
                    id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    alert_id TEXT NOT NULL REFERENCES job_alerts(id) ON DELETE CASCADE,
                    company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
                    materials_json TEXT NOT NULL, created_at TEXT NOT NULL,
                    UNIQUE(owner_id, alert_id)
                );
                CREATE TABLE IF NOT EXISTS application_jobs (
                    id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    alert_id TEXT NOT NULL REFERENCES job_alerts(id) ON DELETE CASCADE,
                    status TEXT NOT NULL DEFAULT 'queued', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
                    UNIQUE(owner_id, alert_id)
                );
                CREATE INDEX IF NOT EXISTS companies_owner_idx
                    ON companies(owner_id, updated_at);
                CREATE INDEX IF NOT EXISTS contacts_company_idx
                    ON contacts(owner_id, company_id);
                CREATE INDEX IF NOT EXISTS decision_maker_sources_company_idx
                    ON decision_maker_sources(owner_id, company_id, searched_at);
                CREATE INDEX IF NOT EXISTS decision_maker_search_runs_owner_idx
                    ON decision_maker_search_runs(owner_id, searched_at);
                CREATE INDEX IF NOT EXISTS drafts_owner_idx
                    ON drafts(owner_id, created_at);
                CREATE INDEX IF NOT EXISTS job_alerts_owner_idx
                    ON job_alerts(user_id, created_at);
                CREATE INDEX IF NOT EXISTS job_alert_companies_company_idx
                    ON job_alert_companies(company_id);
                CREATE INDEX IF NOT EXISTS job_opportunities_alert_idx
                    ON job_opportunities(owner_id, alert_id, created_at);
                CREATE INDEX IF NOT EXISTS research_jobs_queue_idx
                    ON research_jobs(status, next_attempt_at, created_at);
                CREATE INDEX IF NOT EXISTS company_research_facts_company_idx
                    ON company_research_facts(owner_id, company_id, kind);
                CREATE INDEX IF NOT EXISTS company_people_company_idx
                    ON company_people(owner_id, company_id, category);
                """
            )
            user_columns = {
                row["name"] for row in connection.execute("PRAGMA table_info(users)")
            }
            if "inbound_alias" not in user_columns:
                connection.execute("ALTER TABLE users ADD COLUMN inbound_alias TEXT")
            job_alert_columns = {
                row["name"] for row in connection.execute("PRAGMA table_info(job_alerts)")
            }
            if "source_type" not in job_alert_columns:
                connection.execute(
                    "ALTER TABLE job_alerts ADD COLUMN source_type TEXT NOT NULL DEFAULT 'gmail'"
                )
            domain = inbound_email_domain()
            legacy_users = connection.execute(
                "SELECT id FROM users WHERE inbound_alias IS NULL OR inbound_alias = ''"
            ).fetchall()
            for user in legacy_users:
                connection.execute(
                    "UPDATE users SET inbound_alias = ? WHERE id = ?",
                    (f"lr-{secrets.token_hex(10)}@{domain}", user["id"]),
                )
            connection.execute(
                "CREATE UNIQUE INDEX IF NOT EXISTS users_inbound_alias_idx ON users(inbound_alias)"
            )
            oauth_state_columns = {
                row["name"]
                for row in connection.execute("PRAGMA table_info(gmail_oauth_states)")
            }
            if "encrypted_code_verifier" not in oauth_state_columns:
                connection.execute(
                    "ALTER TABLE gmail_oauth_states ADD COLUMN encrypted_code_verifier BLOB"
                )
            opportunity_columns = {
                row["name"] for row in connection.execute("PRAGMA table_info(job_opportunities)")
            }
            if "position" not in opportunity_columns:
                connection.execute(
                    "ALTER TABLE job_opportunities ADD COLUMN position INTEGER NOT NULL DEFAULT 0"
                )
            connection.execute(
                """
                INSERT OR IGNORE INTO job_alert_companies (alert_id, company_id)
                SELECT id, company_id FROM job_alerts WHERE company_id IS NOT NULL
                """
            )
            connection.commit()

    def connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.path, timeout=10)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection


class CredentialsInput(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=12, max_length=256)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address.")
        return normalized


class LoginInput(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=256)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address.")
        return normalized


class ProfileInput(BaseModel):
    business_name: str = Field(min_length=1, max_length=200)
    truth_document: str = Field(min_length=1, max_length=50_000)
    verified_capabilities: list[str] = Field(min_length=1, max_length=30)

    @field_validator("business_name", "truth_document")
    @classmethod
    def require_nonempty_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank.")
        return cleaned

    @field_validator("verified_capabilities")
    @classmethod
    def clean_capabilities(cls, values: list[str]) -> list[str]:
        cleaned = list(dict.fromkeys(item.strip() for item in values if item.strip()))
        if not cleaned:
            raise ValueError("Add at least one capability supported by your truth document.")
        return cleaned


class JobSeekerProfileInput(BaseModel):
    full_name: str = Field(default="", max_length=200)
    contact_email: str = Field(default="", max_length=254)
    phone: str = Field(default="", max_length=80)
    location: str = Field(default="", max_length=200)
    professional_summary: str = Field(default="", max_length=5000)
    skills: list[str] = Field(default_factory=list, max_length=100)
    cv_text: str = Field(default="", max_length=100000)
    cv_base64: str = Field(default="", max_length=8_000_000)
    cv_filename: str = Field(default="", max_length=255)
    ai_processing_consent: bool = False
    auto_generate: bool = False

class CompanyInput(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    website: str = Field(default="", max_length=500)
    industry: str = Field(default="", max_length=150)
    category: str = Field(default="", max_length=150)
    tags: list[str] = Field(default_factory=list, max_length=30)
    summary: str = Field(default="", max_length=5_000)
    hiring_signal: str = Field(default="", max_length=2_000)
    source_url: str | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Company name cannot be blank.")
        return cleaned

    @field_validator("website", "source_url")
    @classmethod
    def validate_urls(cls, value: str | None) -> str | None:
        if not value:
            return value
        return validate_source_url(value)

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, values: list[str]) -> list[str]:
        return list(dict.fromkeys(item.strip() for item in values if item.strip()))


class CompanyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    website: str | None = Field(default=None, max_length=500)
    industry: str | None = Field(default=None, max_length=150)
    category: str | None = Field(default=None, max_length=150)
    tags: list[str] | None = Field(default=None, max_length=30)
    summary: str | None = Field(default=None, max_length=5_000)
    hiring_signal: str | None = Field(default=None, max_length=2_000)
    source_url: str | None = None

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Company name cannot be blank.")
        return cleaned

    @field_validator("website", "source_url")
    @classmethod
    def validate_urls(cls, value: str | None) -> str | None:
        if not value:
            return value
        return validate_source_url(value)

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, values: list[str] | None) -> list[str] | None:
        if values is None:
            return None
        return list(dict.fromkeys(item.strip() for item in values if item.strip()))


class GmailImportInput(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    max_results: int = Field(default=50, ge=1, le=100)

    @field_validator("query")
    @classmethod
    def clean_query(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Enter a Gmail search query.")
        return cleaned


class InboundEmailInput(BaseModel):
    recipient: str = Field(alias="To", min_length=3, max_length=2_000)
    message_id: str = Field(alias="MessageID", min_length=1, max_length=500)
    sender: str = Field(default="", alias="From", max_length=254)
    subject: str = Field(default="", alias="Subject", max_length=500)
    received_at: str = Field(default="", alias="Date", max_length=100)
    text_body: str = Field(default="", alias="TextBody", max_length=800_000)
    html_body: str = Field(default="", alias="HtmlBody", max_length=800_000)


class ContactInput(BaseModel):
    full_name: str = Field(default="", max_length=200)
    role: str = Field(default="", max_length=150)
    email: str = Field(min_length=3, max_length=254)
    source_url: str = Field(min_length=10, max_length=500)
    source_type: Literal["public_business_contact", "user_provided", "authorized_provider"]

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address.")
        return normalized

    @field_validator("source_url")
    @classmethod
    def require_https_source(cls, value: str) -> str:
        return validate_source_url(value) or value


class CurrentUser(BaseModel):
    id: str
    email: str


def row_to_dict(row: sqlite3.Row | None) -> dict | None:
    if row is None:
        return None
    result = dict(row)
    for key in ("tags", "verified_capabilities"):
        if key in result:
            result[key] = json.loads(result[key])
    for key in ("verified", "do_not_contact"):
        if key in result:
            result[key] = bool(result[key])
    return result


def create_app(database_path: Path | None = None) -> FastAPI:
    startup_handlers = []
    shutdown_handlers = []

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        for handler in startup_handlers:
            await handler()
        try:
            yield
        finally:
            for handler in reversed(shutdown_handlers):
                await handler()

    app = FastAPI(title="LeadsRein", version="0.2.0", lifespan=lifespan)
    db_path = database_path or Path(
        os.environ.get("LEAD_ENGINE_DB", "lead_engine.sqlite3")
    )
    app.state.database = Database(db_path)

    def auto_research_enabled() -> bool:
        return (
            os.environ.get("LEAD_ENGINE_AUTO_RESEARCH", "").strip().casefold()
            in {"1", "true", "yes", "on"}
            and bool(os.environ.get("BRAVE_SEARCH_API_KEY", "").strip())
        )

    def enqueue_auto_research(
        connection: sqlite3.Connection, owner_id: str, company_id: str
    ) -> None:
        if not auto_research_enabled():
            return
        active = connection.execute(
            """
            SELECT id FROM research_jobs
            WHERE owner_id = ? AND company_id = ?
              AND status IN ('queued', 'running', 'completed')
            LIMIT 1
            """,
            (owner_id, company_id),
        ).fetchone()
        if active is None:
            now = timestamp()
            connection.execute(
                """
                INSERT INTO research_jobs (
                    id, owner_id, company_id, status, next_attempt_at, created_at, updated_at
                ) VALUES (?, ?, ?, 'queued', ?, ?, ?)
                """,
                (str(uuid.uuid4()), owner_id, company_id, now, now, now),
            )

    def token_cipher() -> Fernet:
        key = os.environ.get("LEAD_ENGINE_TOKEN_ENCRYPTION_KEY", "").strip()
        if not key:
            raise HTTPException(
                status_code=503,
                detail="Private data encryption is not configured. Set LEAD_ENGINE_TOKEN_ENCRYPTION_KEY.",
            )
        try:
            return Fernet(key.encode("ascii"))
        except (ValueError, UnicodeEncodeError) as exc:
            raise HTTPException(
                status_code=503,
                detail="LEAD_ENGINE_TOKEN_ENCRYPTION_KEY is invalid.",
            ) from exc

    def gmail_client_secrets() -> Path:
        configured_path = os.environ.get("GOOGLE_OAUTH_CLIENT_SECRETS", "").strip()
        if not configured_path:
            raise HTTPException(
                status_code=503,
                detail="Gmail OAuth is not configured. Set GOOGLE_OAUTH_CLIENT_SECRETS to a Google OAuth web-client JSON file.",
            )
        path = Path(configured_path)
        if not path.is_file():
            raise HTTPException(
                status_code=503,
                detail="The configured Google OAuth client file was not found.",
            )
        return path

    def gmail_callback_uri() -> str:
        public_base_url = os.environ.get(
            "LEAD_ENGINE_PUBLIC_URL", "http://127.0.0.1:8765"
        ).rstrip("/")
        return f"{public_base_url}/integrations/gmail/callback"

    def make_gmail_flow(
        state: str | None = None,
        code_verifier: str | None = None,
    ) -> Flow:
        try:
            flow = Flow.from_client_secrets_file(
                str(gmail_client_secrets()),
                scopes=GMAIL_SCOPES,
                state=state,
                code_verifier=code_verifier,
                autogenerate_code_verifier=code_verifier is None,
            )
        except (OSError, ValueError) as exc:
            logger.exception("Unable to load Gmail OAuth client configuration")
            raise HTTPException(
                status_code=503,
                detail="The Google OAuth client configuration is invalid.",
            ) from exc
        flow.redirect_uri = gmail_callback_uri()
        return flow

    def gmail_credentials(connection: sqlite3.Connection, user_id: str) -> Credentials:
        integration = connection.execute(
            "SELECT encrypted_credentials FROM gmail_integrations WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if integration is None:
            raise HTTPException(status_code=409, detail="Connect a Gmail account first.")
        cipher = token_cipher()
        try:
            serialized = cipher.decrypt(integration["encrypted_credentials"]).decode("utf-8")
            credentials = Credentials.from_authorized_user_info(
                json.loads(serialized),
                scopes=GMAIL_SCOPES,
            )
        except (InvalidToken, UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
            logger.exception("Stored Gmail credentials could not be decrypted")
            raise HTTPException(
                status_code=500,
                detail="Stored Gmail credentials cannot be read. Reconnect Gmail.",
            ) from exc
        if credentials.expired and credentials.refresh_token:
            try:
                credentials.refresh(GoogleAuthRequest())
            except RefreshError as exc:
                raise HTTPException(
                    status_code=401,
                    detail="Gmail authorization expired or was revoked. Reconnect Gmail.",
                ) from exc
            encrypted = cipher.encrypt(credentials.to_json().encode("utf-8"))
            connection.execute(
                "UPDATE gmail_integrations SET encrypted_credentials = ? WHERE user_id = ?",
                (encrypted, user_id),
            )
            connection.commit()
        return credentials

    def current_user(
        request: Request,
        credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    ) -> CurrentUser:
        if credentials is None:
            raise HTTPException(status_code=401, detail="Sign in to continue.")
        token_hash = hashlib.sha256(credentials.credentials.encode("utf-8")).hexdigest()
        with closing(request.app.state.database.connect()) as connection:
            row = connection.execute(
                """
                SELECT users.id, users.email, sessions.expires_at
                FROM sessions
                JOIN users ON users.id = sessions.user_id
                WHERE sessions.token_hash = ?
                """,
                (token_hash,),
            ).fetchone()
        if row is None or datetime.fromisoformat(row["expires_at"]) <= utc_now():
            raise HTTPException(status_code=401, detail="Session expired. Sign in again.")
        return CurrentUser(id=row["id"], email=row["email"])

    def owned_company(connection: sqlite3.Connection, company_id: str, owner_id: str):
        row = connection.execute(
            "SELECT * FROM companies WHERE id = ? AND owner_id = ?",
            (company_id, owner_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Company not found.")
        return row

    def upsert_company_from_alert(
        connection: sqlite3.Connection,
        owner_id: str,
        alert: dict,
        details: dict,
        now: str,
    ) -> tuple[str, bool]:
        name = str(details.get("name", "")).strip()
        existing = connection.execute(
            """
            SELECT * FROM companies
            WHERE owner_id = ? AND name = ? COLLATE NOCASE
            ORDER BY created_at LIMIT 1
            """,
            (owner_id, name),
        ).fetchone()
        summary = details.get("summary") or alert.get("body_excerpt", "")
        hiring_signal = alert.get("job_title") or alert.get("subject", "")
        source_url = alert.get("source_url")
        if not source_url and alert.get("source_type", "gmail") == "gmail":
            source_url = (
                "https://mail.google.com/mail/u/0/#all/"
                + quote(str(alert["message_id"]), safe="")
            )
        extracted_tags = details.get("tags", [])
        if existing is None:
            company_id = str(uuid.uuid4())
            tags = list(dict.fromkeys(["job-alert", *extracted_tags]))
            connection.execute(
                """
                INSERT INTO companies (
                    id, owner_id, name, website, industry, category, tags, summary,
                    hiring_signal, source_url, research_status, created_at, updated_at
                ) VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, ?, 'collating_completed', ?, ?)
                """,
                (
                    company_id,
                    owner_id,
                    name,
                    details.get("industry", ""),
                    details.get("category", ""),
                    json.dumps(tags),
                    summary,
                    hiring_signal,
                    source_url,
                    now,
                    now,
                ),
            )
            return company_id, True

        updates: dict[str, str] = {}
        for field in ("industry", "category", "summary"):
            if not existing[field] and details.get(field):
                updates[field] = details[field]
        old_signals = [
            item.strip()
            for item in existing["hiring_signal"].splitlines()
            if item.strip()
        ]
        if hiring_signal and hiring_signal not in old_signals:
            updates["hiring_signal"] = "\n".join(
                (old_signals + [hiring_signal])[-10:]
            )[:2_000]
        tags = json.loads(existing["tags"])
        merged_tags = list(dict.fromkeys([*tags, "job-alert", *extracted_tags]))
        if merged_tags != tags:
            updates["tags"] = json.dumps(merged_tags[:30])
        if existing["research_status"] == "new":
            updates["research_status"] = "collating_completed"
        if updates:
            assignments = ", ".join(f"{field} = ?" for field in updates)
            connection.execute(
                f"UPDATE companies SET {assignments}, updated_at = ? WHERE id = ? AND owner_id = ?",
                [*updates.values(), now, existing["id"], owner_id],
            )
        return existing["id"], False

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/auth/register", status_code=status.HTTP_201_CREATED)
    def register(data: CredentialsInput, request: Request) -> dict[str, str]:
        user_id = str(uuid.uuid4())
        salt, password_hash = hash_password(data.password)
        token = secrets.token_urlsafe(32)
        now = timestamp()
        expires_at = (utc_now() + TOKEN_LIFETIME).isoformat()
        with closing(request.app.state.database.connect()) as connection:
            try:
                connection.execute(
                    """
                    INSERT INTO users (
                        id, email, password_salt, password_hash, inbound_alias, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        user_id,
                        data.email,
                        salt,
                        password_hash,
                        new_inbound_alias(),
                        now,
                    ),
                )
                connection.execute(
                    """
                    INSERT INTO business_profiles (user_id, updated_at)
                    VALUES (?, ?)
                    """,
                    (user_id, now),
                )
                connection.execute(
                    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
                    (
                        hashlib.sha256(token.encode("utf-8")).hexdigest(),
                        user_id,
                        expires_at,
                    ),
                )
                connection.commit()
            except sqlite3.IntegrityError as exc:
                connection.rollback()
                raise HTTPException(
                    status_code=409, detail="An account with that email already exists."
                ) from exc
        return {"access_token": token, "token_type": "bearer"}

    @app.post("/auth/login")
    def login(data: LoginInput, request: Request) -> dict[str, str]:
        with closing(request.app.state.database.connect()) as connection:
            user = connection.execute(
                "SELECT * FROM users WHERE email = ?", (data.email,)
            ).fetchone()
            if user is None or not verify_password(
                data.password, user["password_salt"], user["password_hash"]
            ):
                raise HTTPException(status_code=401, detail="Email or password is incorrect.")
            token = secrets.token_urlsafe(32)
            connection.execute(
                "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
                (
                    hashlib.sha256(token.encode("utf-8")).hexdigest(),
                    user["id"],
                    (utc_now() + TOKEN_LIFETIME).isoformat(),
                ),
            )
            connection.commit()
        return {"access_token": token, "token_type": "bearer"}

    @app.get("/integrations/gmail/status")
    def gmail_status(user: CurrentUser = Depends(current_user)) -> dict:
        with closing(app.state.database.connect()) as connection:
            row = connection.execute(
                "SELECT connected_email, connected_at FROM gmail_integrations WHERE user_id = ?",
                (user.id,),
            ).fetchone()
        return {
            "connected": row is not None,
            "email": row["connected_email"] if row else None,
            "connected_at": row["connected_at"] if row else None,
            "scope": "Gmail read-only",
        }

    @app.post("/integrations/gmail/connect")
    def gmail_connect(user: CurrentUser = Depends(current_user)) -> dict[str, str]:
        token_cipher()
        gmail_client_secrets()
        state = secrets.token_urlsafe(32)
        flow = make_gmail_flow(state)
        authorization_url, returned_state = flow.authorization_url(
            access_type="offline",
            include_granted_scopes="false",
            prompt="consent",
        )
        if returned_state != state:
            raise HTTPException(status_code=500, detail="Unable to initialise Gmail consent.")
        if not flow.code_verifier:
            raise HTTPException(status_code=500, detail="Unable to initialise secure Gmail consent.")
        encrypted_code_verifier = token_cipher().encrypt(
            flow.code_verifier.encode("ascii")
        )
        now = utc_now()
        with closing(app.state.database.connect()) as connection:
            connection.execute(
                "DELETE FROM gmail_oauth_states WHERE expires_at <= ?",
                (now.isoformat(),),
            )
            connection.execute(
                """
                INSERT INTO gmail_oauth_states (
                    state_hash, user_id, encrypted_code_verifier, expires_at
                ) VALUES (?, ?, ?, ?)
                """,
                (
                    hashlib.sha256(state.encode("utf-8")).hexdigest(),
                    user.id,
                    encrypted_code_verifier,
                    (now + timedelta(minutes=10)).isoformat(),
                ),
            )
            connection.commit()
        return {"authorization_url": authorization_url}

    @app.get("/integrations/gmail/callback", include_in_schema=False)
    def gmail_callback(
        state: str,
        code: str | None = None,
        error: str | None = None,
    ):
        state_hash = hashlib.sha256(state.encode("utf-8")).hexdigest()
        with closing(app.state.database.connect()) as connection:
            row = connection.execute(
                """
                SELECT user_id, expires_at, encrypted_code_verifier
                FROM gmail_oauth_states WHERE state_hash = ?
                """,
                (state_hash,),
            ).fetchone()
            if row is None or datetime.fromisoformat(row["expires_at"]) <= utc_now():
                raise HTTPException(status_code=400, detail="Gmail consent expired. Start again.")
            connection.execute(
                "DELETE FROM gmail_oauth_states WHERE state_hash = ?", (state_hash,)
            )
            connection.commit()
            user_id = row["user_id"]
            encrypted_code_verifier = row["encrypted_code_verifier"]
        if error:
            return RedirectResponse("/?gmail=denied", status_code=303)
        if not code:
            raise HTTPException(status_code=400, detail="Google did not return an authorization code.")
        if encrypted_code_verifier is None:
            raise HTTPException(
                status_code=400,
                detail="This Gmail consent attempt is incomplete. Start the connection again.",
            )
        try:
            code_verifier = token_cipher().decrypt(encrypted_code_verifier).decode("ascii")
        except (InvalidToken, UnicodeDecodeError) as exc:
            logger.exception("Stored Gmail PKCE verifier could not be decrypted")
            raise HTTPException(
                status_code=400,
                detail="This Gmail consent attempt could not be verified. Start the connection again.",
            ) from exc
        flow = make_gmail_flow(state, code_verifier=code_verifier)
        try:
            flow.fetch_token(code=code)
            credentials = flow.credentials
            granted_scopes = set(
                credentials.granted_scopes or credentials.scopes or ()
            )
            if granted_scopes != set(GMAIL_SCOPES):
                logger.warning("Rejecting Gmail OAuth grant with unexpected scopes")
                raise HTTPException(
                    status_code=403,
                    detail=(
                        "Google granted permissions beyond Gmail read-only. Revoke the "
                        "existing Google account grant and reconnect using a dedicated "
                        "LeadsRein OAuth client."
                    ),
                )
            service = build("gmail", "v1", credentials=credentials, cache_discovery=False)
            gmail_profile = service.users().getProfile(userId="me").execute()
        except (
            HttpError,
            OAuth2Error,
            RefreshError,
            RequestException,
            ValueError,
        ) as exc:
            logger.exception("Gmail OAuth callback failed")
            raise HTTPException(
                status_code=502,
                detail="Google could not complete Gmail authorization. Check the OAuth redirect URI and try again.",
            ) from exc
        connected_email = str(gmail_profile.get("emailAddress", "")).strip().lower()
        if not connected_email:
            raise HTTPException(
                status_code=502, detail="Google did not return the connected Gmail address."
            )
        encrypted_credentials = token_cipher().encrypt(
            credentials.to_json().encode("utf-8")
        )
        with closing(app.state.database.connect()) as connection:
            connection.execute(
                """
                INSERT INTO gmail_integrations (user_id, encrypted_credentials, connected_email, connected_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET
                    encrypted_credentials = excluded.encrypted_credentials,
                    connected_email = excluded.connected_email,
                    connected_at = excluded.connected_at
                """,
                (user_id, encrypted_credentials, connected_email, timestamp()),
            )
            connection.commit()
        return RedirectResponse("/?gmail=connected", status_code=303)

    @app.delete("/integrations/gmail")
    def gmail_disconnect(user: CurrentUser = Depends(current_user)) -> dict[str, bool]:
        with closing(app.state.database.connect()) as connection:
            connection.execute(
                "DELETE FROM gmail_integrations WHERE user_id = ?", (user.id,)
            )
            connection.commit()
        return {"disconnected": True}

    @app.post("/integrations/gmail/import")
    def gmail_import(
        data: GmailImportInput,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        with closing(app.state.database.connect()) as connection:
            credentials = gmail_credentials(connection, user.id)
            service = build("gmail", "v1", credentials=credentials, cache_discovery=False)
            message_refs: list[dict[str, str]] = []
            try:
                queries = [data.query]
                linkedin_from = re.search(r"\bfrom:\s*\(?linkedin\.com\)?", data.query, re.IGNORECASE)
                if linkedin_from and "jobalerts-noreply@linkedin.com" not in data.query.casefold() and not re.search(r"\bOR\b", data.query, re.IGNORECASE):
                    remaining_query = (data.query[:linkedin_from.start()] + data.query[linkedin_from.end():]).strip()
                    priority_query = "from:(jobalerts-noreply@linkedin.com)"
                    if remaining_query:
                        priority_query += f" {remaining_query}"
                    queries = [priority_query, data.query]
                seen_message_ids: set[str] = set()
                for gmail_query in queries:
                    page_token = None
                    while len(message_refs) < data.max_results:
                        page = service.users().messages().list(
                            userId="me",
                            q=gmail_query,
                            maxResults=min(100, data.max_results - len(message_refs)),
                            pageToken=page_token,
                        ).execute()
                        for reference in page.get("messages", []):
                            message_id = str(reference.get("id", ""))
                            if message_id and message_id not in seen_message_ids:
                                message_refs.append(reference)
                                seen_message_ids.add(message_id)
                        page_token = page.get("nextPageToken")
                        if not page_token or not page.get("messages"):
                            break
                    if len(message_refs) >= data.max_results:
                        break
                imported = 0
                skipped = 0
                companies_created = 0
                companies_linked = 0
                alerts_collated = 0
                unresolved = 0
                alerts_enriched = 0
                opportunities_saved = 0
                for message_ref in message_refs[: data.max_results]:
                    existing_alert = connection.execute(
                        "SELECT id FROM job_alerts WHERE user_id = ? AND message_id = ?",
                        (user.id, message_ref["id"]),
                    ).fetchone()
                    if existing_alert:
                        existing_jobs = connection.execute(
                            "SELECT 1 FROM job_opportunities WHERE owner_id = ? AND alert_id = ? LIMIT 1",
                            (user.id, existing_alert["id"]),
                        ).fetchone()
                        if existing_jobs:
                            skipped += 1
                            continue
                    message = service.users().messages().get(
                        userId="me",
                        id=message_ref["id"],
                        format="full",
                    ).execute()
                    parsed = parse_alert_message(message)
                    is_linkedin_job_alert = (
                        "jobalerts-noreply@linkedin.com" in parsed["sender"].casefold()
                        and bool(parsed.get("linkedin_jobs"))
                    )
                    if not is_linkedin_job_alert:
                        parsed = apply_structured_extraction(parsed)
                    if not parsed["message_id"]:
                        skipped += 1
                        continue
                    company_details = parsed["companies"]
                    alert_status = "collated_completed" if company_details else "unresolved"
                    now = timestamp()
                    if existing_alert:
                        alert_id = existing_alert["id"]
                        if not parsed.get("linkedin_jobs"):
                            skipped += 1
                            continue
                        connection.execute(
                            """
                            UPDATE job_alerts SET sender = ?, subject = ?, received_at = ?,
                                company_guess = ?, job_title = ?, location = ?, website_candidates = ?,
                                body_excerpt = ?, status = ?
                            WHERE id = ? AND user_id = ?
                            """,
                            (parsed["sender"], parsed["subject"], parsed["received_at"],
                             parsed["company_guess"], parsed["job_title"], parsed["location"],
                             json.dumps(parsed["website_candidates"]), parsed["body_excerpt"],
                             alert_status, alert_id, user.id),
                        )
                        alerts_enriched += 1
                    else:
                        alert_id = str(uuid.uuid4())
                        connection.execute(
                            """
                            INSERT INTO job_alerts (
                                id, user_id, message_id, sender, subject, received_at,
                                company_guess, job_title, location, website_candidates,
                                body_excerpt, status, created_at
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                            (alert_id, user.id, parsed["message_id"], parsed["sender"],
                             parsed["subject"], parsed["received_at"], parsed["company_guess"],
                             parsed["job_title"], parsed["location"],
                             json.dumps(parsed["website_candidates"]), parsed["body_excerpt"],
                             alert_status, now),
                        )
                        imported += 1
                    if not company_details:
                        unresolved += 1
                        continue
                    alert_data = {
                        "message_id": parsed["message_id"],
                        "subject": parsed["subject"],
                        "job_title": parsed["job_title"],
                        "body_excerpt": parsed["body_excerpt"],
                    }
                    company_ids: dict[str, str] = {}
                    titles_by_company: dict[str, list[str]] = {}
                    for position, opportunity in enumerate(parsed.get("linkedin_jobs", []), start=1):
                        key = opportunity["company_name"].casefold()
                        titles_by_company.setdefault(key, [])
                        if opportunity["job_title"] not in titles_by_company[key]:
                            titles_by_company[key].append(opportunity["job_title"])
                    primary_company_id = None
                    for details in company_details:
                        company_key = details["name"].casefold()
                        company_alert = dict(alert_data)
                        if titles_by_company.get(company_key):
                            company_alert["job_title"] = "; ".join(titles_by_company[company_key])[:1500]
                        company_id, created = upsert_company_from_alert(
                            connection, user.id, company_alert, details, now,
                        )
                        company_ids[company_key] = company_id
                        enqueue_auto_research(connection, user.id, company_id)
                        cursor = connection.execute(
                            """
                            INSERT OR IGNORE INTO job_alert_companies (alert_id, company_id)
                            VALUES (?, ?)
                            """,
                            (alert_id, company_id),
                        )
                        if cursor.rowcount:
                            companies_linked += 1
                        if created:
                            companies_created += 1
                        if primary_company_id is None:
                            primary_company_id = company_id
                    connection.execute(
                        "UPDATE job_alerts SET company_id = ? WHERE id = ? AND user_id = ?",
                        (primary_company_id, alert_id, user.id),
                    )
                    for opportunity in parsed.get("linkedin_jobs", []):
                        company_id = company_ids.get(opportunity["company_name"].casefold())
                        if not company_id:
                            continue
                        cursor = connection.execute(
                            """
                            INSERT OR IGNORE INTO job_opportunities (
                                id, owner_id, alert_id, company_id, job_title, location, source_url, position, created_at
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                            (str(uuid.uuid4()), user.id, alert_id, company_id,
                             opportunity["job_title"], opportunity["location"],
                             opportunity["source_url"], position, now),
                        )
                        opportunities_saved += cursor.rowcount
                    alerts_collated += 1
                connection.commit()
            except RefreshError as exc:
                connection.rollback()
                raise HTTPException(
                    status_code=401,
                    detail="Gmail authorization expired or was revoked. Reconnect Gmail.",
                ) from exc
            except HttpError as exc:
                connection.rollback()
                logger.exception("Gmail API import failed")
                raise HTTPException(
                    status_code=502,
                    detail="Gmail could not complete this search. Check the query and account permissions.",
                ) from exc
        return {
            "matched": len(message_refs[: data.max_results]),
            "imported": imported,
            "skipped": skipped,
            "companies_created": companies_created,
            "companies_linked": companies_linked,
            "alerts_collated": alerts_collated,
            "alerts_enriched": alerts_enriched,
            "opportunities_saved": opportunities_saved,
            "unresolved": unresolved,
            "max_results": data.max_results,
        }

    @app.get("/integrations/gmail/alerts")
    def list_gmail_alerts(user: CurrentUser = Depends(current_user)) -> list[dict]:
        with closing(app.state.database.connect()) as connection:
            legacy_alerts = connection.execute(
                """
                SELECT * FROM job_alerts
                WHERE user_id = ? AND status = 'needs_review'
                """,
                (user.id,),
            ).fetchall()
            for legacy_alert in legacy_alerts:
                details = {
                    "name": legacy_alert["company_guess"],
                    "industry": "",
                    "category": "",
                    "summary": "",
                    "tags": [],
                }
                if details["name"]:
                    company_id, _ = upsert_company_from_alert(
                        connection,
                        user.id,
                        dict(legacy_alert),
                        details,
                        timestamp(),
                    )
                    connection.execute(
                        """
                        INSERT OR IGNORE INTO job_alert_companies
                            (alert_id, company_id)
                        VALUES (?, ?)
                        """,
                        (legacy_alert["id"], company_id),
                    )
                    status = "collated_completed"
                else:
                    company_id = None
                    status = "unresolved"
                connection.execute(
                    """
                    UPDATE job_alerts SET status = ?, company_id = ?
                    WHERE id = ? AND user_id = ?
                    """,
                    (status, company_id, legacy_alert["id"], user.id),
                )
            if legacy_alerts:
                connection.commit()
            rows = connection.execute(
                """
                SELECT * FROM job_alerts
                WHERE user_id = ?
                ORDER BY CASE WHEN lower(sender) LIKE '%jobalerts-noreply@linkedin.com%' THEN 0 ELSE 1 END,
                         created_at DESC
                LIMIT 200
                """,
                (user.id,),
            ).fetchall()
            companies_by_alert: dict[str, list[dict[str, str]]] = {}
            company_rows = connection.execute(
                """
                SELECT jac.alert_id, c.id, c.name, c.research_status
                FROM job_alert_companies jac
                JOIN job_alerts ja ON ja.id = jac.alert_id
                JOIN companies c ON c.id = jac.company_id AND c.owner_id = ja.user_id
                WHERE ja.user_id = ?
                """,
                (user.id,),
            ).fetchall()
            for company_row in company_rows:
                companies_by_alert.setdefault(company_row["alert_id"], []).append(
                    {
                        "id": company_row["id"],
                        "name": company_row["name"],
                        "research_status": company_row["research_status"],
                    }
                )
            opportunity_rows = connection.execute(
                """
                SELECT jo.alert_id, jo.id, jo.job_title, jo.location, jo.source_url,
                       c.id AS company_id, c.name AS company_name
                FROM job_opportunities jo
                JOIN companies c ON c.id = jo.company_id AND c.owner_id = jo.owner_id
                WHERE jo.owner_id = ?
                ORDER BY jo.alert_id, jo.position, jo.created_at
                """,
                (user.id,),
            ).fetchall()
            opportunities_by_alert: dict[str, list[dict[str, str]]] = {}
            for opportunity_row in opportunity_rows:
                opportunities_by_alert.setdefault(opportunity_row["alert_id"], []).append(dict(opportunity_row))
        alerts = []
        for row in rows:
            alert = dict(row)
            alert["website_candidates"] = json.loads(alert["website_candidates"])
            alert["companies"] = companies_by_alert.get(alert["id"], [])
            alert["jobs"] = opportunities_by_alert.get(alert["id"], [])
            alerts.append(alert)
        return alerts

    @app.post("/integrations/gmail/alerts/{alert_id}/company")
    def create_company_from_alert(
        alert_id: str,
        data: CompanyInput,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        company_id = str(uuid.uuid4())
        now = timestamp()
        with closing(app.state.database.connect()) as connection:
            alert = connection.execute(
                "SELECT * FROM job_alerts WHERE id = ? AND user_id = ?",
                (alert_id, user.id),
            ).fetchone()
            if alert is None:
                raise HTTPException(status_code=404, detail="Job alert not found.")
            if alert["status"] != "needs_review":
                raise HTTPException(
                    status_code=409, detail="This job alert has already been reviewed."
                )
            source_url = data.source_url or (
                f"https://mail.google.com/mail/u/0/#all/{alert['message_id']}"
            )
            hiring_signal = data.hiring_signal or alert["job_title"] or alert["subject"]
            try:
                connection.execute(
                    """
                    INSERT INTO companies (
                        id, owner_id, name, website, industry, category, tags, summary,
                        hiring_signal, source_url, research_status, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)
                    """,
                    (
                        company_id,
                        user.id,
                        data.name,
                        data.website,
                        data.industry,
                        data.category,
                        json.dumps(data.tags),
                        data.summary,
                        hiring_signal,
                        source_url,
                        now,
                        now,
                    ),
                )
                connection.execute(
                    """
                    UPDATE job_alerts SET status = 'added', company_id = ?
                    WHERE id = ? AND user_id = ?
                    """,
                    (company_id, alert_id, user.id),
                )
                connection.execute(
                    """
                    INSERT OR IGNORE INTO job_alert_companies (alert_id, company_id)
                    VALUES (?, ?)
                    """,
                    (alert_id, company_id),
                )
                connection.commit()
            except sqlite3.IntegrityError as exc:
                connection.rollback()
                raise HTTPException(
                    status_code=409,
                    detail="This company already exists in your workspace or the record is invalid.",
                ) from exc
            row = owned_company(connection, company_id, user.id)
        return row_to_dict(row) or {}

    @app.post("/integrations/gmail/alerts/{alert_id}/dismiss")
    def dismiss_gmail_alert(
        alert_id: str,
        user: CurrentUser = Depends(current_user),
    ) -> dict[str, bool]:
        with closing(app.state.database.connect()) as connection:
            cursor = connection.execute(
                """
                UPDATE job_alerts SET status = 'dismissed'
                WHERE id = ? AND user_id = ? AND status IN ('needs_review', 'unresolved')
                """,
                (alert_id, user.id),
            )
            if not cursor.rowcount:
                raise HTTPException(
                    status_code=404, detail="Unreviewed job alert not found."
                )
            connection.commit()
        return {"dismissed": True}

    @app.get("/me")
    def get_me(user: CurrentUser = Depends(current_user)) -> dict:
        with closing(app.state.database.connect()) as connection:
            profile = connection.execute(
                "SELECT * FROM business_profiles WHERE user_id = ?", (user.id,)
            ).fetchone()
            account = connection.execute(
                "SELECT inbound_alias FROM users WHERE id = ?", (user.id,)
            ).fetchone()
        return {
            "id": user.id,
            "email": user.email,
            "profile": row_to_dict(profile),
            "inbound_alias": account["inbound_alias"],
        }

    def premium_user(user: CurrentUser) -> bool:
        emails = {value.strip().lower() for value in os.environ.get("LEAD_ENGINE_PREMIUM_EMAILS", "").split(",") if value.strip()}
        return user.email.lower() in emails

    @app.get("/me/job-seeker-profile")
    def get_job_seeker_profile(user: CurrentUser = Depends(current_user)) -> dict:
        with closing(app.state.database.connect()) as connection:
            row = connection.execute("SELECT * FROM job_seeker_profiles WHERE user_id = ?", (user.id,)).fetchone()
        result = dict(row) if row else {}
        cv_text = ""
        if row and row["cv_encrypted"]:
            try:
                cv_text = token_cipher().decrypt(row["cv_encrypted"]).decode("utf-8")
            except (InvalidToken, UnicodeDecodeError) as exc:
                raise HTTPException(status_code=500, detail="Stored CV could not be decrypted.") from exc
        return {
            "full_name": result.get("full_name", ""), "contact_email": result.get("contact_email", user.email),
            "phone": result.get("phone", ""), "location": result.get("location", ""),
            "professional_summary": result.get("professional_summary", ""),
            "skills": json.loads(result.get("skills_json", "[]")), "cv_text": cv_text,
            "cv_filename": result.get("cv_filename", ""),
            "ai_processing_consent": bool(result.get("ai_processing_consent", False)),
            "auto_generate": bool(result.get("auto_generate", False)), "is_premium": premium_user(user),
        }

    @app.put("/me/job-seeker-profile")
    def put_job_seeker_profile(data: JobSeekerProfileInput, user: CurrentUser = Depends(current_user)) -> dict:
        if data.auto_generate and not data.ai_processing_consent:
            raise HTTPException(status_code=422, detail="Automatic generation requires Gemini processing consent.")
        cv_text = data.cv_text.strip()
        filename = data.cv_filename[:255]
        if data.cv_base64:
            try:
                raw = base64.b64decode(data.cv_base64, validate=True)
            except (ValueError, base64.binascii.Error) as exc:
                raise HTTPException(status_code=422, detail="CV upload is not valid base64.") from exc
            if len(raw) > 5_000_000:
                raise HTTPException(status_code=413, detail="CV file must be 5 MB or smaller.")
            suffix = Path(filename).suffix.lower()
            try:
                if suffix == ".txt":
                    cv_text = raw.decode("utf-8")
                elif suffix == ".pdf":
                    from pypdf import PdfReader
                    import io
                    cv_text = "\n".join(page.extract_text() or "" for page in PdfReader(io.BytesIO(raw)).pages)
                elif suffix == ".docx":
                    from docx import Document
                    import io
                    cv_text = "\n".join(p.text for p in Document(io.BytesIO(raw)).paragraphs)
                else:
                    raise HTTPException(status_code=415, detail="Use a PDF, DOCX, or TXT CV file.")
            except HTTPException:
                raise
            except Exception as exc:
                raise HTTPException(status_code=422, detail="Could not extract text from that CV file.") from exc
        cv_text = cv_text[:100000]
        encrypted_cv = token_cipher().encrypt(cv_text.encode("utf-8")) if cv_text else None
        now = timestamp()
        with closing(app.state.database.connect()) as connection:
            connection.execute("""
                INSERT INTO job_seeker_profiles (user_id, full_name, contact_email, phone, location,
                    professional_summary, skills_json, cv_encrypted, cv_filename,
                    ai_processing_consent, auto_generate, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET full_name=excluded.full_name,
                    contact_email=excluded.contact_email, phone=excluded.phone, location=excluded.location,
                    professional_summary=excluded.professional_summary, skills_json=excluded.skills_json,
                    cv_encrypted=excluded.cv_encrypted, cv_filename=excluded.cv_filename,
                    ai_processing_consent=excluded.ai_processing_consent,
                    auto_generate=excluded.auto_generate, updated_at=excluded.updated_at
            """, (user.id, data.full_name.strip(), data.contact_email.strip().lower(), data.phone.strip(),
                  data.location.strip(), data.professional_summary.strip(), json.dumps(data.skills),
                  encrypted_cv, filename, int(data.ai_processing_consent), int(data.auto_generate), now))
            connection.commit()
        return {"saved": True, "cv_characters": len(cv_text), "is_premium": premium_user(user)}

    @app.get("/applications")
    def list_applications(user: CurrentUser = Depends(current_user)) -> list[dict]:
        with closing(app.state.database.connect()) as connection:
            rows = connection.execute("""
                SELECT am.id, am.alert_id, am.company_id, am.materials_json, am.created_at,
                       ja.job_title, ja.company_guess, ja.location
                FROM application_materials am JOIN job_alerts ja ON ja.id = am.alert_id
                WHERE am.owner_id = ? ORDER BY am.created_at DESC
            """, (user.id,)).fetchall()
        return [{**dict(row), "materials": json.loads(row["materials_json"])} for row in rows]

    @app.post("/job-alerts/{alert_id}/generate-application")
    def generate_application(alert_id: str, user: CurrentUser = Depends(current_user)) -> dict:
        if not os.environ.get("LEAD_ENGINE_AI_API_KEY", "").strip() or not os.environ.get("LEAD_ENGINE_AI_MODEL", "").strip():
            raise HTTPException(status_code=503, detail="Gemini application generation is not configured.")
        with closing(app.state.database.connect()) as connection:
            profile_row = connection.execute("SELECT * FROM job_seeker_profiles WHERE user_id = ?", (user.id,)).fetchone()
            alert = connection.execute("SELECT * FROM job_alerts WHERE id = ? AND user_id = ?", (alert_id, user.id)).fetchone()
            if not profile_row or not alert:
                raise HTTPException(status_code=404, detail="Job seeker profile or alert not found.")
            if not profile_row["ai_processing_consent"]:
                raise HTTPException(status_code=409, detail="Review and enable Gemini processing consent in your job seeker profile first.")
            if not profile_row["cv_encrypted"]:
                raise HTTPException(status_code=409, detail="Add your CV before generating application materials.")
            try:
                cv_text = token_cipher().decrypt(profile_row["cv_encrypted"]).decode("utf-8")
            except (InvalidToken, UnicodeDecodeError) as exc:
                raise HTTPException(status_code=500, detail="Stored CV could not be decrypted.") from exc
            linked = connection.execute("""
                SELECT c.* FROM job_alert_companies jac JOIN companies c ON c.id = jac.company_id
                WHERE jac.alert_id = ? AND c.owner_id = ? ORDER BY c.name LIMIT 1
            """, (alert_id, user.id)).fetchone()
            company = dict(linked) if linked else {"name": alert["company_guess"], "website": "", "industry": "", "summary": "", "hiring_signal": ""}
            facts = connection.execute("SELECT * FROM company_research_facts WHERE owner_id = ? AND company_id = ? ORDER BY confidence", (user.id, linked["id"] if linked else "")).fetchall() if linked else []
            profile = {"full_name": profile_row["full_name"], "location": profile_row["location"],
                       "professional_summary": profile_row["professional_summary"], "skills": json.loads(profile_row["skills_json"]), "cv_text": cv_text}
            job = dict(alert)
        try:
            materials = generate_application_materials(profile, job, company, [dict(row) for row in facts], premium=premium_user(user))
        except ExtractionError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc
        with closing(app.state.database.connect()) as connection:
            connection.execute("""
                INSERT INTO application_materials (id, owner_id, alert_id, company_id, materials_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(owner_id, alert_id) DO UPDATE SET materials_json=excluded.materials_json, created_at=excluded.created_at
            """, (str(uuid.uuid4()), user.id, alert_id, linked["id"] if linked else None, json.dumps(materials), timestamp()))
            connection.commit()
        return {"alert_id": alert_id, "company": company.get("name", ""), "job_title": job.get("job_title", ""), "materials": materials, "is_premium": premium_user(user)}

    @app.post("/api/webhooks/inbound-email", status_code=status.HTTP_202_ACCEPTED)
    async def inbound_email_webhook(request: Request) -> dict:
        configured_secret = os.environ.get("INBOUND_WEBHOOK_SECRET", "").strip()
        if not configured_secret:
            raise HTTPException(
                status_code=503,
                detail="Inbound email is not configured. Set INBOUND_WEBHOOK_SECRET.",
            )
        supplied_secret = request.headers.get("x-webhook-secret", "")
        if not hmac.compare_digest(supplied_secret, configured_secret):
            raise HTTPException(status_code=401, detail="Invalid webhook secret.")

        content_length = request.headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > MAX_INBOUND_WEBHOOK_BYTES:
                    raise HTTPException(
                        status_code=413, detail="Inbound message payload is too large."
                    )
            except ValueError as exc:
                raise HTTPException(
                    status_code=400, detail="Invalid content length."
                ) from exc

        body = bytearray()
        async for chunk in request.stream():
            body.extend(chunk)
            if len(body) > MAX_INBOUND_WEBHOOK_BYTES:
                raise HTTPException(
                    status_code=413, detail="Inbound message payload is too large."
                )
        try:
            payload = json.loads(body)
            inbound = InboundEmailInput.model_validate(payload)
        except (json.JSONDecodeError, UnicodeDecodeError, ValidationError) as exc:
            raise HTTPException(
                status_code=422, detail="Invalid inbound email payload."
            ) from exc

        recipients = {
            address.casefold()
            for address in INBOUND_EMAIL_PATTERN.findall(inbound.recipient)
        }
        with closing(app.state.database.connect()) as connection:
            connection.execute("BEGIN IMMEDIATE")
            account = None
            for recipient in recipients:
                account = connection.execute(
                    "SELECT id FROM users WHERE lower(inbound_alias) = ?",
                    (recipient,),
                ).fetchone()
                if account is not None:
                    break
            if account is None:
                return {"accepted": False, "reason": "unknown_recipient"}

            existing_alert = connection.execute(
                """
                SELECT id FROM job_alerts
                WHERE user_id = ? AND message_id = ?
                """,
                (account["id"], inbound.message_id),
            ).fetchone()
            if existing_alert is not None:
                return {
                    "accepted": True,
                    "duplicate": True,
                    "alert_id": existing_alert["id"],
                }

            parsed = parse_alert_content(
                message_id=inbound.message_id,
                sender=inbound.sender,
                subject=inbound.subject,
                received_at=inbound.received_at,
                plain_text=inbound.text_body,
                html_text=inbound.html_body,
            )
            if not (
                "jobalerts-noreply@linkedin.com" in parsed["sender"].casefold()
                and parsed.get("linkedin_jobs")
            ):
                parsed = apply_structured_extraction(parsed)
            alert_id = str(uuid.uuid4())
            now = timestamp()
            company_details = parsed["companies"]
            alert_status = "collated_completed" if company_details else "unresolved"
            connection.execute(
                """
                INSERT INTO job_alerts (
                    id, user_id, message_id, sender, subject, received_at,
                    company_guess, job_title, location, website_candidates,
                    body_excerpt, source_type, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'email_forward', ?, ?)
                """,
                (
                    alert_id,
                    account["id"],
                    parsed["message_id"],
                    parsed["sender"],
                    parsed["subject"],
                    parsed["received_at"],
                    parsed["company_guess"],
                    parsed["job_title"],
                    parsed["location"],
                    json.dumps(parsed["website_candidates"]),
                    parsed["body_excerpt"],
                    alert_status,
                    now,
                ),
            )
            linked_company_ids: list[str] = []
            companies_created = 0
            companies_by_name: dict[str, str] = {}
            titles_by_company: dict[str, list[str]] = {}
            for position, opportunity in enumerate(parsed.get("linkedin_jobs", []), start=1):
                key = opportunity["company_name"].casefold()
                titles_by_company.setdefault(key, [])
                if opportunity["job_title"] not in titles_by_company[key]:
                    titles_by_company[key].append(opportunity["job_title"])
            alert_data = {
                **parsed,
                "source_type": "email_forward",
                "source_url": None,
            }
            for details in company_details:
                company_alert = dict(alert_data)
                if titles_by_company.get(details["name"].casefold()):
                    company_alert["job_title"] = "; ".join(
                        titles_by_company[details["name"].casefold()]
                    )[:1500]
                company_id, created = upsert_company_from_alert(
                    connection,
                    account["id"],
                    company_alert,
                    details,
                    now,
                )
                companies_by_name[details["name"].casefold()] = company_id
                enqueue_auto_research(connection, account["id"], company_id)
                connection.execute(
                    """
                    INSERT OR IGNORE INTO job_alert_companies (alert_id, company_id)
                    VALUES (?, ?)
                    """,
                    (alert_id, company_id),
                )
                linked_company_ids.append(company_id)
                if created:
                    companies_created += 1
            for opportunity in parsed.get("linkedin_jobs", []):
                company_id = companies_by_name.get(opportunity["company_name"].casefold())
                if company_id:
                    connection.execute(
                        """
                        INSERT OR IGNORE INTO job_opportunities (
                            id, owner_id, alert_id, company_id, job_title, location, source_url, position, created_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (str(uuid.uuid4()), account["id"], alert_id, company_id,
                         opportunity["job_title"], opportunity["location"],
                         opportunity["source_url"], position, now),
                    )
            if linked_company_ids:
                connection.execute(
                    "UPDATE job_alerts SET company_id = ? WHERE id = ?",
                    (linked_company_ids[0], alert_id),
                )
            connection.commit()
        return {
            "accepted": True,
            "duplicate": False,
            "alert_id": alert_id,
            "companies_created": companies_created,
            "companies_linked": len(linked_company_ids),
            "status": alert_status,
        }

    @app.put("/me/profile")
    def save_profile(
        data: ProfileInput, user: CurrentUser = Depends(current_user)
    ) -> dict:
        with closing(app.state.database.connect()) as connection:
            connection.execute(
                """
                UPDATE business_profiles
                SET business_name = ?, truth_document = ?, verified_capabilities = ?, updated_at = ?
                WHERE user_id = ?
                """,
                (
                    data.business_name.strip(),
                    data.truth_document.strip(),
                    json.dumps(data.verified_capabilities),
                    timestamp(),
                    user.id,
                ),
            )
            connection.commit()
            row = connection.execute(
                "SELECT * FROM business_profiles WHERE user_id = ?", (user.id,)
            ).fetchone()
        return row_to_dict(row) or {}

    @app.post("/companies", status_code=status.HTTP_201_CREATED)
    def add_company(
        data: CompanyInput, user: CurrentUser = Depends(current_user)
    ) -> dict:
        company_id = str(uuid.uuid4())
        now = timestamp()
        with closing(app.state.database.connect()) as connection:
            try:
                connection.execute(
                    """
                    INSERT INTO companies (
                        id, owner_id, name, website, industry, category, tags, summary,
                        hiring_signal, source_url, research_status, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?)
                    """,
                    (
                        company_id,
                        user.id,
                        data.name,
                        data.website,
                        data.industry,
                        data.category,
                        json.dumps(data.tags),
                        data.summary,
                        data.hiring_signal,
                        data.source_url,
                        now,
                        now,
                    ),
                )
                enqueue_auto_research(connection, user.id, company_id)
                connection.commit()
            except sqlite3.IntegrityError as exc:
                connection.rollback()
                raise HTTPException(
                    status_code=409, detail="This company is already in your workspace."
                ) from exc
            row = owned_company(connection, company_id, user.id)
        return row_to_dict(row) or {}

    @app.get("/companies")
    def list_companies(user: CurrentUser = Depends(current_user)) -> list[dict]:
        with closing(app.state.database.connect()) as connection:
            rows = connection.execute(
                "SELECT * FROM companies WHERE owner_id = ? ORDER BY updated_at DESC",
                (user.id,),
            ).fetchall()
        return [row_to_dict(row) or {} for row in rows]

    @app.get("/companies/{company_id}")
    def get_company(
        company_id: str, user: CurrentUser = Depends(current_user)
    ) -> dict:
        with closing(app.state.database.connect()) as connection:
            company = owned_company(connection, company_id, user.id)
            contacts = connection.execute(
                """
                SELECT * FROM contacts
                WHERE owner_id = ? AND company_id = ?
                ORDER BY created_at DESC
                """,
                (user.id, company_id),
            ).fetchall()
            drafts = connection.execute(
                """
                SELECT * FROM drafts
                WHERE owner_id = ? AND company_id = ?
                ORDER BY created_at DESC
                """,
                (user.id, company_id),
            ).fetchall()
            decision_maker_sources = connection.execute(
                """
                SELECT * FROM decision_maker_sources
                WHERE owner_id = ? AND company_id = ?
                ORDER BY searched_at DESC, source_title
                """,
                (user.id, company_id),
            ).fetchall()
            research_job = connection.execute(
                """
                SELECT status, attempts, last_error, updated_at
                FROM research_jobs
                WHERE owner_id = ? AND company_id = ?
                ORDER BY created_at DESC LIMIT 1
                """,
                (user.id, company_id),
            ).fetchone()
            research_facts = connection.execute(
                """
                SELECT * FROM company_research_facts
                WHERE owner_id = ? AND company_id = ?
                ORDER BY kind, label, value
                """,
                (user.id, company_id),
            ).fetchall()
            company_people = connection.execute(
                """
                SELECT * FROM company_people
                WHERE owner_id = ? AND company_id = ?
                ORDER BY CASE confidence WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
                    category, full_name
                """,
                (user.id, company_id),
            ).fetchall()
        return {
            "company": row_to_dict(company),
            "contacts": [row_to_dict(row) for row in contacts],
            "drafts": [row_to_dict(row) for row in drafts],
            "decision_maker_sources": [
                row_to_dict(row) for row in decision_maker_sources
            ],
            "research_job": row_to_dict(research_job),
            "research_facts": [row_to_dict(row) for row in research_facts],
            "company_people": [row_to_dict(row) for row in company_people],
        }

    @app.post("/companies/{company_id}/decision-maker-sources/search")
    def search_company_decision_makers(
        company_id: str, user: CurrentUser = Depends(current_user)
    ) -> dict:
        with closing(app.state.database.connect()) as connection:
            company = owned_company(connection, company_id, user.id)

        api_key = os.environ.get("BRAVE_SEARCH_API_KEY", "").strip()
        if not api_key:
            raise HTTPException(
                status_code=503,
                detail="Public web research is not configured. Set BRAVE_SEARCH_API_KEY.",
            )

        run_time = utc_now()
        searched_at = run_time.isoformat()
        rate_window_start = (run_time - timedelta(hours=1)).isoformat()
        retention_cutoff = (run_time - timedelta(days=1)).isoformat()
        with closing(app.state.database.connect()) as connection:
            connection.execute("BEGIN IMMEDIATE")
            connection.execute(
                "DELETE FROM decision_maker_search_runs WHERE searched_at < ?",
                (retention_cutoff,),
            )
            searches_this_hour = connection.execute(
                """
                SELECT COUNT(*) AS count FROM decision_maker_search_runs
                WHERE owner_id = ? AND searched_at >= ?
                """,
                (user.id, rate_window_start),
            ).fetchone()["count"]
            if searches_this_hour >= 5:
                connection.rollback()
                raise HTTPException(
                    status_code=429,
                    detail="Decision-maker search is limited to five actions per hour.",
                )
            connection.execute(
                """
                INSERT INTO decision_maker_search_runs (id, owner_id, company_id, searched_at)
                VALUES (?, ?, ?, ?)
                """,
                (str(uuid.uuid4()), user.id, company_id, searched_at),
            )
            connection.commit()

        company_name = company["name"].replace('"', " ").strip()
        website_host = (urlparse(company["website"]).hostname or "").casefold()
        company_domain = website_host.removeprefix("www.")
        query_plan = build_research_queries(
            company_name,
            company_domain,
            company["hiring_signal"],
        )
        results_by_url: dict[str, dict] = {}
        queries_run = 0
        try:
            for category, query in query_plan:
                queries_run += 1
                for result in search_brave(query, api_key, count=5):
                    stored = results_by_url.setdefault(
                        result["url"], {**result, "query_categories": set()}
                    )
                    stored["query_categories"].add(category)

            # If no official domain is known, use a name-matching result only to form
            # domain-scoped follow-up searches; it remains a candidate until sourced.
            if not company_domain:
                website_candidates: dict[str, int] = {}
                for result in results_by_url.values():
                    extracted = extract_research_facts(
                        result, company_name, "", "company_identity"
                    )
                    for fact in extracted["facts"]:
                        if fact["kind"] == "website":
                            host = (urlparse(fact["value"]).hostname or "").casefold()
                            website_candidates[host] = website_candidates.get(host, 0) + (
                                2 if fact["confidence"] == "high" else 1
                            )
                if website_candidates:
                    company_domain = max(
                        website_candidates, key=website_candidates.get
                    )
                    scoped_plan = build_research_queries(
                        company_name, company_domain, company["hiring_signal"]
                    )
                    for category, query in scoped_plan:
                        if category in {"company_identity", "public_contact", "careers_hr", "support", "leadership_board"}:
                            queries_run += 1
                            for result in search_brave(query, api_key, count=5):
                                stored = results_by_url.setdefault(
                                    result["url"], {**result, "query_categories": set()}
                                )
                                stored["query_categories"].add(category)
        except WebSearchError as exc:
            logger.warning(
                "Public decision-maker search failed for company %s", company_id
            )
            raise HTTPException(
                status_code=502,
                detail="Public web search failed. Check the provider key, account credits, and try again.",
            ) from exc

        ai_people_by_url: dict[str, list[dict[str, str]]] = {}
        use_ai_people = False
        if os.environ.get("LEAD_ENGINE_AI_API_KEY", "").strip() and os.environ.get("LEAD_ENGINE_AI_MODEL", "").strip():
            try:
                ai_people = extract_research_people(
                    [
                        {"url": result["url"], "title": result["title"], "description": result["description"]}
                        for result in results_by_url.values()
                    ],
                    company_name,
                )
                use_ai_people = ai_people is not None
                for person in ai_people or []:
                    ai_people_by_url.setdefault(person["source_url"], []).append(person)
            except ExtractionError:
                logger.warning("Structured public-people extraction failed; using local extraction only.")

        facts_saved = 0
        people_saved = 0
        website_candidate = ""
        with closing(app.state.database.connect()) as connection:
            for result in results_by_url.values():
                all_facts: dict[tuple[str, str, str], dict] = {}
                all_people: dict[tuple[str, str, str], dict] = {}
                for category in result["query_categories"]:
                    extracted = extract_research_facts(
                        result, company_name, company_domain, category
                    )
                    for fact in extracted["facts"]:
                        all_facts[(fact["kind"], fact["value"], fact["source_url"])] = fact
                    if not use_ai_people:
                        for person in extracted["people"]:
                            all_people[(person["name"], person["role"], person["source_url"])] = person
                for person in ai_people_by_url.get(result["url"], []):
                    confidence = "high" if company_domain and (
                        result["domain"] == company_domain
                        or result["domain"].endswith("." + company_domain)
                    ) else "medium"
                    all_people[(person["name"], person["role"], person["source_url"])] = {
                        **person,
                        "confidence": confidence,
                    }
                for fact in all_facts.values():
                    connection.execute(
                        """
                        INSERT INTO company_research_facts (
                            id, owner_id, company_id, kind, value, label, confidence,
                            source_title, source_url, evidence, provider, first_seen_at, last_seen_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'brave_search', ?, ?)
                        ON CONFLICT(owner_id, company_id, kind, value, source_url) DO UPDATE SET
                            label = excluded.label,
                            confidence = CASE
                                WHEN excluded.confidence = 'high' THEN 'high'
                                WHEN company_research_facts.confidence = 'high' THEN 'high'
                                ELSE excluded.confidence END,
                            source_title = excluded.source_title,
                            evidence = excluded.evidence,
                            last_seen_at = excluded.last_seen_at
                        """,
                        (
                            str(uuid.uuid4()), user.id, company_id, fact["kind"],
                            fact["value"], fact["label"], fact["confidence"],
                            fact["source_title"], fact["source_url"], fact["evidence"],
                            searched_at, searched_at,
                        ),
                    )
                    facts_saved += 1
                    if fact["kind"] == "website" and fact["confidence"] == "high":
                        website_candidate = fact["value"]
                for person in all_people.values():
                    connection.execute(
                        """
                        INSERT INTO company_people (
                            id, owner_id, company_id, full_name, role, category, confidence,
                            source_title, source_url, evidence, provider, first_seen_at, last_seen_at
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'brave_search', ?, ?)
                        ON CONFLICT(owner_id, company_id, full_name, role, source_url) DO UPDATE SET
                            category = excluded.category,
                            confidence = CASE
                                WHEN excluded.confidence = 'high' THEN 'high'
                                WHEN company_people.confidence = 'high' THEN 'high'
                                ELSE excluded.confidence END,
                            source_title = excluded.source_title,
                            evidence = excluded.evidence,
                            last_seen_at = excluded.last_seen_at
                        """,
                        (
                            str(uuid.uuid4()), user.id, company_id, person["name"],
                            person["role"], person["category"], person["confidence"],
                            person["source_title"], person["source_url"], person["evidence"],
                            searched_at, searched_at,
                        ),
                    )
                    people_saved += 1

                # Keep legacy decision-maker source cards available while the UI migrates.
                candidate_name, candidate_role, public_email = extract_candidate_details(
                    result["title"], result["description"], company_name,
                    company_domain, result["domain"]
                )
                connection.execute(
                    """
                    INSERT INTO decision_maker_sources (
                        id, owner_id, company_id, source_title, source_url, snippet,
                        candidate_name, candidate_role, public_email, searched_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(owner_id, company_id, source_url) DO UPDATE SET
                        source_title = excluded.source_title,
                        snippet = excluded.snippet,
                        candidate_name = excluded.candidate_name,
                        candidate_role = excluded.candidate_role,
                        public_email = excluded.public_email,
                        searched_at = excluded.searched_at
                    """,
                    (
                        str(uuid.uuid4()),
                        user.id,
                        company_id,
                        result["title"],
                        result["url"],
                        result["description"],
                        candidate_name,
                        candidate_role,
                        public_email,
                        searched_at,
                    ),
                )
            if website_candidate and not company["website"]:
                connection.execute(
                    "UPDATE companies SET website = ?, updated_at = ? WHERE id = ? AND owner_id = ?",
                    (website_candidate, searched_at, company_id, user.id),
                )
            connection.commit()
            sources = connection.execute(
                """
                SELECT * FROM decision_maker_sources
                WHERE owner_id = ? AND company_id = ?
                ORDER BY searched_at DESC, source_title
                LIMIT 30
                """,
                (user.id, company_id),
            ).fetchall()
        return {
            "company_id": company_id,
            "sources_found": len(results_by_url),
            "facts_saved": facts_saved,
            "people_saved": people_saved,
            "queries_run": queries_run,
            "searched_at": searched_at,
            "sources": [row_to_dict(row) for row in sources],
        }

    def process_next_auto_research() -> bool:
        if not auto_research_enabled():
            return False
        with closing(app.state.database.connect()) as connection:
            connection.execute("BEGIN IMMEDIATE")
            job = connection.execute(
                """
                SELECT * FROM research_jobs
                WHERE status = 'queued' AND next_attempt_at <= ?
                ORDER BY created_at LIMIT 1
                """,
                (timestamp(),),
            ).fetchone()
            if job is None:
                connection.commit()
                return False
            user_row = connection.execute(
                "SELECT email FROM users WHERE id = ?", (job["owner_id"],)
            ).fetchone()
            attempt = job["attempts"] + 1
            connection.execute(
                "UPDATE research_jobs SET status = 'running', attempts = ?, updated_at = ? WHERE id = ?",
                (attempt, timestamp(), job["id"]),
            )
            connection.commit()

        try:
            if user_row is None:
                raise HTTPException(status_code=404, detail="Workspace no longer exists.")
            search_company_decision_makers(
                job["company_id"],
                CurrentUser(id=job["owner_id"], email=user_row["email"]),
            )
        except HTTPException as exc:
            retry = exc.status_code == 429 or (exc.status_code >= 500 and attempt < 3)
            if exc.status_code == 429:
                next_time = utc_now() + timedelta(hours=1)
            else:
                next_time = utc_now() + timedelta(seconds=30 * (2 ** (attempt - 1)))
            with closing(app.state.database.connect()) as connection:
                connection.execute(
                    """
                    UPDATE research_jobs SET status = ?, next_attempt_at = ?, last_error = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        "queued" if retry else "failed",
                        next_time.isoformat(),
                        str(exc.detail)[:300],
                        timestamp(),
                        job["id"],
                    ),
                )
                connection.commit()
            return True
        except Exception:
            logger.exception("Automatic company research failed for job %s", job["id"])
            with closing(app.state.database.connect()) as connection:
                connection.execute(
                    """
                    UPDATE research_jobs SET status = ?, next_attempt_at = ?,
                        last_error = ?, updated_at = ? WHERE id = ?
                    """,
                    (
                        "queued" if attempt < 3 else "failed",
                        (utc_now() + timedelta(seconds=30 * (2 ** (attempt - 1)))).isoformat(),
                        "Research provider request failed.",
                        timestamp(),
                        job["id"],
                    ),
                )
                connection.commit()
            return True

        with closing(app.state.database.connect()) as connection:
            connection.execute(
                "UPDATE research_jobs SET status = 'completed', last_error = '', updated_at = ? WHERE id = ?",
                (timestamp(), job["id"]),
            )
            connection.commit()
        return True

    def process_next_auto_application() -> bool:
        if not os.environ.get("LEAD_ENGINE_AI_API_KEY", "").strip() or not os.environ.get("LEAD_ENGINE_AI_MODEL", "").strip():
            return False
        now = timestamp()
        with closing(app.state.database.connect()) as connection:
            connection.execute("""
                INSERT OR IGNORE INTO application_jobs (id, owner_id, alert_id, status, created_at, updated_at)
                SELECT lower(hex(randomblob(16))), p.user_id, ja.id, 'queued', ?, ?
                FROM job_seeker_profiles p JOIN job_alerts ja ON ja.user_id = p.user_id
                JOIN job_alert_companies jac ON jac.alert_id = ja.id
                JOIN companies c ON c.id = jac.company_id
                WHERE p.ai_processing_consent = 1 AND p.auto_generate = 1
                  AND c.owner_id = p.user_id
                  AND EXISTS (SELECT 1 FROM company_research_facts f WHERE f.owner_id = p.user_id AND f.company_id = c.id)
                  AND NOT EXISTS (SELECT 1 FROM application_materials am WHERE am.owner_id = p.user_id AND am.alert_id = ja.id)
            """, (now, now))
            job = connection.execute("SELECT * FROM application_jobs WHERE status = 'queued' ORDER BY created_at LIMIT 1").fetchone()
            if job is None:
                connection.commit()
                return False
            connection.execute("UPDATE application_jobs SET status = 'running', updated_at = ? WHERE id = ?", (now, job["id"]))
            connection.commit()
        try:
            email_row = None
            with closing(app.state.database.connect()) as connection:
                email_row = connection.execute("SELECT email FROM users WHERE id = ?", (job["owner_id"],)).fetchone()
            if email_row is None:
                raise HTTPException(status_code=404, detail="Workspace no longer exists.")
            generate_application(job["alert_id"], CurrentUser(id=job["owner_id"], email=email_row["email"]))
            outcome = "completed"
        except Exception as exc:
            logger.warning("Automatic application drafting failed for job %s: %s", job["id"], str(exc)[:400])
            outcome = "failed"
        with closing(app.state.database.connect()) as connection:
            connection.execute("UPDATE application_jobs SET status = ?, updated_at = ? WHERE id = ?", (outcome, timestamp(), job["id"]))
            connection.commit()
        return True

    async def auto_research_worker() -> None:
        while True:
            try:
                processed = await asyncio.to_thread(process_next_auto_research)
                if not processed:
                    processed = await asyncio.to_thread(process_next_auto_application)
            except Exception:
                logger.exception("Automatic research worker iteration failed")
                processed = False
            if not processed:
                await asyncio.sleep(5)

    async def start_auto_research_worker() -> None:
        ai_drafting_enabled = bool(os.environ.get("LEAD_ENGINE_AI_API_KEY", "").strip() and os.environ.get("LEAD_ENGINE_AI_MODEL", "").strip())
        if auto_research_enabled() or ai_drafting_enabled:
            with closing(app.state.database.connect()) as connection:
                connection.execute(
                    """
                    UPDATE research_jobs SET status = 'queued', next_attempt_at = ?, updated_at = ?
                    WHERE status = 'running'
                    """,
                    (timestamp(), timestamp()),
                )
                connection.execute("UPDATE application_jobs SET status = 'queued', updated_at = ? WHERE status = 'running'", (timestamp(),))
                connection.commit()
            app.state.research_worker_task = asyncio.create_task(auto_research_worker())

    async def stop_auto_research_worker() -> None:
        task = getattr(app.state, "research_worker_task", None)
        if task is not None:
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass

    startup_handlers.append(start_auto_research_worker)
    shutdown_handlers.append(stop_auto_research_worker)

    @app.patch("/companies/{company_id}")
    def update_company(
        company_id: str,
        data: CompanyUpdate,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        updates = data.model_dump(exclude_unset=True)
        if not updates:
            raise HTTPException(status_code=422, detail="Provide at least one field.")
        if "tags" in updates:
            updates["tags"] = json.dumps(updates["tags"] or [])
        if "website" in updates and updates["website"] is None:
            updates["website"] = ""
        fields = ", ".join(f"{field} = ?" for field in updates)
        values = list(updates.values()) + [timestamp(), company_id, user.id]
        with closing(app.state.database.connect()) as connection:
            owned_company(connection, company_id, user.id)
            try:
                connection.execute(
                    f"UPDATE companies SET {fields}, updated_at = ? WHERE id = ? AND owner_id = ?",
                    values,
                )
                connection.commit()
            except sqlite3.IntegrityError as exc:
                connection.rollback()
                raise HTTPException(
                    status_code=409, detail="This company conflicts with an existing record."
                ) from exc
            row = owned_company(connection, company_id, user.id)
        return row_to_dict(row) or {}

    @app.post("/companies/{company_id}/research-status")
    def advance_research(
        company_id: str,
        research_status: str,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        if research_status not in RESEARCH_STATUSES:
            raise HTTPException(status_code=422, detail="Unknown research status.")
        with closing(app.state.database.connect()) as connection:
            company = owned_company(connection, company_id, user.id)
            current = company["research_status"]
            if research_status not in RESEARCH_TRANSITIONS[current]:
                raise HTTPException(
                    status_code=409,
                    detail=f"Cannot move research status from {current} to {research_status}.",
                )
            connection.execute(
                """
                UPDATE companies SET research_status = ?, updated_at = ?
                WHERE id = ? AND owner_id = ?
                """,
                (research_status, timestamp(), company_id, user.id),
            )
            connection.commit()
            row = owned_company(connection, company_id, user.id)
        return row_to_dict(row) or {}

    @app.post(
        "/companies/{company_id}/contacts",
        status_code=status.HTTP_201_CREATED,
    )
    def add_contact(
        company_id: str,
        data: ContactInput,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        contact_id = str(uuid.uuid4())
        with closing(app.state.database.connect()) as connection:
            owned_company(connection, company_id, user.id)
            try:
                connection.execute(
                    """
                    INSERT INTO contacts (
                        id, owner_id, company_id, full_name, role, email,
                        source_url, source_type, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        contact_id,
                        user.id,
                        company_id,
                        data.full_name.strip(),
                        data.role.strip(),
                        data.email,
                        data.source_url,
                        data.source_type,
                        timestamp(),
                    ),
                )
                connection.commit()
            except sqlite3.IntegrityError as exc:
                connection.rollback()
                raise HTTPException(
                    status_code=409,
                    detail="That contact email already exists in your workspace.",
                ) from exc
            row = connection.execute(
                "SELECT * FROM contacts WHERE id = ? AND owner_id = ?",
                (contact_id, user.id),
            ).fetchone()
        return row_to_dict(row) or {}

    @app.post(
        "/companies/{company_id}/decision-maker-sources/{source_id}/contact",
        status_code=status.HTTP_201_CREATED,
    )
    def add_sourced_decision_maker_contact(
        company_id: str,
        source_id: str,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        contact_id = str(uuid.uuid4())
        with closing(app.state.database.connect()) as connection:
            owned_company(connection, company_id, user.id)
            source = connection.execute(
                """
                SELECT * FROM decision_maker_sources
                WHERE id = ? AND company_id = ? AND owner_id = ?
                """,
                (source_id, company_id, user.id),
            ).fetchone()
            if source is None:
                raise HTTPException(status_code=404, detail="Decision-maker source not found.")
            if not source["public_email"]:
                raise HTTPException(
                    status_code=409,
                    detail="This source does not publish an eligible company-domain contact email.",
                )
            if source["contact_id"]:
                contact = connection.execute(
                    "SELECT * FROM contacts WHERE id = ? AND owner_id = ?",
                    (source["contact_id"], user.id),
                ).fetchone()
                if contact is not None:
                    return row_to_dict(contact) or {}
            try:
                connection.execute(
                    """
                    INSERT INTO contacts (
                        id, owner_id, company_id, full_name, role, email,
                        source_url, source_type, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'public_business_contact', ?)
                    """,
                    (
                        contact_id,
                        user.id,
                        company_id,
                        source["candidate_name"],
                        source["candidate_role"],
                        source["public_email"],
                        source["source_url"],
                        timestamp(),
                    ),
                )
                connection.execute(
                    "UPDATE decision_maker_sources SET contact_id = ? WHERE id = ? AND owner_id = ?",
                    (contact_id, source_id, user.id),
                )
                connection.commit()
            except sqlite3.IntegrityError as exc:
                connection.rollback()
                raise HTTPException(
                    status_code=409,
                    detail="That published email already exists in your workspace.",
                ) from exc
            row = connection.execute(
                "SELECT * FROM contacts WHERE id = ? AND owner_id = ?",
                (contact_id, user.id),
            ).fetchone()
        return row_to_dict(row) or {}

    @app.post("/companies/{company_id}/contacts/{contact_id}/verify")
    def verify_contact(
        company_id: str,
        contact_id: str,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        with closing(app.state.database.connect()) as connection:
            owned_company(connection, company_id, user.id)
            contact = connection.execute(
                """
                SELECT * FROM contacts
                WHERE id = ? AND company_id = ? AND owner_id = ?
                """,
                (contact_id, company_id, user.id),
            ).fetchone()
            if contact is None:
                raise HTTPException(status_code=404, detail="Contact not found.")
            if contact["do_not_contact"]:
                raise HTTPException(
                    status_code=409, detail="A suppressed contact cannot be verified."
                )
            was_verified = bool(contact["verified"])
            connection.execute(
                "UPDATE contacts SET verified = 1 WHERE id = ? AND owner_id = ?",
                (contact_id, user.id),
            )
            connection.commit()
            updated = connection.execute(
                "SELECT * FROM contacts WHERE id = ? AND owner_id = ?",
                (contact_id, user.id),
            ).fetchone()
        auto_draft = os.environ.get(
            "LEAD_ENGINE_AUTO_DRAFT_ON_VERIFY", ""
        ).strip().casefold() in {"1", "true", "yes", "on"}
        if auto_draft and not was_verified:
            try:
                create_draft(company_id, contact_id, user)
            except HTTPException as exc:
                if exc.status_code != 409:
                    raise
                logger.info(
                    "Automatic draft skipped for contact %s: required business profile is incomplete.",
                    contact_id,
                )
        return row_to_dict(updated) or {}

    @app.post("/companies/{company_id}/contacts/{contact_id}/suppress")
    def suppress_contact(
        company_id: str,
        contact_id: str,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        with closing(app.state.database.connect()) as connection:
            owned_company(connection, company_id, user.id)
            cursor = connection.execute(
                """
                UPDATE contacts SET do_not_contact = 1
                WHERE id = ? AND company_id = ? AND owner_id = ?
                """,
                (contact_id, company_id, user.id),
            )
            if cursor.rowcount == 0:
                raise HTTPException(status_code=404, detail="Contact not found.")
            connection.execute(
                """
                UPDATE drafts SET status = 'suppressed'
                WHERE contact_id = ? AND owner_id = ?
                """,
                (contact_id, user.id),
            )
            connection.commit()
            row = connection.execute(
                "SELECT * FROM contacts WHERE id = ? AND owner_id = ?",
                (contact_id, user.id),
            ).fetchone()
        return row_to_dict(row) or {}

    @app.post("/companies/{company_id}/contacts/{contact_id}/drafts")
    def create_draft(
        company_id: str,
        contact_id: str,
        user: CurrentUser = Depends(current_user),
    ) -> dict:
        with closing(app.state.database.connect()) as connection:
            company = owned_company(connection, company_id, user.id)
            contact = connection.execute(
                """
                SELECT * FROM contacts
                WHERE id = ? AND company_id = ? AND owner_id = ?
                """,
                (contact_id, company_id, user.id),
            ).fetchone()
            if contact is None:
                raise HTTPException(status_code=404, detail="Contact not found.")
            if not contact["verified"] or contact["do_not_contact"]:
                raise HTTPException(
                    status_code=409,
                    detail="Verify the sourced business contact and confirm it is not suppressed first.",
                )
            profile = connection.execute(
                "SELECT * FROM business_profiles WHERE user_id = ?", (user.id,)
            ).fetchone()
            if (
                profile is None
                or not profile["truth_document"].strip()
                or not profile["verified_capabilities"].strip()
            ):
                raise HTTPException(
                    status_code=409,
                    detail="Complete your business truth profile before generating a draft.",
                )
            capabilities = json.loads(profile["verified_capabilities"])
            capability = capabilities[0]
            company_name = company["name"]
            signal = company["hiring_signal"].strip()
            signal_sentence = (
                f"I noticed your public hiring signal for {signal}."
                if signal
                else f"I came across {company_name} while researching your work."
            )
            subject = f"A relevant capability for {company_name}"
            body = (
                f"Hello {contact['full_name'] or contact['role'] or 'there'},\n\n"
                f"{signal_sentence} I work with {profile['business_name']} on "
                f"{capability}. If improving this area is relevant, would a brief "
                "conversation be useful?\n\n"
                "Best,\n"
                f"{profile['business_name']}"
            )
            draft_id = str(uuid.uuid4())
            connection.execute(
                """
                INSERT INTO drafts (
                    id, owner_id, company_id, contact_id, subject, body, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    draft_id,
                    user.id,
                    company_id,
                    contact_id,
                    subject,
                    body,
                    timestamp(),
                ),
            )
            connection.commit()
            row = connection.execute(
                "SELECT * FROM drafts WHERE id = ? AND owner_id = ?",
                (draft_id, user.id),
            ).fetchone()
        return row_to_dict(row) or {}

    @app.post("/drafts/{draft_id}/approve")
    def approve_draft(
        draft_id: str, user: CurrentUser = Depends(current_user)
    ) -> dict:
        with closing(app.state.database.connect()) as connection:
            draft = connection.execute(
                """
                SELECT drafts.*, contacts.do_not_contact
                FROM drafts
                JOIN contacts ON contacts.id = drafts.contact_id
                WHERE drafts.id = ? AND drafts.owner_id = ?
                """,
                (draft_id, user.id),
            ).fetchone()
            if draft is None:
                raise HTTPException(status_code=404, detail="Draft not found.")
            if draft["status"] != "cold_email_awaiting_approval":
                raise HTTPException(
                    status_code=409, detail="Only a pending draft can be approved."
                )
            if draft["do_not_contact"]:
                raise HTTPException(
                    status_code=409, detail="This contact is suppressed from outreach."
                )
            connection.execute(
                """
                UPDATE drafts SET status = 'email_approved', approved_at = ?
                WHERE id = ? AND owner_id = ?
                """,
                (timestamp(), draft_id, user.id),
            )
            connection.commit()
            updated = connection.execute(
                "SELECT * FROM drafts WHERE id = ? AND owner_id = ?",
                (draft_id, user.id),
            ).fetchone()
        return row_to_dict(updated) or {}

    web_directory = Path(__file__).parent / "web"
    app.mount("/assets", StaticFiles(directory=web_directory), name="assets")

    @app.get("/", include_in_schema=False)
    def index() -> FileResponse:
        return FileResponse(
            web_directory / "index.html",
            media_type="text/html; charset=utf-8",
        )

    return app


app = create_app()
