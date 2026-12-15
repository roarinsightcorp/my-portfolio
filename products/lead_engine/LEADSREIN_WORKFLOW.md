# LeadsRein workflow

## End-to-end path

1. Capture a job alert through a private forwarding alias or a user-triggered Gmail read-only
   search. Deduplicate each source message and retain a limited excerpt.
2. Extract company, job, and location fields locally. If an OpenAI-compatible provider is
   configured, use its structured extraction only when the returned fields include source quotes.
3. Create or update the company record in the workspace database.
4. Optionally queue public decision-maker research. The worker saves public URLs and snippets;
   it does not create a contact or treat a candidate identity as verified.
5. A person opens the cited source, adds an authorized business contact, and verifies it.
6. Optionally prepare a private outreach draft after contact verification. The business truth
   profile is required, and the draft stays pending for review.
7. A person may approve a draft. Approval does not send email.

## Current product boundaries

- FastAPI and SQLite remain the application stack and system of record.
- Gmail, AI extraction, Brave Search, automatic research, and automatic draft preparation are
  optional integrations or settings. Each is disabled until configured.
- Public source results and AI extracted fields are research candidates, not verified facts.
- Contact verification, draft approval, and email sending are separate steps. The app does not
  send email or run follow-up campaigns.
- Provider credentials belong in local environment configuration or managed deployment secrets,
  never in source control.
