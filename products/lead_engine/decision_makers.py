from __future__ import annotations

import re
from urllib.parse import urlparse

import requests


BRAVE_SEARCH_URL = "https://api.search.brave.com/res/v1/web/search"
BLOCKED_DOMAINS = (
    "linkedin.com",
    "lnkd.in",
    "facebook.com",
    "instagram.com",
    "twitter.com",
    "x.com",
    "tiktok.com",
)
EMAIL_RE = re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.IGNORECASE)
PERSON_RE = re.compile(
    r"\b[A-Z][\w'’.-]*(?:\s+[A-Z][\w'’.-]*){1,3}\b"
)
ROLE_PATTERNS = (
    ("Chief Executive Officer", re.compile(r"\b(?:chief executive officer|ceo)\b", re.I)),
    ("Managing Director", re.compile(r"\bmanaging director\b", re.I)),
    ("Founder", re.compile(r"\b(?:co[- ]founder|founder)\b", re.I)),
    ("President", re.compile(r"\bpresident\b", re.I)),
    ("Chief Operating Officer", re.compile(r"\b(?:chief operating officer|coo)\b", re.I)),
    ("Chief Financial Officer", re.compile(r"\b(?:chief financial officer|cfo)\b", re.I)),
    ("Chief Technology Officer", re.compile(r"\b(?:chief technology officer|cto)\b", re.I)),
    ("Chief Information Officer", re.compile(r"\b(?:chief information officer|cio)\b", re.I)),
    ("Chief Marketing Officer", re.compile(r"\b(?:chief marketing officer|cmo)\b", re.I)),
    ("Chief People Officer", re.compile(r"\b(?:chief people officer|chro)\b", re.I)),
    ("Vice President", re.compile(r"\b(?:vice president|vp)\b", re.I)),
    ("Owner", re.compile(r"\b(?:owner|proprietor)\b", re.I)),
)
GENERIC_EMAIL_LOCALPARTS = {
    "admin",
    "board",
    "business",
    "careers",
    "chairman",
    "ceo",
    "commercial",
    "contact",
    "enquiries",
    "enquiry",
    "founder",
    "hello",
    "hr",
    "info",
    "leadership",
    "media",
    "office",
    "partnerships",
    "press",
    "president",
    "procurement",
    "recruitment",
    "sales",
    "support",
}
NON_NAME_WORDS = {
    "about",
    "board",
    "chief",
    "company",
    "contact",
    "executive",
    "founder",
    "leadership",
    "management",
    "meet",
    "our",
    "team",
    "the",
}


class WebSearchError(Exception):
    pass


def _is_blocked_domain(host: str) -> bool:
    return any(host == domain or host.endswith(f".{domain}") for domain in BLOCKED_DOMAINS)


def search_brave(query: str, api_key: str, count: int = 5) -> list[dict[str, str]]:
    try:
        response = requests.get(
            BRAVE_SEARCH_URL,
            headers={"X-Subscription-Token": api_key},
            params={
                "q": query,
                "count": count,
                "safesearch": "strict",
                "text_decorations": "false",
                "extra_snippets": "false",
            },
            timeout=(3, 12),
        )
        response.raise_for_status()
        payload = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise WebSearchError("Brave Search request failed.") from exc

    if not isinstance(payload, dict):
        raise WebSearchError("Brave Search returned an invalid response.")
    web = payload.get("web")
    if not isinstance(web, dict):
        raise WebSearchError("Brave Search response has no web results.")
    web_results = web.get("results")
    if not isinstance(web_results, list):
        raise WebSearchError("Brave Search returned an invalid result list.")

    results: list[dict[str, str]] = []
    for item in web_results:
        if not isinstance(item, dict):
            continue
        url = item.get("url")
        title = item.get("title")
        description = item.get("description")
        if not all(isinstance(value, str) for value in (url, title, description)):
            continue
        try:
            parsed_url = urlparse(url)
            host = (parsed_url.hostname or "").casefold().rstrip(".")
        except ValueError:
            continue
        if (
            parsed_url.scheme != "https"
            or not host
            or parsed_url.username is not None
            or parsed_url.password is not None
            or len(url) > 500
            or _is_blocked_domain(host)
        ):
            continue
        results.append(
            {
                "title": title[:300],
                "url": url,
                "description": description[:1500],
                "domain": host,
            }
        )
    return results


def _candidate_name(text: str, role_start: int, role_end: int, company_name: str) -> str:
    left_matches = list(PERSON_RE.finditer(text[max(0, role_start - 100) : role_start]))
    right_matches = list(PERSON_RE.finditer(text[role_end : role_end + 100]))
    possible_names = [match.group(0) for match in reversed(left_matches)]
    possible_names.extend(match.group(0) for match in right_matches)
    normalized_company = " ".join(company_name.casefold().split())
    for name in possible_names:
        cleaned = " ".join(name.split())
        normalized = cleaned.casefold()
        words = normalized.split()
        if (
            len(words) < 2
            or normalized in normalized_company
            or normalized_company in normalized
            or any(word in NON_NAME_WORDS for word in words)
        ):
            continue
        return cleaned
    return ""


def _published_company_email(
    text: str, company_domain: str, source_domain: str
) -> str:
    normalized_domain = company_domain.casefold().removeprefix("www.")
    normalized_source_domain = source_domain.casefold().removeprefix("www.")
    official_company_source = (
        normalized_source_domain == normalized_domain
        or normalized_source_domain.endswith(f".{normalized_domain}")
    )
    for address in EMAIL_RE.findall(text):
        local_part, _, email_domain = address.rpartition("@")
        normalized_email_domain = email_domain.casefold().removeprefix("www.")
        if (
            normalized_email_domain != normalized_domain
            and not normalized_email_domain.endswith(f".{normalized_domain}")
        ):
            continue
        if (
            local_part.casefold() not in GENERIC_EMAIL_LOCALPARTS
            and not official_company_source
        ):
            continue
        return address.lower()
    return ""


def extract_candidate_details(
    title: str,
    snippet: str,
    company_name: str,
    company_domain: str,
    source_domain: str = "",
) -> tuple[str, str, str]:
    text = f"{title}\n{snippet}"
    candidate_name = ""
    candidate_role = ""
    for role, pattern in ROLE_PATTERNS:
        match = pattern.search(text)
        if match:
            candidate_role = role
            candidate_name = _candidate_name(
                text, match.start(), match.end(), company_name
            )
            break
    public_email = _published_company_email(text, company_domain, source_domain)
    return candidate_name, candidate_role, public_email
