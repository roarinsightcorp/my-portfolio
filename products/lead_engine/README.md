# LeadsRein

LeadsRein turns job-alert emails into company research records and sourced, reviewable outreach
drafts. The current browser MVP provides multi-user workspaces, private forwarding aliases,
inbound-email capture, optional Gmail read-only import, public company research, and manually
approved drafts.

The intended expanded employer-research and job-seeker application workflow is captured in
[LEADSREIN_RESEARCH_SPEC.md](LEADSREIN_RESEARCH_SPEC.md). It includes the query plan, sourced
company dossier, confidence rules, profile matching, and premium CV tailoring boundaries.

## Run locally

The local `.env` file contains runtime settings and is excluded from version control.
For a fresh checkout, create it from the safe template once:

```powershell
Copy-Item .env.example .env
```

The browser UI works with the Gmail settings left blank.

```powershell
python -m pip install -r requirements-dev.txt
python -m uvicorn app:app --reload --env-file .env --no-access-log --port 8765
```

Open `http://127.0.0.1:8765/` to use the responsive browser UI or
`http://127.0.0.1:8765/docs` to exercise the API. The SQLite database is created at
`lead_engine.sqlite3` by default; set `LEAD_ENGINE_DB` to use another path.

## Forward job alerts to LeadsRein

Each user receives a private address such as `lr-<random>@inbound.leadsrein.com`. Forwarding
to this address is the privacy-first capture path: the application only processes forwarded
messages and does not need access to the user's mailbox.

The webhook endpoint is `POST /api/webhooks/inbound-email`. It accepts a Postmark-compatible
inbound email JSON payload with `To`, `MessageID`, `From`, `Subject`, `Date`, `TextBody`, and
`HtmlBody` fields and requires the configured `x-webhook-secret` header. The service deduplicates
provider message IDs, extracts company/job details, creates company records when names are
confident, and marks other alerts unresolved. Only a short message excerpt is retained; the
complete email and attachments are not stored.

To enable actual email delivery, an operator must configure an inbound email provider and DNS
for `inbound.leadsrein.com`, route provider webhooks to the endpoint above, and configure the
same secret on both sides. A private alias is issued by the app, but it will not receive mail
until that provider and domain routing are deployed.

Set these values in `.env`:

```dotenv
INBOUND_EMAIL_DOMAIN=inbound.leadsrein.com
INBOUND_WEBHOOK_SECRET=replace-with-a-long-random-secret
```

Generate a secret locally in PowerShell:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

The inbound route limits request bodies to 1 MB, compares the secret in constant time, does not
reveal whether an unknown alias exists, and is idempotent for a user's provider message ID.

## Optional Gmail job-alert import

The optional Gmail integration asks each signed-in user for Google's **Gmail read-only** scope. It
searches only the Gmail query the user submits, imports at most 100 results per request, and
automatically creates company records for confidently extracted names. It stores extracted
fields, website candidates, and up to 5,000 characters of message context—not the complete
message or attachment. Each record is tagged as a job-alert source and moved to
`collating_completed`; alerts without a confident company name are marked `unresolved`.
Company fields are drawn from the email; absent details are left blank rather than invented.
Links found in email are candidates, not proof of an official company site. Gmail access does
not include email sending. Optional public personnel-source search is configured separately
below.

For messages from `jobalerts-noreply@linkedin.com`, the importer reads LinkedIn's job-card rows
from the HTML body and saves each listing's title, employer, location, and canonical LinkedIn job
URL. Digest emails can create several company records and job listings from one email. Duplicate
mobile/desktop cards are collapsed by LinkedIn job ID; tracking query parameters are discarded.
The parser also removes LinkedIn's invisible formatting characters and repeated text fragments
before using the email excerpt for research. Re-importing an older alert enriches it with job
cards without creating a duplicate email record.

1. In Google Cloud Console, enable the Gmail API and create an OAuth client of type **Web
   application**. Add this exact authorised redirect URI:
   `http://127.0.0.1:8765/integrations/gmail/callback`
   Use a dedicated client for this app. The integration requests Gmail read-only access only,
   does not request incremental scope expansion, and rejects grants containing additional
   scopes. Revoke any previous broader grant for this app from the Google Account's third-party
   connections before reconnecting.
