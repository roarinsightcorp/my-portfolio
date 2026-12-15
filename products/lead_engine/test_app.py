import base64
from contextlib import closing
import hashlib
import os
import sqlite3
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import MagicMock, patch

from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from google.oauth2.credentials import Credentials
from requests.exceptions import RequestException

from app import create_app
from decision_makers import extract_candidate_details, search_brave
from gmail_ingestion import parse_alert_content, parse_alert_message


class LeadEngineApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.database_path = Path(self.temp_dir.name) / "test.sqlite3"
        self.app = create_app(self.database_path)
        self.client = TestClient(self.app)

    def tearDown(self) -> None:
        self.client.close()
        self.temp_dir.cleanup()

    def register(self, email: str) -> str:
        response = self.client.post(
            "/auth/register",
            json={"email": email, "password": "correct horse battery"},
        )
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()["access_token"]

    def headers(self, token: str) -> dict[str, str]:
        return {"Authorization": f"Bearer {token}"}

    def test_ui_and_assets_are_served(self) -> None:
        page = self.client.get("/")
        self.assertEqual(page.status_code, 200)
        self.assertIn("<title>LeadsRein | RoarInsightCorp</title>", page.text)
        self.assertIn("Your private forwarding address", page.text)
        self.assertIn("WELCOME BACK", page.text)
        self.assertIn("automatically create company records", page.text)
        self.assertIn("Extracted company records", page.text)
        script = self.client.get("/assets/app.js")
        self.assertEqual(script.status_code, 200)
        self.assertIn("function submitAuth", script.text)
        self.assertIn("copy-inbound-alias", script.text)
        self.assertNotIn("data-alert-company-form", script.text)

    def test_existing_database_migrates_pkce_verifier_column(self) -> None:
        legacy_database = Path(self.temp_dir.name) / "legacy.sqlite3"
        with closing(sqlite3.connect(legacy_database)) as connection:
            connection.executescript(
                """
                CREATE TABLE users (
                    id TEXT PRIMARY KEY,
                    email TEXT NOT NULL UNIQUE,
                    password_salt TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                INSERT INTO users VALUES ('legacy-user', 'legacy@example.com', 'salt', 'hash', '2026-01-01');
                CREATE TABLE job_alerts (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    message_id TEXT NOT NULL,
                    sender TEXT NOT NULL DEFAULT '',
                    subject TEXT NOT NULL DEFAULT '',
                    received_at TEXT NOT NULL DEFAULT '',
                    company_guess TEXT NOT NULL DEFAULT '',
                    job_title TEXT NOT NULL DEFAULT '',
                    location TEXT NOT NULL DEFAULT '',
                    website_candidates TEXT NOT NULL DEFAULT '[]',
                    body_excerpt TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'needs_review',
                    company_id TEXT,
                    created_at TEXT NOT NULL,
                    UNIQUE(user_id, message_id)
                );
                INSERT INTO job_alerts (id, user_id, message_id, created_at)
                VALUES ('legacy-alert', 'legacy-user', 'legacy-message', '2026-01-01');
                """
            )
            connection.execute(
                """
                CREATE TABLE gmail_oauth_states (
                    state_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    expires_at TEXT NOT NULL
                )
                """
            )
            connection.commit()
        create_app(legacy_database)
        with closing(sqlite3.connect(legacy_database)) as connection:
            columns = {
                row[1] for row in connection.execute("PRAGMA table_info(gmail_oauth_states)")
            }
            tables = {
                row[0]
                for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'table'"
                )
            }
            legacy_alias = connection.execute(
                "SELECT inbound_alias FROM users WHERE id = 'legacy-user'"
            ).fetchone()[0]
            legacy_source_type = connection.execute(
                "SELECT source_type FROM job_alerts WHERE id = 'legacy-alert'"
            ).fetchone()[0]
        self.assertIn("encrypted_code_verifier", columns)
        self.assertIn("decision_maker_sources", tables)
        self.assertIn("decision_maker_search_runs", tables)
        self.assertRegex(legacy_alias, r"^lr-[a-f0-9]{20}@inbound\.leadsrein\.com$")
        self.assertEqual(legacy_source_type, "gmail")

    def test_registration_assigns_private_unique_inbound_alias(self) -> None:
        first_token = self.register("first@example.com")
        second_token = self.register("second@example.com")
        first = self.client.get("/me", headers=self.headers(first_token)).json()
        second = self.client.get("/me", headers=self.headers(second_token)).json()

        self.assertRegex(
            first["inbound_alias"],
            r"^lr-[a-f0-9]{20}@inbound\.leadsrein\.com$",
        )
        self.assertNotEqual(first["inbound_alias"], second["inbound_alias"])
        self.assertNotIn("first", first["inbound_alias"])

    def test_company_endpoints_require_authentication(self) -> None:
        response = self.client.get("/companies")
        self.assertEqual(response.status_code, 401)

    def test_brave_search_uses_api_key_and_omits_linkedin_sources(self) -> None:
        response = MagicMock()
        response.json.return_value = {
            "web": {
                "results": [
                    {
                        "title": "Company leadership",
                        "url": "https://example.com/leadership",
                        "description": "Jane Doe is the CEO.",
                    },
                    {
                        "title": "LinkedIn profile",
                        "url": "https://www.linkedin.com/in/example",
                        "description": "CEO at Example Ltd.",
                    },
                    {
                        "title": "Unsafe link",
                        "url": "http://example.com/leadership",
                        "description": "Not HTTPS.",
                    },
                ]
            }
        }
        with patch("decision_makers.requests.get", return_value=response) as request:
            results = search_brave("Example Ltd CEO", "test-api-key", count=5)

        self.assertEqual([item["url"] for item in results], ["https://example.com/leadership"])
        self.assertEqual(
            request.call_args.kwargs["headers"]["X-Subscription-Token"],
            "test-api-key",
        )
        self.assertEqual(request.call_args.kwargs["params"]["count"], 5)

    def test_decision_maker_extraction_keeps_only_published_generic_company_email(self) -> None:
        name, role, email = extract_candidate_details(
            "Jane Doe - CEO | Acme Systems",
            "Published contact: ceo@acme.com. Personal email: jane.doe@acme.com.",
            "Acme Systems",
            "acme.com",
        )
        self.assertEqual(name, "Jane Doe")
        self.assertEqual(role, "Chief Executive Officer")
        self.assertEqual(email, "ceo@acme.com")

        _, _, unrelated_domain_email = extract_candidate_details(
            "CEO office",
            "Published contact: ceo@other.example.",
            "Acme Systems",
            "acme.com",
        )
        self.assertEqual(unrelated_domain_email, "")

        _, _, personal_email_from_official_source = extract_candidate_details(
            "Jane Doe - CEO | Acme Systems",
            "Email: jane.doe@acme.com.",
            "Acme Systems",
            "acme.com",
            "acme.com",
        )
        self.assertEqual(personal_email_from_official_source, "jane.doe@acme.com")

        _, _, personal_email_from_third_party = extract_candidate_details(
            "Jane Doe - CEO | Acme Systems",
            "Email: jane.doe@acme.com.",
            "Acme Systems",
            "acme.com",
            "executive-directory.example",
        )
        self.assertEqual(personal_email_from_third_party, "")

    def test_company_decision_maker_search_saves_sources_and_published_contact(self) -> None:
        token = self.register("owner@example.com")
        auth = self.headers(token)
        company = self.client.post(
            "/companies",
            headers=auth,
            json={"name": "Acme Systems", "website": "https://acme.com"},
        ).json()
        provider_result = {
            "title": "Jane Doe - CEO | Acme Systems",
            "url": "https://acme.com/leadership",
            "description": "Jane Doe is CEO. Public contact: ceo@acme.com.",
            "domain": "acme.com",
        }
        with patch.dict(os.environ, {"BRAVE_SEARCH_API_KEY": "test-api-key"}):
            with patch("app.search_brave", return_value=[provider_result]) as search:
                response = self.client.post(
                    f"/companies/{company['id']}/decision-maker-sources/search",
                    headers=auth,
                )

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(search.call_count, 2)
        self.assertIn("site:acme.com", search.call_args_list[0].args[0])
        self.assertEqual(response.json()["sources_found"], 1)
        source = response.json()["sources"][0]
        self.assertEqual(source["candidate_name"], "Jane Doe")
        self.assertEqual(source["candidate_role"], "Chief Executive Officer")
        self.assertEqual(source["public_email"], "ceo@acme.com")

        contact_response = self.client.post(
            f"/companies/{company['id']}/decision-maker-sources/{source['id']}/contact",
            headers=auth,
        )
        self.assertEqual(contact_response.status_code, 201, contact_response.text)
        self.assertFalse(contact_response.json()["verified"])
        self.assertEqual(contact_response.json()["email"], "ceo@acme.com")
        detail = self.client.get(
            f"/companies/{company['id']}",
            headers=auth,
        ).json()
        self.assertEqual(detail["decision_maker_sources"][0]["contact_id"], contact_response.json()["id"])

    def test_company_decision_maker_search_requires_provider_configuration(self) -> None:
        token = self.register("owner@example.com")
        company = self.client.post(
            "/companies",
            headers=self.headers(token),
            json={"name": "Acme Systems"},
        ).json()
        with patch.dict(os.environ, {}, clear=True):
            response = self.client.post(
                f"/companies/{company['id']}/decision-maker-sources/search",
                headers=self.headers(token),
            )
        self.assertEqual(response.status_code, 503)
        self.assertIn("BRAVE_SEARCH_API_KEY", response.json()["detail"])

    def test_company_decision_maker_search_is_rate_limited_per_user(self) -> None:
        token = self.register("owner@example.com")
        company = self.client.post(
            "/companies",
            headers=self.headers(token),
            json={"name": "Acme Systems"},
        ).json()
        with closing(self.app.state.database.connect()) as connection:
            for index in range(5):
                connection.execute(
                    """
                    INSERT INTO decision_maker_search_runs (id, owner_id, company_id, searched_at)
                    SELECT ?, users.id, ?, ?
                    FROM users WHERE email = ?
                    """,
                    (
                        f"search-{index}",
                        company["id"],
                        datetime.now(timezone.utc).isoformat(),
                        "owner@example.com",
                    ),
                )
            connection.commit()

        with patch.dict(os.environ, {"BRAVE_SEARCH_API_KEY": "test-api-key"}):
            with patch("app.search_brave") as search:
                response = self.client.post(
                    f"/companies/{company['id']}/decision-maker-sources/search",
                    headers=self.headers(token),
                )
        self.assertEqual(response.status_code, 429)
        search.assert_not_called()

    def test_gmail_alert_endpoints_are_user_scoped(self) -> None:
        token = self.register("owner@example.com")
        status_response = self.client.get(
            "/integrations/gmail/status", headers=self.headers(token)
        )
        self.assertEqual(status_response.status_code, 200)
        self.assertFalse(status_response.json()["connected"])
        self.assertEqual(status_response.json()["scope"], "Gmail read-only")
        self.assertEqual(
            self.client.get("/integrations/gmail/alerts", headers=self.headers(token)).json(),
            [],
        )
        self.assertEqual(
            self.client.get("/integrations/gmail/alerts").status_code,
            401,
        )

    def test_inbound_email_webhook_creates_alert_and_is_idempotent(self) -> None:
        token = self.register("owner@example.com")
        alias = self.client.get("/me", headers=self.headers(token)).json()["inbound_alias"]
        payload = {
            "To": f"Job alerts <{alias}>",
            "MessageID": "forwarded-message-001",
            "From": "alerts@jobs.example",
            "Subject": "New role at Acme Systems",
            "Date": "Mon, 7 Dec 2026 10:00:00 +0100",
            "TextBody": (
                "Company: Acme Systems\n"
                "Job title: Data Engineer\n"
                "Location: Lagos\n"
                "We are looking for an experienced engineer."
            ),
            "HtmlBody": "",
        }
        with patch.dict(os.environ, {"INBOUND_WEBHOOK_SECRET": "webhook-secret"}):
            first = self.client.post(
                "/api/webhooks/inbound-email",
                headers={"x-webhook-secret": "webhook-secret"},
                json=payload,
            )
            duplicate = self.client.post(
                "/api/webhooks/inbound-email",
                headers={"x-webhook-secret": "webhook-secret"},
                json=payload,
            )

        self.assertEqual(first.status_code, 202, first.text)
        self.assertTrue(first.json()["accepted"])
        self.assertFalse(first.json()["duplicate"])
        self.assertEqual(first.json()["companies_created"], 1)
        self.assertEqual(first.json()["status"], "collated_completed")
        self.assertEqual(duplicate.status_code, 202, duplicate.text)
        self.assertTrue(duplicate.json()["duplicate"])
        self.assertEqual(duplicate.json()["alert_id"], first.json()["alert_id"])

        alerts = self.client.get(
            "/integrations/gmail/alerts",
            headers=self.headers(token),
        ).json()
        companies = self.client.get("/companies", headers=self.headers(token)).json()
        self.assertEqual(len(alerts), 1)
        self.assertEqual(alerts[0]["source_type"], "email_forward")
        self.assertEqual(alerts[0]["job_title"], "Data Engineer")
        self.assertEqual(alerts[0]["location"], "Lagos")
        self.assertEqual(companies[0]["name"], "Acme Systems")
        self.assertEqual(companies[0]["source_url"], None)

    def test_inbound_email_webhook_rejects_bad_secret_and_unknown_alias(self) -> None:
        token = self.register("owner@example.com")
        alias = self.client.get("/me", headers=self.headers(token)).json()["inbound_alias"]
        payload = {
            "To": alias,
            "MessageID": "forwarded-message-002",
            "TextBody": "Company: Acme Systems",
        }
        with patch.dict(os.environ, {"INBOUND_WEBHOOK_SECRET": "expected-secret"}):
            invalid_secret = self.client.post(
                "/api/webhooks/inbound-email",
                headers={"x-webhook-secret": "wrong-secret"},
                json=payload,
            )
            unknown_recipient = self.client.post(
                "/api/webhooks/inbound-email",
                headers={"x-webhook-secret": "expected-secret"},
                json={**payload, "To": "not-a-user@inbound.leadsrein.com"},
            )

        self.assertEqual(invalid_secret.status_code, 401)
        self.assertEqual(unknown_recipient.status_code, 202)
        self.assertFalse(unknown_recipient.json()["accepted"])
        self.assertEqual(
            self.client.get("/integrations/gmail/alerts", headers=self.headers(token)).json(),
            [],
        )

    def test_inbound_email_webhook_requires_secret_and_limits_payload_size(self) -> None:
        with patch.dict(os.environ, {}, clear=True):
            unconfigured = self.client.post("/api/webhooks/inbound-email", json={})
        self.assertEqual(unconfigured.status_code, 503)

        with patch.dict(os.environ, {"INBOUND_WEBHOOK_SECRET": "expected-secret"}):
            oversized = self.client.post(
                "/api/webhooks/inbound-email",
                headers={
                    "x-webhook-secret": "expected-secret",
                    "content-length": "1000001",
                },
                content=b"{}",
            )
        self.assertEqual(oversized.status_code, 413)

    def test_inbound_html_content_is_parsed_without_retaining_full_body(self) -> None:
        parsed = parse_alert_content(
            message_id="html-message",
            sender="alerts@example.net",
            subject="Acme Systems is hiring",
            received_at="2026-12-07",
            plain_text="",
            html_text=(
                "<html><head><style>.hidden{display:none}</style></head>"
                "<body><p>Company: Acme Systems</p>"
                "<p>Job title: Platform Engineer</p>"
                '<a href="https://acme.example/careers">View role</a>'
                "</body></html>"
            ),
        )
        self.assertEqual(parsed["company_guess"], "Acme Systems")
        self.assertEqual(parsed["job_title"], "Platform Engineer")
        self.assertIn(
            {"url": "https://acme.example/careers", "label": "View role"},
            parsed["website_candidates"],
        )
        self.assertNotIn("raw_body", parsed)

    def test_gmail_import_automatically_creates_and_links_companies(self) -> None:
        token = self.register("owner@example.com")
        key = Fernet.generate_key()
        credentials = Credentials(
            token="test-access-token",
            refresh_token="test-refresh-token",
            token_uri="https://oauth2.googleapis.com/token",
            client_id="test-client",
            client_secret="test-secret",
            scopes=["https://www.googleapis.com/auth/gmail.readonly"],
            expiry=datetime.now(timezone.utc) + timedelta(hours=1),
        )
        encrypted_credentials = Fernet(key).encrypt(
            credentials.to_json().encode("utf-8")
        )
        with closing(self.app.state.database.connect()) as connection:
            owner_id = connection.execute(
                "SELECT id FROM users WHERE email = ?", ("owner@example.com",)
            ).fetchone()["id"]
            connection.execute(
                """
                INSERT INTO gmail_integrations (
                    user_id, encrypted_credentials, connected_email, connected_at
                ) VALUES (?, ?, ?, ?)
                """,
                (
                    owner_id,
                    encrypted_credentials,
                    "owner@example.com",
                    "2026-12-04T00:00:00+00:00",
                ),
            )
            connection.commit()

        body = (
            "Company: Acme Systems\n"
            "Employer: Northwind Labs\n"
            "Industry: Technology\n"
            "Company category: Potential customer\n"
            "Company description: Builds secure data platforms.\n"
            "Job title: Data Engineer\n"
            "Location: Lagos"
        )
        encoded_body = base64.urlsafe_b64encode(body.encode("utf-8")).decode("ascii").rstrip("=")
        message = {
            "id": "gmail-message-1",
            "payload": {
                "headers": [
                    {"name": "From", "value": "Jobs <jobs@example.com>"},
                    {"name": "Subject", "value": "New data roles"},
                    {"name": "Date", "value": "Thu, 04 Dec 2026 09:00:00 +0000"},
                ],
                "mimeType": "text/plain",
                "body": {"data": encoded_body},
            },
        }
        unresolved_body = "A digest of roles selected from your saved search."
        unresolved_message = {
            "id": "gmail-message-without-company",
            "payload": {
                "headers": [
                    {"name": "From", "value": "Jobs <jobs@example.com>"},
                    {"name": "Subject", "value": "Your weekly job digest"},
                ],
                "mimeType": "text/plain",
                "body": {
                    "data": base64.urlsafe_b64encode(
                        unresolved_body.encode("utf-8")
                    ).decode("ascii").rstrip("=")
                },
            },
        }
        service = MagicMock()
        messages = service.users.return_value.messages.return_value
        messages.list.return_value.execute.return_value = {
            "messages": [
                {"id": "gmail-message-1"},
                {"id": "gmail-message-without-company"},
            ]
        }
        message_responses = {}
        for message_id, message_data in (
            ("gmail-message-1", message),
            ("gmail-message-without-company", unresolved_message),
        ):
            message_response = MagicMock()
            message_response.execute.return_value = message_data
            message_responses[message_id] = message_response
        messages.get.side_effect = lambda userId, id, format: message_responses[id]
        with (
            patch.dict(
                os.environ,
                {"LEAD_ENGINE_TOKEN_ENCRYPTION_KEY": key.decode("ascii")},
            ),
            patch("app.build", return_value=service),
        ):
            response = self.client.post(
                "/integrations/gmail/import",
                headers=self.headers(token),
                json={"query": "from:jobs@example.com", "max_results": 10},
            )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["companies_created"], 2)
        self.assertEqual(response.json()["companies_linked"], 2)
        self.assertEqual(response.json()["alerts_collated"], 1)
        self.assertEqual(response.json()["unresolved"], 1)
        companies = self.client.get("/companies", headers=self.headers(token)).json()
        self.assertEqual({company["name"] for company in companies}, {"Acme Systems", "Northwind Labs"})
        self.assertTrue(all(company["research_status"] == "collating_completed" for company in companies))
        self.assertTrue(all("job-alert" in company["tags"] for company in companies))
        for company in companies:
            self.assertEqual(company["industry"], "Technology")
            self.assertEqual(company["category"], "Potential customer")
            self.assertEqual(company["summary"], "Builds secure data platforms.")
            self.assertEqual(company["hiring_signal"], "Data Engineer")
        alerts = self.client.get(
            "/integrations/gmail/alerts",
            headers=self.headers(token),
        ).json()
        alert = next(item for item in alerts if item["status"] == "collated_completed")
        self.assertEqual(alert["status"], "collated_completed")
        self.assertEqual(alert["job_title"], "Data Engineer")
        self.assertEqual(alert["location"], "Lagos")
        self.assertEqual({company["name"] for company in alert["companies"]}, {"Acme Systems", "Northwind Labs"})
        unresolved_alert = next(item for item in alerts if item["status"] == "unresolved")
        self.assertEqual(unresolved_alert["companies"], [])
        self.assertEqual(len(companies), 2)

    def test_existing_job_alerts_are_auto_collated_without_manual_entry(self) -> None:
        token = self.register("owner@example.com")
        with closing(self.app.state.database.connect()) as connection:
            owner_id = connection.execute(
                "SELECT id FROM users WHERE email = ?", ("owner@example.com",)
            ).fetchone()["id"]
            for alert_id, message_id, company_guess in (
                ("legacy-known", "message-known", "Example Systems"),
                ("legacy-unknown", "message-unknown", ""),
            ):
                connection.execute(
                    """
                    INSERT INTO job_alerts (
                        id, user_id, message_id, company_guess, job_title,
                        body_excerpt, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, 'needs_review', ?)
                    """,
                    (
                        alert_id,
                        owner_id,
                        message_id,
                        company_guess,
                        "Data Analyst",
                        "A role description from the alert.",
                        "2026-12-04T00:00:00+00:00",
                    ),
                )
            connection.commit()

        alerts = self.client.get(
            "/integrations/gmail/alerts",
            headers=self.headers(token),
        ).json()
        self.assertEqual(
            {alert["id"]: alert["status"] for alert in alerts},
            {
                "legacy-known": "collated_completed",
                "legacy-unknown": "unresolved",
            },
        )
        self.assertEqual(len(alerts[0]["companies"]) + len(alerts[1]["companies"]), 1)
        companies = self.client.get("/companies", headers=self.headers(token)).json()
        self.assertEqual(len(companies), 1)
        self.assertEqual(companies[0]["research_status"], "collating_completed")

    def test_gmail_connect_reports_missing_encryption_configuration(self) -> None:
        token = self.register("owner@example.com")
        with patch.dict(
            os.environ,
            {
                "LEAD_ENGINE_TOKEN_ENCRYPTION_KEY": "",
                "GOOGLE_OAUTH_CLIENT_SECRETS": "",
            },
        ):
            response = self.client.post(
                "/integrations/gmail/connect",
                headers=self.headers(token),
            )
        self.assertEqual(response.status_code, 503)
        self.assertIn("LEAD_ENGINE_TOKEN_ENCRYPTION_KEY", response.json()["detail"])

    def test_invalid_gmail_client_configuration_does_not_store_oauth_state(self) -> None:
        token = self.register("owner@example.com")
        client_secrets = Path(self.temp_dir.name) / "client-secrets.json"
        client_secrets.write_text("{invalid json", encoding="utf-8")
        with patch.dict(
            os.environ,
            {
                "LEAD_ENGINE_TOKEN_ENCRYPTION_KEY": Fernet.generate_key().decode("ascii"),
                "GOOGLE_OAUTH_CLIENT_SECRETS": str(client_secrets),
            },
        ):
            response = self.client.post(
                "/integrations/gmail/connect",
                headers=self.headers(token),
            )
        self.assertEqual(response.status_code, 503)
        with closing(self.app.state.database.connect()) as connection:
            state_count = connection.execute(
                "SELECT COUNT(*) FROM gmail_oauth_states"
            ).fetchone()[0]
        self.assertEqual(state_count, 0)

    def test_gmail_connect_encrypts_pkce_verifier_and_avoids_scope_expansion(self) -> None:
        token = self.register("owner@example.com")
        key = Fernet.generate_key()
        client_secrets = Path(self.temp_dir.name) / "client-secrets.json"
        client_secrets.write_text("{}", encoding="utf-8")
        state = "pkce-consent-state"
        flow = MagicMock()
        flow.code_verifier = "v" * 64
        flow.authorization_url.return_value = (
            "https://accounts.google.test/authorize",
            state,
        )
        with (
            patch.dict(
                os.environ,
                {
                    "LEAD_ENGINE_TOKEN_ENCRYPTION_KEY": key.decode("ascii"),
                    "GOOGLE_OAUTH_CLIENT_SECRETS": str(client_secrets),
                },
            ),
            patch("app.secrets.token_urlsafe", return_value=state),
            patch("app.Flow.from_client_secrets_file", return_value=flow) as flow_factory,
        ):
            response = self.client.post(
                "/integrations/gmail/connect",
                headers=self.headers(token),
            )
        self.assertEqual(response.status_code, 200, response.text)
        call = flow_factory.call_args
        self.assertEqual(
            call.kwargs["scopes"],
            ["https://www.googleapis.com/auth/gmail.readonly"],
        )
        self.assertTrue(call.kwargs["autogenerate_code_verifier"])
        self.assertEqual(
            flow.authorization_url.call_args.kwargs["include_granted_scopes"],
            "false",
        )
        with closing(self.app.state.database.connect()) as connection:
            row = connection.execute(
                "SELECT encrypted_code_verifier FROM gmail_oauth_states WHERE state_hash = ?",
                (hashlib.sha256(state.encode("utf-8")).hexdigest(),),
            ).fetchone()
        self.assertIsNotNone(row)
        self.assertEqual(
            Fernet(key).decrypt(row["encrypted_code_verifier"]),
            b"v" * 64,
        )

    def test_gmail_callback_reports_network_failures_and_consumes_state(self) -> None:
        token = self.register("owner@example.com")
        state = "single-use-consent-state"
        key = Fernet.generate_key()
        encrypted_verifier = Fernet(key).encrypt(b"v" * 64)
        with closing(self.app.state.database.connect()) as connection:
            connection.execute(
                """
                INSERT INTO gmail_oauth_states (
                    state_hash, user_id, encrypted_code_verifier, expires_at
                )
                SELECT ?, id, ?, ? FROM users WHERE email = ?
                """,
                (
                    hashlib.sha256(state.encode("utf-8")).hexdigest(),
                    encrypted_verifier,
                    "9999-12-31T23:59:59+00:00",
                    "owner@example.com",
                ),
            )
            connection.commit()

        client_secrets = Path(self.temp_dir.name) / "client-secrets.json"
        client_secrets.write_text("{}", encoding="utf-8")
        flow = MagicMock()
        flow.fetch_token.side_effect = RequestException("network unavailable")
        with (
            patch.dict(
                os.environ,
                {
                    "LEAD_ENGINE_TOKEN_ENCRYPTION_KEY": key.decode("ascii"),
                    "GOOGLE_OAUTH_CLIENT_SECRETS": str(client_secrets),
                },
            ),
            patch(
                "app.Flow.from_client_secrets_file", return_value=flow
            ) as flow_factory,
        ):
            response = self.client.get(
                "/integrations/gmail/callback",
                params={"state": state, "code": "authorization-code"},
            )
        self.assertEqual(response.status_code, 502)
        self.assertIn("could not complete Gmail authorization", response.json()["detail"])
        self.assertEqual(
            flow_factory.call_args.kwargs["code_verifier"],
            "v" * 64,
        )
        self.assertFalse(flow_factory.call_args.kwargs["autogenerate_code_verifier"])
        with closing(self.app.state.database.connect()) as connection:
            state_count = connection.execute(
                "SELECT COUNT(*) FROM gmail_oauth_states"
            ).fetchone()[0]
        self.assertEqual(state_count, 0)

    def test_gmail_callback_rejects_scopes_beyond_read_only(self) -> None:
        token = self.register("owner@example.com")
        state = "overbroad-consent-state"
        key = Fernet.generate_key()
        encrypted_verifier = Fernet(key).encrypt(b"v" * 64)
        with closing(self.app.state.database.connect()) as connection:
            connection.execute(
                """
                INSERT INTO gmail_oauth_states (
                    state_hash, user_id, encrypted_code_verifier, expires_at
                )
                SELECT ?, id, ?, ? FROM users WHERE email = ?
                """,
                (
                    hashlib.sha256(state.encode("utf-8")).hexdigest(),
                    encrypted_verifier,
                    "9999-12-31T23:59:59+00:00",
                    "owner@example.com",
                ),
            )
            connection.commit()

        client_secrets = Path(self.temp_dir.name) / "client-secrets.json"
        client_secrets.write_text("{}", encoding="utf-8")
        flow = MagicMock()
        flow.credentials.scopes = ["https://www.googleapis.com/auth/gmail.readonly"]
        flow.credentials.granted_scopes = [
            "https://www.googleapis.com/auth/gmail.readonly",
            "https://www.googleapis.com/auth/drive",
        ]
        with (
            patch.dict(
                os.environ,
                {
                    "LEAD_ENGINE_TOKEN_ENCRYPTION_KEY": key.decode("ascii"),
                    "GOOGLE_OAUTH_CLIENT_SECRETS": str(client_secrets),
                },
            ),
            patch("app.Flow.from_client_secrets_file", return_value=flow),
        ):
            response = self.client.get(
                "/integrations/gmail/callback",
                params={"state": state, "code": "authorization-code"},
            )
        self.assertEqual(response.status_code, 403)
        self.assertIn("beyond Gmail read-only", response.json()["detail"])
        with closing(self.app.state.database.connect()) as connection:
            integration_count = connection.execute(
                "SELECT COUNT(*) FROM gmail_integrations"
            ).fetchone()[0]
        self.assertEqual(integration_count, 0)

    def test_reviewed_gmail_alert_can_create_a_company_with_source_reference(self) -> None:
        token = self.register("owner@example.com")
        auth = self.headers(token)
        alert_id = "alert-123"
        with closing(self.app.state.database.connect()) as connection:
            connection.execute(
                """
                INSERT INTO job_alerts (
                    id, user_id, message_id, subject, job_title, body_excerpt, created_at
                )
                SELECT ?, id, ?, ?, ?, ?, ?
                FROM users WHERE email = ?
                """,
                (
                    alert_id,
                    "gmail-message-456",
                    "New role at Example Ltd",
                    "Data Analyst",
                    "Example Ltd is hiring a data analyst.",
                    "2026-12-04T00:00:00+00:00",
                    "owner@example.com",
                ),
            )
            connection.commit()

        created = self.client.post(
            f"/integrations/gmail/alerts/{alert_id}/company",
            headers=auth,
            json={
                "name": "Example Ltd",
                "website": "https://example.com",
                "industry": "Technology",
            },
        )
        self.assertEqual(created.status_code, 200, created.text)
        self.assertEqual(created.json()["hiring_signal"], "Data Analyst")
        self.assertIn("gmail-message-456", created.json()["source_url"])
        alerts = self.client.get("/integrations/gmail/alerts", headers=auth).json()
        self.assertEqual(alerts[0]["status"], "added")
        self.assertEqual(alerts[0]["company_id"], created.json()["id"])

        other_token = self.register("other@example.com")
        self.assertEqual(
            self.client.get(
                "/integrations/gmail/alerts", headers=self.headers(other_token)
            ).json(),
            [],
        )

    def test_job_alert_parser_extracts_reviewable_fields_and_https_links(self) -> None:
        def encoded(value: str) -> str:
            return base64.urlsafe_b64encode(value.encode("utf-8")).decode("ascii").rstrip("=")

        message = {
            "id": "message-123",
            "payload": {
                "headers": [
                    {"name": "From", "value": "Jobs <jobs@example.com>"},
                    {"name": "Subject", "value": "New role at Example Ltd"},
                    {"name": "Date", "value": "Thu, 04 Dec 2026 09:00:00 +0000"},
                ],
                "mimeType": "multipart/alternative",
                "parts": [
                    {
                        "mimeType": "text/plain",
                        "body": {
                            "data": encoded(
                                "Company: Acme Systems\n"
                                "Job title: Machine Learning Engineer\n"
                                "Location: Lagos"
                            )
                        },
                    },
                    {
                        "mimeType": "text/html",
                        "body": {
                            "data": encoded(
                                '<a href="https://www.linkedin.com/jobs/view/123">View job</a>'
                                '<a href="https://acme.example/careers">Acme Careers</a>'
                            )
                        },
                    },
                ],
            },
        }

        parsed = parse_alert_message(message)
        self.assertEqual(parsed["company_guess"], "Acme Systems")
        self.assertEqual(parsed["job_title"], "Machine Learning Engineer")
        self.assertEqual(parsed["location"], "Lagos")
        self.assertEqual(len(parsed["website_candidates"]), 1)
        self.assertEqual(
            parsed["website_candidates"][0]["url"],
            "https://acme.example/careers",
        )
        self.assertNotIn("raw_body", parsed)

    def test_job_alert_parser_extracts_multiple_companies_and_labeled_details(self) -> None:
        body = (
            "Company: Acme Systems\n"
            "Employer: Northwind Labs\n"
            "Industry: Technology\n"
            "Company category: Potential customer\n"
            "Company description: Builds secure data platforms for regional teams.\n"
            "Company tags: analytics, cloud\n"
            "Job title: Data Engineer\n"
            "Location: Lagos"
        )
        encoded = base64.urlsafe_b64encode(body.encode("utf-8")).decode("ascii").rstrip("=")
        parsed = parse_alert_message(
            {
                "id": "message-multiple-companies",
                "payload": {
                    "headers": [],
                    "mimeType": "text/plain",
                    "body": {"data": encoded},
                },
            }
        )
        self.assertEqual(
            [company["name"] for company in parsed["companies"]],
            ["Acme Systems", "Northwind Labs"],
        )
        self.assertEqual(parsed["companies"][0]["industry"], "Technology")
        self.assertEqual(parsed["companies"][0]["category"], "Potential customer")
        self.assertEqual(
            parsed["companies"][0]["summary"],
            "Builds secure data platforms for regional teams.",
        )
        self.assertEqual(parsed["companies"][0]["tags"], ["analytics", "cloud"])
        self.assertEqual(parsed["job_title"], "Data Engineer")
        self.assertEqual(parsed["location"], "Lagos")

    def test_company_data_is_isolated_between_users(self) -> None:
        alice_token = self.register("alice@example.com")
        bob_token = self.register("bob@example.com")
        created = self.client.post(
            "/companies",
            headers=self.headers(alice_token),
            json={"name": "Example Ltd", "industry": "Technology"},
        )
        self.assertEqual(created.status_code, 201, created.text)
        company_id = created.json()["id"]

        self.assertEqual(
            self.client.get("/companies", headers=self.headers(bob_token)).json(),
            [],
        )
        hidden = self.client.get(
            f"/companies/{company_id}", headers=self.headers(bob_token)
        )
        self.assertEqual(hidden.status_code, 404)

    def test_research_status_must_follow_declared_workflow(self) -> None:
        token = self.register("owner@example.com")
        company = self.client.post(
            "/companies", headers=self.headers(token), json={"name": "Example Ltd"}
        ).json()

        skipped = self.client.post(
            f"/companies/{company['id']}/research-status",
            headers=self.headers(token),
            params={"research_status": "offers_found"},
        )
        self.assertEqual(skipped.status_code, 409)

        advanced = self.client.post(
            f"/companies/{company['id']}/research-status",
            headers=self.headers(token),
            params={"research_status": "collating_resources"},
        )
        self.assertEqual(advanced.status_code, 200, advanced.text)
        self.assertEqual(advanced.json()["research_status"], "collating_resources")

    def test_company_updates_preserve_untouched_fields(self) -> None:
        token = self.register("owner@example.com")
        auth = self.headers(token)
        company = self.client.post(
            "/companies",
            headers=auth,
            json={"name": "Example Ltd", "industry": "Technology"},
        ).json()

        updated = self.client.patch(
            f"/companies/{company['id']}",
            headers=auth,
            json={"tags": ["automation", "SME"]},
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["industry"], "Technology")
        self.assertEqual(updated.json()["tags"], ["automation", "SME"])

    def test_contact_source_must_be_https(self) -> None:
        token = self.register("owner@example.com")
        auth = self.headers(token)
        company = self.client.post(
            "/companies", headers=auth, json={"name": "Example Ltd"}
        ).json()

        response = self.client.post(
            f"/companies/{company['id']}/contacts",
            headers=auth,
            json={
                "email": "team@example.com",
                "source_url": "http://example.com/contact",
                "source_type": "public_business_contact",
            },
        )
        self.assertEqual(response.status_code, 422)

    def test_draft_requires_verified_sourced_contact_and_truth_profile(self) -> None:
        token = self.register("owner@example.com")
        auth = self.headers(token)
        company = self.client.post(
            "/companies",
            headers=auth,
            json={
                "name": "Example Ltd",
                "hiring_signal": "a data analyst",
                "source_url": "https://example.com/careers",
            },
        ).json()
        contact = self.client.post(
            f"/companies/{company['id']}/contacts",
            headers=auth,
            json={
                "full_name": "A. Person",
                "role": "Operations",
                "email": "operations@example.com",
                "source_url": "https://example.com/contact",
                "source_type": "public_business_contact",
            },
        ).json()

        before_verification = self.client.post(
            f"/companies/{company['id']}/contacts/{contact['id']}/drafts",
            headers=auth,
        )
        self.assertEqual(before_verification.status_code, 409)

        self.client.put(
            "/me/profile",
            headers=auth,
            json={
                "business_name": "RoarInsightCorp",
                "truth_document": "Evidence-backed company profile.",
                "verified_capabilities": ["Python automation"],
            },
        )
        self.client.post(
            f"/companies/{company['id']}/contacts/{contact['id']}/verify",
            headers=auth,
        )
        draft = self.client.post(
            f"/companies/{company['id']}/contacts/{contact['id']}/drafts",
            headers=auth,
        )
        self.assertEqual(draft.status_code, 200, draft.text)
        self.assertEqual(draft.json()["status"], "cold_email_awaiting_approval")
        self.assertIn("Python automation", draft.json()["body"])

        approved = self.client.post(
            f"/drafts/{draft.json()['id']}/approve", headers=auth
        )
        self.assertEqual(approved.status_code, 200, approved.text)
        self.assertEqual(approved.json()["status"], "email_approved")

    def test_suppressed_contact_cannot_generate_or_approve_draft(self) -> None:
        token = self.register("owner@example.com")
        auth = self.headers(token)
        self.client.put(
            "/me/profile",
            headers=auth,
            json={
                "business_name": "RoarInsightCorp",
                "truth_document": "Evidence-backed company profile.",
                "verified_capabilities": ["Python automation"],
            },
        )
        company = self.client.post(
            "/companies", headers=auth, json={"name": "Example Ltd"}
        ).json()
        contact = self.client.post(
            f"/companies/{company['id']}/contacts",
            headers=auth,
            json={
                "email": "team@example.com",
                "source_url": "https://example.com/contact",
                "source_type": "public_business_contact",
            },
        ).json()
        self.client.post(
            f"/companies/{company['id']}/contacts/{contact['id']}/verify",
            headers=auth,
        )
        draft = self.client.post(
            f"/companies/{company['id']}/contacts/{contact['id']}/drafts",
            headers=auth,
        )
        self.assertEqual(draft.status_code, 200, draft.text)
        self.client.post(
            f"/companies/{company['id']}/contacts/{contact['id']}/suppress",
            headers=auth,
        )
        blocked = self.client.post(
            f"/drafts/{draft.json()['id']}/approve",
            headers=auth,
        )
        self.assertEqual(blocked.status_code, 409)


if __name__ == "__main__":
    unittest.main()
