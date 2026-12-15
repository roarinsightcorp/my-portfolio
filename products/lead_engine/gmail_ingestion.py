from __future__ import annotations

import base64
import re
import unicodedata
from email.header import decode_header
from html.parser import HTMLParser
from urllib.parse import urlparse

from bs4 import BeautifulSoup


_LINKEDIN_JOB_PATH = re.compile(r"/comm/jobs/view/(\d+)", re.IGNORECASE)
_HIDDEN_FORMAT_CHARS = re.compile(r"[\u034f\u200b-\u200f\u2060\ufeff]")
_JOB_BADGES = re.compile(r"\s+(?:Easy Apply|Actively recruiting|Promoted|Reposted|Viewed)\s*$", re.IGNORECASE)


def _clean_visible_text(value: str) -> str:
    without_formatting = _HIDDEN_FORMAT_CHARS.sub("", value)
    without_other_controls = "".join(
        character for character in without_formatting
        if unicodedata.category(character) != "Cc" or character in "\t\n\r"
    )
    return re.sub(r"\s+", " ", without_other_controls).strip()


def _linkedin_job_cards(html_content: str) -> list[dict[str, str]]:
    """Read LinkedIn job alert card rows without keeping click-tracking tokens."""
    if not html_content or "linkedin.com" not in html_content.casefold():
        return []
    soup = BeautifulSoup(html_content, "html.parser")
    jobs: list[dict[str, str]] = []
    seen: set[str] = set()
    for anchor in soup.find_all("a", href=True):
        match = _LINKEDIN_JOB_PATH.search(str(anchor.get("href", "")))
        if not match:
            continue
        job_id = match.group(1)
        row = anchor.find_parent("tr")
        if row is None:
            continue
        source_url = f"https://www.linkedin.com/jobs/view/{job_id}/"
        if source_url in seen:
            continue
        row_text = _clean_visible_text(row.get_text(" ", strip=True))
        job_title = ""
        for title_link in row.find_all("a", href=True):
            if _LINKEDIN_JOB_PATH.search(str(title_link.get("href", ""))):
                job_title = _clean_visible_text(title_link.get_text(" ", strip=True))
                if job_title:
                    break
        if not job_title or job_title.casefold() in {"view job", "view role", "apply"}:
            continue
        if row_text.casefold().startswith(job_title.casefold()):
            remainder = row_text[len(job_title):].strip()
        else:
            remainder = row_text.replace(job_title, "", 1).strip()
        company_name = ""
        location = ""
        if " · " in remainder:
            company_name, location = remainder.split(" · ", 1)
        company_name = _JOB_BADGES.sub("", _clean_visible_text(company_name)).strip(" ·|-")
        location = _JOB_BADGES.sub("", _clean_visible_text(location)).strip(" ·|-")
        if not company_name:
            continue
        jobs.append({
            "job_title": job_title[:300],
            "company_name": company_name[:200],
            "location": location[:200],
            "source_url": source_url,
        })
        seen.add(source_url)
    return jobs[:100]


class _EmailHTMLParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.text_parts: list[str] = []
        self.links: list[dict[str, str]] = []
        self._active_link: dict[str, str] | None = None
        self._suppressed_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        if tag in {"script", "style", "noscript"}:
            self._suppressed_depth += 1
        if tag == "a" and attributes.get("href"):
            self._active_link = {"url": attributes["href"] or "", "text": ""}

    def handle_endtag(self, tag: str) -> None:
        if tag in {"script", "style", "noscript"} and self._suppressed_depth:
            self._suppressed_depth -= 1
        if tag == "a" and self._active_link:
            self.links.append(self._active_link)
            self._active_link = None

    def handle_data(self, data: str) -> None:
        if self._suppressed_depth:
            return
        cleaned = _clean_visible_text(data)
        if cleaned:
            self.text_parts.append(cleaned)
            if self._active_link is not None:
                self._active_link["text"] += cleaned


def decode_gmail_part(data: str | None) -> str:
    if not data:
        return ""
    raw = base64.urlsafe_b64decode(data + "=" * (-len(data) % 4))
    return raw.decode("utf-8", errors="replace")