2. Save the downloaded OAuth client JSON outside the project directory.
3. Generate an encryption key:

   ```powershell
   python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   ```

4. Edit `.env` and set these values:

   ```dotenv
   GOOGLE_OAUTH_CLIENT_SECRETS=C:\secure\path\google-oauth-web-client.json
   LEAD_ENGINE_TOKEN_ENCRYPTION_KEY=paste-the-generated-key-here
   LEAD_ENGINE_PUBLIC_URL=http://127.0.0.1:8765
   ```

   Keep both the OAuth client file and encryption key private. Do not commit them. For a
   deployed site, use HTTPS, a production OAuth consent configuration, managed secret storage,
   and the matching public callback URL. Start Uvicorn with the documented `--env-file .env`
   and `--no-access-log` options so it loads these settings without writing one-time OAuth codes
   and state values to local access logs. Production proxies should redact those query parameters too.
5. Sign in, open **Job alerts**, select **Connect Gmail**, and approve the Google consent screen.
   Then run the default targeted query `from:(jobalerts-noreply@linkedin.com) newer_than:30d`.
   If you broaden the query to `from:(linkedin.com)`, LeadsRein searches this job-alert sender
   first, then fills remaining slots from the broader result set. Imported alerts from this
   address are also shown first in the alert list.
6. Import a targeted batch. Company records are created and linked automatically; open them
   from the alert list to review extracted fields. Website candidates remain unverified and
   should not be treated as official without confirmation.

Google OAuth apps in testing mode may require the Gmail address to be listed as a test user.
To revoke Google's grant, use the connected account's Google Account security settings;
removing the connection in this app deletes its locally stored encrypted token.

## Optional structured AI extraction

Without AI settings, alert fields are extracted with the local heuristic parser. Gemini works
through Google's OpenAI-compatible Chat Completions endpoint, so no OpenAI account or key is
needed. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey), then
configure `.env` like this:

```dotenv
LEAD_ENGINE_AI_API_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
LEAD_ENGINE_AI_API_KEY=your-private-gemini-api-key
LEAD_ENGINE_AI_MODEL=gemini-3.5-flash-lite
```

