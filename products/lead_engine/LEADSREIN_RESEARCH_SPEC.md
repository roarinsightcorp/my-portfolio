# LeadsRein employer research and application generation

## Product goal

A job alert is a discovery signal, not the employer dossier. LeadsRein should normalize the
signal, identify the actual hiring company, research public business information across the
web, and prepare relevant application and outreach material from the user's own verified
professional profile. The workflow should run automatically after the user connects an allowed
source and configures the research provider.

The current product does not send email or submit job applications. Generated material is a
draft for the user's use. Tailored CV generation is a premium capability and should be gated
separately from free research and basic document generation.

## Normalized job signal

Each source adapter (LinkedIn email first, other job boards later) should map to the same record:

- source provider and source message/job identifier
- source message date and original job URL, if available
- employer name exactly as stated, plus employer candidates and evidence
- role title, job description excerpt, location, employment type, and requisition ID when present
- source excerpt and links, subject to the source's retention rules
- extraction method, confidence, and warnings

Missing alert details stay empty. The source email is never treated as proof of the employer's
website, contact details, or current staff.

## Automatic employer research pipeline

### 1. Resolve the employer

Start with the company named in the job alert. Exclude the sender, LinkedIn, recruiter, job board,
and email-tracking domains from employer candidates. Search the exact company name with the job
title and location, then compare candidate websites using independent signals: name match,
domain/company-name match, official-site wording, location, and whether the site describes the
same business. Keep candidates separate when the employer cannot be resolved confidently.

Do not set a website merely because an alert contains a link. Links from LinkedIn, job boards,
URL shorteners, aggregators, and tracking redirects are not official-site evidence.

### 2. Run a query plan, not one generic search

Search should produce independent evidence for each dossier area. Query templates should include
the exact company name and, once resolved, its domain:

1. official company website, about, products, locations, and industry
2. official contact page, office phone, and public contact email
3. official careers, recruitment, talent acquisition, and HR contact channels
4. official support and customer-service contact channels
5. founder, CEO, chairperson/chairman, and board of directors
6. leadership, executive team, management team, and department heads
7. public team/staff pages and people explicitly associated with the employer
8. the hiring role, department, hiring manager, and location from the alert

Use official company sources first. Use reputable public sources for leadership corroboration.
LinkedIn can be a search result/source link, but LeadsRein must not scrape LinkedIn or bypass its
access controls. Search provider, query, timestamp, and source URL are recorded for traceability.

### 3. Extract a sourced company dossier

The dossier should store multiple values per field, not overwrite them into one guessed value:

- **Company:** canonical name, aliases, official website, locations, industry, short description
- **Phone:** each public business number, label/location, normalized number when possible
- **Email:** each published address, classified as HR/recruiting, careers, support, general/public,
  or other
- **People:** name, current/published role, department, relationship category (founder, CEO,
  chair, board, management, HR/recruiting, hiring manager, staff/other), public business email
  or phone only when explicitly published, and associated source
- **Hiring signal:** role, location, requisition, job URL, and relevant description excerpt

Never construct a personal email address from a naming pattern. Keep a public address only when
the address appears in an allowed source and its relationship to the business is supported.
Generic addresses such as careers@ or support@ should be classified from the published address
and page context, not inferred from a person's role.

### 4. Evidence and confidence

Every stored field value has its own source URL, source title, retrieval date, evidence excerpt or
quote when retention is permitted, provider, and confidence. Do not treat model confidence as
proof. Confidence comes from evidence quality and corroboration:

- **High:** official company-domain page explicitly states the value, or two independent
  reputable sources agree
- **Medium:** one reputable non-official source states it, or official-domain association is
  likely but not explicit
- **Low:** ambiguous name match, search snippet only, stale page, or weak company/domain match

Only high-confidence employer identity and contact channels are eligible for automatic use in
generated materials. Medium and low confidence facts remain labeled candidates. A source can
support one field without supporting the rest of the record.

### 5. Completeness and refresh

Research is complete when the company identity and official website have high confidence, the
query plan has run, and each requested dossier area has either sourced findings or an explicit
"not found" outcome. Do not keep searching indefinitely for a field that is not public. Record
which query categories ran and when; allow a refresh after a configurable interval or when a new
job alert provides materially new employer evidence.

The research queue must be idempotent, rate-limited, retryable, and isolated by workspace. A
provider failure must not discard the alert. Duplicate facts should merge by normalized value
while preserving every allowed source and the newest observation date.

## Profile comparison and generated material

### Job seeker profile

Add a distinct seeker profile; the existing business-truth profile is for selling services and
must not be reused as a CV. The seeker profile should contain structured experience, education,
skills, certifications, location/work authorization preferences, and a source CV. Each extracted
claim should point back to the user's CV or profile entry. The user owns and can correct these
claims.

### Match analysis

Compare job requirements with the seeker's evidence-backed skills and experience. Return matched
requirements, partial matches, gaps, and supporting profile evidence. Do not invent experience,
seniority, outcomes, qualifications, work authorization, or contact details. Mark inferred
recommendations separately from facts.

### Outputs

- **Cover letter:** tailored to the role and employer using only supported seeker claims and
  high-confidence employer/job facts.
- **Cold email:** concise first-contact draft using a verified public business channel and only
  relevant job context. It is never sent automatically.
- **Tailored CV (premium):** reorder and phrase existing supported CV material for the target
  role; do not add fabricated achievements or credentials. Keep the original CV immutable and
  store each tailored version with the target job, timestamp, and source claims.

Generation is triggered automatically when the required inputs and confidence thresholds are
met. If required information is missing, record the precise gap and continue research where
possible; do not ask the user to re-enter facts already present in the job alert or profile.

## Provider and retention

The account owner reports that Brave has approved retaining the search-derived research needed
by this workflow. Keep the approval and any limits with deployment records; if its scope changes,
adjust stored fields and retention accordingly. The implementation retains source URLs and short
evidence excerpts so research facts can be traced.

Alert excerpts and CV/profile content are sent only to explicitly configured providers. Document
each external data flow, minimize the payload, and provide deletion/retention controls before
production use.

## Current implementation gaps

- LinkedIn Gmail parsing is heuristic and the optional AI extraction only extracts from the email;
  it does not perform web research.
- Public research now has a six-area query plan and storage for multiple public company facts and
  multiple people per source. Phone/email extraction is conservative and source-linked; public
  snippets may still omit details or produce low-confidence candidates.
- The current profile is a business-development truth profile, not a job-seeker profile/CV.
- There is no match analysis, cover-letter generation, job-seeker cold email, CV tailoring, or
  premium entitlement system.
- Brave result persistence needs written provider clearance or a replacement provider before the
  automatic research flow can be safely enabled.