def _collect_parts(payload: dict) -> tuple[str, str]:
    plain_parts: list[str] = []
    html_parts: list[str] = []
    mime_type = payload.get("mimeType", "")
    data = payload.get("body", {}).get("data")
    if data:
        decoded = decode_gmail_part(data)
        if mime_type == "text/plain":
            plain_parts.append(decoded)
        elif mime_type == "text/html":
            html_parts.append(decoded)
    for part in payload.get("parts", []):
        plain, html = _collect_parts(part)
        if plain:
            plain_parts.append(plain)
        if html:
            html_parts.append(html)
    return "\n".join(plain_parts), "\n".join(html_parts)


def _plain_html(html_content: str) -> tuple[str, list[dict[str, str]]]:
    parser = _EmailHTMLParser()
    parser.feed(html_content)
    text_parts: list[str] = []
    seen_text: set[str] = set()
    for part in parser.text_parts:
        cleaned = _clean_visible_text(part)
        key = cleaned.casefold()
        if cleaned and key not in seen_text:
            text_parts.append(cleaned)
            seen_text.add(key)
    return "\n".join(text_parts), parser.links


def _merge_body_text(plain_text: str, html_text: str) -> str:
    merged_lines: list[str] = []
    seen: set[str] = set()
    for content in (plain_text, html_text):
        for line in content.splitlines():
            cleaned = re.sub(r"\s+", " ", line).strip()
            key = cleaned.casefold()
            if cleaned and key not in seen:
                merged_lines.append(cleaned)
                seen.add(key)
    return "\n".join(merged_lines)


def _decode_header(value: str) -> str:
    decoded_parts: list[str] = []
    for part, charset in decode_header(value):
        if isinstance(part, bytes):
            decoded_parts.append(part.decode(charset or "utf-8", errors="replace"))
        else:
            decoded_parts.append(part)
    return "".join(decoded_parts)


def _clean_candidate(value: str) -> str:
    cleaned = re.sub(r"\s+", " ", value).strip(" \t\r\n:;,.|-\u2013\u2014")
    return cleaned[:120]


def _guess_companies(text: str, links: list[dict[str, str]]) -> list[str]:
    ignored = {"linkedin", "linkedin jobs", "your network", "the company", "our client"}
    candidates: list[str] = []
    seen: set[str] = set()

    def add_candidate(value: str) -> None:
        candidate = _clean_candidate(value)
        key = candidate.casefold()
        if len(candidate) >= 2 and key not in ignored and key not in seen:
            candidates.append(candidate)
            seen.add(key)

    explicit_company = re.compile(
        r"(?im)^\s*(?:company(?: name)?|employer|organisation|organization)\s*[:\-]\s*([^|\n]{2,100})"
    )
    for match in explicit_company.finditer(text):
        add_candidate(match.group(1))

    hiring_phrase = re.compile(
        r"\b([A-Z][A-Za-z0-9&.'’-]*(?:\s+(?:[A-Z0-9][A-Za-z0-9&.'’-]*|of|and|the)){0,4})\s+(?:is hiring|is looking for|is seeking|is recruiting)\b"
    )
    for match in hiring_phrase.finditer(text):
        add_candidate(match.group(1))

    if not candidates:
        at_company = re.compile(
            r"\b(?:at|with)\s+([A-Z][A-Za-z0-9&.'’-]*(?:\s+(?:[A-Z0-9][A-Za-z0-9&.'’-]*|of|and|the)){0,3})(?=\s+(?:for|as|to|in|is|are)\b|[\s,.;!]|$)"
        )
        for match in at_company.finditer(text):
            add_candidate(match.group(1))

    if not candidates:
        for link in links:
            host = urlparse(link["url"]).hostname or ""
            text_candidate = _clean_candidate(link["text"])
            if (
                host
                and not any(
                    excluded in host.casefold()
                    for excluded in (
                        "linkedin.",
                        "lnkd.in",
                        "google.",
                        "facebook.",
                        "instagram.",
                        "twitter.",
                        "x.com",
                        "doubleclick.",
                    )
                )
                and len(text_candidate) >= 3
                and " " in text_candidate
            ):
                add_candidate(text_candidate)

    return candidates


def _first_labeled_value(text: str, labels: tuple[str, ...], limit: int) -> str:
    alternatives = "|".join(re.escape(label) for label in labels)
    match = re.search(
        rf"(?im)^\s*(?:{alternatives})\s*[:\-]\s*([^\n|]{{2,{limit}}})$",
        text,
    )
    if not match:
        return ""
    return re.sub(r"\s+", " ", match.group(1)).strip(" \t\r\n:;|")[:limit]


