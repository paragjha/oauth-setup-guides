# Working notes (unverified — check against sources before using in guides)

## Three layers
1. **Provider OAuth app** — client ID/secret, redirect URIs, scopes, consent-screen branding. Developer creates once per provider.
2. **Integration** — developer's product wired to an OAuth app (Composio "auth config": managed app or own app).
3. **User connections** — each end user consents; agent gets a per-user token.

Managed OAuth = borrow Composio's app (fine for prototyping). Own app needed for: own branding on consent screen, extra scopes, own quotas, apps not in the managed directory, compliance.

## Difficulty tiers (from memory, to verify)
- Self-serve, minutes: GitHub, Slack (unlisted), Notion, Linear.
- Self-serve, review to go public: Google (testing mode ≤100 users; sensitive scopes → verification; restricted scopes → annual CASA assessment).
- App review / business verification: Meta, TikTok, X.
- Partner programs: LinkedIn, Salesforce AppExchange.
- Enterprise/admin-created: Workday, some ERPs.

## Guide schema (draft)
difficulty · active effort · approval wait · steps · requirements/gotchas · agent-vs-human split · sources · per-claim evidence label (tested / sourced / uncertain) · shareable URL

## Plan sketch
- One schema shared by curated library and live agent.
- Research agent: search → read provider docs → fill schema with citations; stream progress to UI.
- Web app: library, guide page (permalink), "generate for any app" box.
- ~5 showcase apps across tiers (candidates: GitHub, Slack, Google/Gmail, LinkedIn or Meta, Salesforce).
- Verification write-up: real setup attempts on GitHub + Google; record corrections.

## Open decisions
- Stack/hosting (default candidate: Next.js on Vercel + Claude API).
- Final showcase app list.
- Which real setup attempts to run with own accounts.
