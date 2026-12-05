# Verification log

What was checked for each guide, what the agent initially had wrong, and what remains unverified. Dates ISO (checked 2026-12-05).

Convention: every curated guide carries `verificationStatus`. Right now all four are `agent_generated` — written by this research agent from Composio's own per-app pages plus provider docs. None has been through a real end-to-end OAuth setup attempt by the user yet. Upgrade to `hand_verified` only after the real setup is done and the connection goes Active in Composio.

## Composio callback URL (affects every guide)

- Claim: `https://backend.composio.dev/api/v3/toolkits/auth/callback`.
- Source: https://composio.dev/auth/github explicitly flags that `https://backend.composio.dev/api/v1/auth-apps/add` is the older callback and the v3 URL is current. The LinkedIn page also uses the v3 URL. The Gmail page's code block still shows the v1 URL, so screenshots in docs are mixed.
- Guidance in every guide: paste the URL the Composio Auth Config drawer shows, not a hardcoded one.
- Not verified: that v1 still works for existing auth configs.

## Managed vs BYO counts

- Claim: 139 managed, 548 bring-your-own.
- Source: https://docs.composio.dev/toolkits/managed-auth, scraped 2026-12-05. Numbers come directly from the page's own counter.
- Snapshot at `data/composio-managed.json` lists the 139 managed slugs.

## GitHub

- Easy tier confirmed by Composio's own walkthrough (9 UI steps across 2 consoles).
- Agent initially leaned on GitHub App; corrected to OAuth App because Composio's current GitHub toolkit uses OAuth2 client credentials (stated on https://composio.dev/auth/github).
- Scope set listed in the guide copies Composio's example (repo, user, gist, notifications, project, workflow, codespace) — minimize before shipping.
- Not verified: real setup attempt (user has not yet created a test OAuth app).

## Slack

- Managed Standard vs Legacy table taken directly from https://docs.composio.dev/toolkits/managed-auth#slack-managed-apps.
- Manifest format in the starter is based on https://api.slack.com/reference/manifests; not pasted into a real workspace.
- App Directory review timeline given as "weeks" — Slack publishes no fixed SLA. Marked `sourced` with a note.
- Not verified: the manifest's exact validity (Slack validates on paste). User should accept any Slack console corrections when creating the app.

## Gmail

- Scope tiers (non-sensitive, sensitive, restricted) and CASA requirement for restricted scopes: https://developers.google.com/workspace/gmail/api/auth/scopes.
- Testing-mode 7-day auth expiry: taken verbatim from Composio's Gmail guide ("Google generally expires data-scope authorizations after seven days"). Flagged as the main blocker for a testing-mode demo.
- Domain verification requirement and the own-domain-forwarder pattern: pulled from the Gmail guide + white-labeling docs. The Next.js forwarder snippet in the guide is copied from Composio's own doc.
- Review timelines: Google publishes no fixed SLA; ranges in the guide are marked `uncertain` or `sourced` with a note.
- Not verified: real submission or CASA engagement.

## LinkedIn

- Marked `gated` because gated-product review is the real blocker. The developer app creation itself is self-serve (per https://composio.dev/auth/linkedin).
- Partner Program gates (Marketing Developer Platform, Advertising, Lead Sync, Community Management): cross-referenced against Microsoft's current LinkedIn developer docs (`learn.microsoft.com/en-us/linkedin/`). URLs cited in the guide.
- Timeline estimates marked `uncertain` — LinkedIn publishes no SLA and my ranges reflect agency reports, not a measured sample.
- This is the "honest handling of unverifiable" archetype: guide stays `agent_generated`, uncertainties visible.

## What's missing before any guide becomes `hand_verified`

For each showcase app, do these with the user before promoting the badge:
1. Create the real OAuth app (GitHub / Slack from manifest / Google in testing mode).
2. Create the Composio Auth Config with the real Client ID/Secret.
3. Connect the user's own test account and confirm Active.
4. Record what the agent-generated JSON got wrong (missing field, outdated label, step out of order).
5. Fix the JSON, set `verificationStatus: "hand_verified"`, and populate `verificationLog`.