def _guess_job_title(text: str) -> str:
    patterns = (
        r"(?im)^\s*(?:job title|position|role|job)\s*[:\-]\s*(.{3,100})$",
        r"(?i)\b(?:hiring for|job alert for|new opening for|new role:?)\s+([^|\n.;]{3,90})",
    )
    for pattern in patterns:
        match = re.search(pattern, text)
        if match:
            title = _clean_candidate(match.group(1))
            if title:
                return title
    return ""


def _guess_location(text: str) -> str:
    match = re.search(
        r"(?im)^\s*(?:location|based in|job location)\s*[:\-]\s*([^\n|]{2,80})$",
        text,
    )
    return _clean_candidate(match.group(1)) if match else ""


def _official_site_candidates(links: list[dict[str, str]]) -> list[dict[str, str]]:
    candidates: list[dict[str, str]] = []
    seen: set[str] = set()
    excluded_hosts = (
        "linkedin.",
        "lnkd.in",
        "google.",
        "facebook.",
        "instagram.",
        "twitter.",
        "x.com",
        "doubleclick.",
        "youtube.",
        "youtu.be",
        "mail.google.",
    )
    for link in links:
        parsed = urlparse(link["url"])
        host = parsed.hostname or ""
        url = link["url"].strip()
        if (
            parsed.scheme != "https"
            or not host
            or any(excluded in host.casefold() for excluded in excluded_hosts)
            or url in seen
        ):
            continue
        seen.add(url)
        candidates.append({"url": url[:500], "label": _clean_candidate(link["text"])})
        if len(candidates) == 8:
            break
    return candidates


def parse_alert_message(message: dict) -> dict:
    payload = message.get("payload", {})
    headers = {
        str(header.get("name", "")).casefold(): _decode_header(
            str(header.get("value", ""))
        )
        for header in payload.get("headers", [])
    }
    plain_text, html_content = _collect_parts(payload)
    return parse_alert_content(
        message_id=str(message.get("id", "")),
        sender=headers.get("from", ""),
        subject=headers.get("subject", ""),
        received_at=headers.get("date", ""),
        plain_text=plain_text,
        html_text=html_content,
    )


def parse_alert_content(
    message_id: str,
    sender: str,
    subject: str,
    received_at: str,
    plain_text: str,
    html_text: str = "",
    links: list[dict[str, str]] | None = None,
) -> dict:
    linkedin_jobs = _linkedin_job_cards(html_text)
    if links is None:
        html_text, links = _plain_html(html_text) if html_text else ("", [])
    searchable_text = _merge_body_text(plain_text, html_text)
    searchable_text = re.sub(r"\r\n?", "\n", searchable_text)
    searchable_text = re.sub(r"[ \t]+", " ", searchable_text)
    excerpt = re.sub(r"\n{3,}", "\n\n", searchable_text).strip()[:5000]
    company_names = _guess_companies(
        "\n".join(filter(None, (subject, searchable_text))),
        links,
    )
    if linkedin_jobs:
        company_names = list(dict.fromkeys(job["company_name"] for job in linkedin_jobs))
    industry = _first_labeled_value(searchable_text, ("industry", "sector"), 150)
    category = _first_labeled_value(searchable_text, ("company category", "category"), 150)
    company_summary = _first_labeled_value(
        searchable_text,
        ("company description", "company overview", "about the company", "about employer"),
        5000,
    )
    tags_value = _first_labeled_value(searchable_text, ("company tags", "tags", "keywords"), 500)
    tags = list(
        dict.fromkeys(
            _clean_candidate(tag)
            for tag in re.split(r"[,;]", tags_value)
            if _clean_candidate(tag)
        )
    )[:20]
    companies = [
        {
            "name": name,
            "industry": industry,
            "category": category,
            "summary": company_summary,
            "tags": tags,
        }
        for name in company_names
    ]
    return {
        "message_id": message_id[:500],
        "sender": sender[:254],
        "subject": subject[:500],
        "received_at": received_at[:100],
        "company_guess": company_names[0] if company_names else "",
        "companies": companies,
        "job_title": linkedin_jobs[0]["job_title"] if linkedin_jobs else _guess_job_title(searchable_text),
        "location": linkedin_jobs[0]["location"] if linkedin_jobs else _guess_location(searchable_text),
        "linkedin_jobs": linkedin_jobs,
        "website_candidates": _official_site_candidates(links),
        "body_excerpt": excerpt,
    }