When configured, the app sends up to 5,000 characters of each alert excerpt to Gemini. During
company research, it can also send up to 30 public Brave result titles/snippets to extract named
people and roles. The model must support structured JSON output. Extracted fields are accepted
only when supported by a verbatim quote from the corresponding source. Provider failures fall
back to local extraction. AI output remains unverified research data and does not verify contacts
or authorize outreach. Keep this integration disabled if you do not want alert or search content
sent to Gemini. Google documents [Gemini OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai)
and [structured outputs](https://ai.google.dev/gemini-api/docs/structured-output). Gemini's free
tier has limited access and quotas; Google states that free-tier data may be used to improve its
products, so review its current [pricing and data-use terms](https://ai.google.dev/gemini-api/docs/pricing)
before sending real alert content.

### Job-seeker mode and application drafts

The same account can switch between **Business Growth** and **Job Seeker**. A job seeker
profile stores contact details, skills, summary, and an encrypted CV. Upload PDF, DOCX, or TXT
(up to 5 MB), or paste CV text. Set `LEAD_ENGINE_TOKEN_ENCRYPTION_KEY` before saving CV content.

Application drafting is opt-in: the profile consent checkbox states that the CV/profile, job
alert, and relevant employer research are sent to Google Gemini. Generation is blocked until
consent is enabled. Drafts include evidence quotes checked against the supplied CV and alert;
they are saved for review and never sent or submitted automatically. The optional automatic
draft setting processes future alerts after employer research facts have been collected.
Premium CV tailoring is enforced on the server: add entitled account emails to
`LEAD_ENGINE_PREMIUM_EMAILS` (comma separated). Without entitlement, match analysis, cover
letters, and cold emails remain available, while tailored CV sections are omitted.

## Find public decision-maker sources

Company details include a **Research company** action. It runs a six-area Brave Search query plan
for company identity, public contact channels, HR/careers, support, leadership/board, and staff
or hiring context. If the official domain is unknown, name-matching domain candidates trigger a
second domain-scoped pass. Each user is limited to five research actions per hour. One action
makes up to 11 Brave requests, with five results each. The company name, hiring signal, and known
website domain are sent as search queries. The app does not fetch or scrape result pages or
LinkedIn. It saves individual phone/email facts and multiple publicly associated people with
source URLs, evidence excerpts, provider, retrieval time, and confidence labels.

1. Create a Brave Search API key from the [Brave Search API dashboard](https://api-dashboard.search.brave.com/register).
2. Add it to the local `.env` file:

   ```dotenv
   BRAVE_SEARCH_API_KEY=your-private-api-key
   ```

3. Restart Uvicorn, open a company record, and select **Research company**.

Search snippets are only evidence candidates, not verified identities. Public phone numbers and
generic company channels are accepted only from an official-domain result. Public email
addresses must appear verbatim in an allowed result; no address is guessed. Named people and
roles remain candidates until their cited source is checked. Research does not automatically add
a person as an outreach contact. See the
[Brave Web Search API documentation](https://api-dashboard.search.brave.com/documentation/services/web-search)
for provider requirements and pricing.

The account owner reports that Brave has approved retaining the search-derived research needed
by this workflow. Keep that approval with the account's provider/compliance records and follow
any limits it specifies.

### Automatic research and draft preparation

The default workflow remains user-triggered. To queue company research whenever
a company arrives from Gmail, forwarded email, or the Add company form, set both of these values:

```dotenv
LEAD_ENGINE_AUTO_RESEARCH=true
BRAVE_SEARCH_API_KEY=your-private-api-key
```

The queue is stored in the local database, deduplicates active and completed jobs per company,
retries temporary failures, and shares the five-actions-per-hour workspace limit with manual
research. The company name, hiring signal, and website domain are sent to Brave Search. Results
remain sourced candidates; automation does not create outreach contacts or invent addresses.
The company page shows research facts, people, confidence, source links, queue state, and errors.

To create a private outreach draft immediately after you verify a contact, set
`LEAD_ENGINE_AUTO_DRAFT_ON_VERIFY=true`. A complete business truth profile is still required.
This only prepares a draft for your review; approval is separate and does not send email. Both
automation settings are off by default.

## First workflow

1. Register with `POST /auth/register` and copy the returned bearer token.
2. Set `Authorization: Bearer <token>` for protected endpoints.
3. Forward a job alert to the private alias shown under **Job alerts**, or use the optional
   Gmail importer.
4. Save the business truth profile through `PUT /me/profile`.
5. Review the extracted company and decision-maker sources; open and check each cited URL.
6. Verify a contact after checking its source. A draft can be prepared automatically if enabled,
   otherwise create it manually, then review and explicitly approve it.

Research progress is stored separately from contact-level outreach drafts. A user can only
read or change records in their own workspace.

## Current boundaries

- Gmail read-only import and human-reviewed job-alert promotion are available when OAuth is
  configured. Public decision-maker search is an optional Brave Search integration; results
  are evidence leads, not verified contact data.
- Contact records require a cited HTTPS source and a supported source type. The app does not
  scrape LinkedIn or invent personal email addresses.
- Drafts use the user's explicitly listed capabilities and require manual approval. Email
  sending and automated follow-ups are not implemented. First-touch emails should remain
  plain text; the current UI does not embed images.
- This MVP uses FastAPI and SQLite. The PRD's PostgreSQL/Prisma monorepo, async enrichment
  workers, AI-assisted drafts and hosted pitch pages, verified email provider, Gmail/Outlook
  sending, suppression management, drip scheduling, reply detection, billing, Kanban sync,
  desktop client, and Android share integration remain future phases. No email is sent by this
  application.
- Before production, deploy managed database/queue services, inbound email and DNS, secret
  storage, monitoring, rate limits, retention controls, and jurisdiction-specific privacy and
  outreach compliance.
