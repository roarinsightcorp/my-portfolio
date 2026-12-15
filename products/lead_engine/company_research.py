"""Query planning and conservative fact extraction for public company research."""

from __future__ import annotations

import re
from urllib.parse import urlparse


EMAIL_RE = re.compile(r"(?<![\w.+-])[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}(?![\w.-])", re.I)
PHONE_RE = re.compile(
    r"(?<!\w)(?:\+?\d{1,3}[ .()/-]*)?(?:\(?\d{2,4}\)?[ .()/-]*)?\d{3,4}[ .()/-]*\d{3,4}(?:\s*(?:ext\.?|x)\s*\d{1,6})?(?!\w)"
)
NAME_RE = re.compile(r"\b[A-Z][A-Za-z'’.-]{1,30}(?:\s+[A-Z][A-Za-z'’.-]{1,30}){1,3}\b")

ROLE_PATTERNS: tuple[tuple[str, str, re.Pattern[str]], ...] = (
    ("founder", "Founder", re.compile(r"\b(?:co[- ]founder|founder|co-founder)\b", re.I)),
    ("chair", "Chairperson / Chairman", re.compile(r"\b(?:chair(?:man|person|woman)?|chair of the board)\b", re.I)),
    ("board", "Board member", re.compile(r"\b(?:board member|member of the board|director of the board|board of directors)\b", re.I)),
    ("executive", "Chief Executive Officer", re.compile(r"\b(?:chief executive officer|CEO)\b", re.I)),
    ("executive", "Managing Director", re.compile(r"\bmanaging director\b", re.I)),
    ("executive", "President", re.compile(r"\bpresident\b", re.I)),
    ("management", "Chief Operating Officer", re.compile(r"\b(?:chief operating officer|COO)\b", re.I)),
    ("management", "Chief Financial Officer", re.compile(r"\b(?:chief financial officer|CFO)\b", re.I)),
    ("management", "Chief Technology Officer", re.compile(r"\b(?:chief technology officer|CTO)\b", re.I)),
    ("management", "Chief People Officer", re.compile(r"\b(?:chief people officer|CHRO)\b", re.I)),
    ("management", "Vice President", re.compile(r"\b(?:vice president|VP)\b", re.I)),
    ("hr_recruiting", "Human Resources / People", re.compile(r"\b(?:human resources|people operations|HR director|HR manager)\b", re.I)),
    ("hr_recruiting", "Talent Acquisition / Recruiting", re.compile(r"\b(?:talent acquisition|recruiter|recruiting manager|recruitment)\b", re.I)),
    ("hiring_manager", "Hiring Manager", re.compile(r"\bhiring manager\b", re.I)),
    ("staff", "Employee / Staff", re.compile(r"\b(?:employee|team member|staff member|works as|working as)\b", re.I)),
    ("management", "Owner", re.compile(r"\b(?:owner|proprietor)\b", re.I)),
)

GENERIC_DOMAIN_PARTS = {
    "www", "com", "org", "net", "co", "io", "ai", "jobs", "careers", "work", "about"
}
GENERIC_NAME_WORDS = {
    "the", "company", "inc", "llc", "ltd", "limited", "group", "holdings", "global",
    "official", "careers", "jobs", "team", "leadership", "management", "board",
    "contact", "about", "people", "staff", "our", "meet", "executive", "director",
    "chief", "officer", "founder", "human", "resources", "talent", "acquisition",
}


def build_research_queries(
    company_name: str,
    company_domain: str = "",
    job_title: str = "",
    location: str = "",
) -> list[tuple[str, str]]:
    """Build a balanced, deduplicated query plan for distinct dossier areas."""
    name = " ".join(company_name.replace('"', " ").split())[:160]
    if not name:
        return []
    context = " ".join(part for part in (job_title.strip()[:100], location.strip()[:80]) if part)
    exact = f'"{name}"'
    domain = company_domain.casefold().removeprefix("www.").strip()
    site = f"site:{domain} " if domain else ""
    queries = [
        ("company_identity", f"{exact} official website company {context}".strip()),
        ("public_contact", f"{site}{exact} contact phone email office".strip()),
        ("careers_hr", f"{site}{exact} careers recruitment human resources talent acquisition email".strip()),
        ("support", f"{site}{exact} support customer service contact email phone".strip()),
        ("leadership_board", f'{site}{exact} (founder OR CEO OR chairman OR chairperson OR "board of directors" OR leadership OR management)'.strip()),
        ("staff_hiring", f'{exact} ("team member" OR employee OR staff OR recruiter OR "hiring manager") {context}'.strip()),
    ]
    seen: set[str] = set()
    result: list[tuple[str, str]] = []
    for category, query in queries:
        key = " ".join(query.casefold().split())
        if key not in seen:
            seen.add(key)
            result.append((category, query))
    return result


def _email_category(address: str, context: str) -> str:
    local = address.partition("@")[0].casefold().replace(".", " ").replace("_", " ").replace("-", " ")
    local = re.sub(r"\d+", " ", local)
    if re.search(r"\b(?:hr|human resources|people|recruit|recruitment|talent|hiring)\b", local):
        return "hr_recruiting"
    if re.search(r"\b(?:career|careers|jobs|job application|vacanc)\b", local):
        return "careers"
    if re.search(r"\b(?:support|helpdesk|customer service|service desk)\b", local):
        return "support"
    if re.search(r"\b(?:info|contact|hello|office|enquir|inquir|general)\b", local):
        return "general_public"
    clues = context.casefold()
    if re.search(r"\b(?:human resources|people operations|talent acquisition|recruitment|careers|customer support)\b", clues):
        if re.search(r"\b(?:careers|job application|vacanc)\b", clues):
            return "careers"
        if re.search(r"\b(?:support|customer service|helpdesk)\b", clues):
            return "support"
        return "hr_recruiting"
    return "other_public"


def _domain_is_company(source_domain: str, company_domain: str) -> bool:
    source = source_domain.casefold().removeprefix("www.").rstrip(".")
    company = company_domain.casefold().removeprefix("www.").rstrip(".")
    return bool(source and company and (source == company or source.endswith("." + company)))


def _name_near_role(text: str, start: int, end: int, company_name: str) -> str:
    window_start = max(0, start - 100)
    window_end = min(len(text), end + 100)
    window = text[window_start:window_end]
    role_start = start - window_start
    candidates: list[tuple[int, str]] = []
    for match in NAME_RE.finditer(window):
        words = match.group(0).casefold().split()
        name = " ".join(match.group(0).split())
        if (
            len(words) < 2
            or any(word in GENERIC_NAME_WORDS for word in words)
            or name.casefold() in company_name.casefold()
            or company_name.casefold() in name.casefold()
        ):
            continue
        candidates.append((abs(match.start() - role_start), name))
    return min(candidates, default=(0, ""), key=lambda item: item[0])[1]


def _confidence(official: bool, category: str, text: str) -> str:
    if official:
        return "high"
    if category in {"leadership_board", "staff_hiring"} and len(text) > 50:
        return "medium"
    return "low"


def extract_research_facts(
    result: dict[str, str],
    company_name: str,
    company_domain: str = "",
    query_category: str = "",
) -> dict:
    """Extract sourced public company channels and people from one search result."""
    title = str(result.get("title", ""))[:300]
    snippet = str(result.get("description", ""))[:1500]
    text = f"{title}\n{snippet}"
    source_url = str(result.get("url", ""))[:500]
    source_domain = str(result.get("domain", ""))
    official = _domain_is_company(source_domain, company_domain)
    confidence = _confidence(official, query_category, text)
    facts: list[dict[str, str]] = []
    people: list[dict[str, str]] = []

    for address in dict.fromkeys(match.lower() for match in EMAIL_RE.findall(text)):
        email_domain = address.rpartition("@")[2].casefold()
        if not official and not _domain_is_company(email_domain, company_domain):
            continue
        facts.append({
            "kind": "email",
            "value": address,
            "label": _email_category(address, text),
            "confidence": confidence if official else "low",
            "source_url": source_url,
            "source_title": title,
            "evidence": text[:700],
        })

    for phone_match in PHONE_RE.finditer(text):
        raw_phone = phone_match.group(0).strip()
        digits = re.sub(r"\D", "", raw_phone)
        if not official or not 7 <= len(digits) <= 15:
            continue
        # Reject dates, years, and tiny numeric fragments likely to be false matches.
        if len(set(digits)) < 4:
            continue
        context_window = text[max(0, phone_match.start() - 60):phone_match.end() + 60]
        has_phone_context = bool(re.search(r"\b(?:phone|tel|telephone|call|office|contact|whatsapp|fax)\b", context_window, re.I))
        if not has_phone_context and (len(digits) < 10 or not re.search(r"[+()/-]", raw_phone)):
            continue
        facts.append({
            "kind": "phone",
            "value": re.sub(r"\s+", " ", raw_phone)[:60],
            "label": "company_public_phone",
            "confidence": "high" if has_phone_context else "medium",
            "source_url": source_url,
            "source_title": title,
            "evidence": text[:700],
        })

    seen_people: set[tuple[str, str]] = set()
    for kind, role, pattern in ROLE_PATTERNS:
        for match in pattern.finditer(text):
            name = _name_near_role(text, match.start(), match.end(), company_name)
            key = (name.casefold(), role.casefold())
            if not name or key in seen_people:
                continue
            seen_people.add(key)
            people.append({
                "name": name,
                "role": role,
                "category": kind,
                "confidence": confidence,
                "source_url": source_url,
                "source_title": title,
                "evidence": text[:700],
            })

    # A domain is only a website candidate until its identity is corroborated.
    parts = [p.casefold() for p in re.split(r"[^a-z0-9]+", company_name) if len(p) > 2]
    host_parts = [p for p in source_domain.casefold().split(".") if p not in GENERIC_DOMAIN_PARTS]
    meaningful_parts = [part for part in parts if part not in GENERIC_NAME_WORDS]
    joined_name = "".join(meaningful_parts)
    joined_host = "".join(host_parts)
    matching_parts = [part for part in meaningful_parts if part in host_parts]
    domain_match = bool(meaningful_parts and (len(matching_parts) >= min(2, len(meaningful_parts)) or (joined_name and joined_name in joined_host)))
    website = None
    if query_category == "company_identity" and source_url.startswith("https://") and domain_match:
        website = {
            "kind": "website",
            "value": f"https://{source_domain.casefold().removeprefix('www.')}",
            "label": "official_website_candidate",
            "confidence": "high" if joined_name and joined_name in joined_host else "medium",
            "source_url": source_url,
            "source_title": title,
            "evidence": text[:700],
        }
        facts.append(website)

    return {"facts": facts, "people": people}
