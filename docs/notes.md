# Working notes

Claims marked (unverified) still need checking against sources or a real setup attempt.

## Three layers
1. **Provider OAuth app**: client ID/secret, redirect URIs, scopes, and consent-screen branding. The developer creates one per provider.
2. **Integration**: the developer's product connected to an OAuth app. In Composio this is an "auth config" that points to either a managed app or the developer's own app.
3. **User connections**: each end user consents, and the agent gets a token for that user.

## What Composio's managed-auth page says (read 2026-12-05)
Source: https://docs.composio.dev/toolkits/managed-auth
- 139 toolkits have Composio-managed OAuth. 548 are bring-your-own (BYO). We re-check these counts when we snapshot.
- Managed apps work in production. The page gives three reasons to bring your own app: your app name on the consent screen, custom scopes, and a separate rate-limit quota (managed apps share one).
- For BYO: register the app with the provider, then create a custom auth config with the client ID and secret.
- Slack has two managed apps. Standard is approved by Slack and gets higher rate limits, but lacks 4 message triggers. Legacy is unapproved and has lower limits, but gets every trigger. Takeaway: approval changes limits and features. It's not just pass/fail.
- API: the toolkit's `composio_managed_auth_schemes` field tells you whether managed OAuth exists.
- Composio already publishes per-app guides at `composio.dev/auth/<app>` (e.g. /auth/slack). We still need to see what they cover and where the gaps are.

## Product: the five questions every guide answers
1. **Do I need my own app?** Check the Composio managed list first. If managed OAuth exists, still flag the three reasons to bring your own (branding, scopes, quota).
2. **How long?** Two separate numbers: *your effort* (hours) and *approval wait* (days or weeks). Give ranges with sources, broken down by path (e.g. testing mode, sensitive scopes, restricted scopes).
3. **What blocks me?** A blockers checklist. Each item has a requirement, when it applies, **how to proceed** (a workaround or interim path, e.g. Google testing mode with up to 100 users while verification is pending), and evidence.
4. **Agent vs me?** Each step gets an owner: `agent` (reads docs, prepares config, writes code, tests), `agent_drafts` (agent drafts, you submit: scope justifications, review answers), or `human` (sign-in, identity or business verification, payment, demo video, CAPTCHA, waiting). Rule: anything that needs your identity, a legal agreement, or money is yours. The page shows a summary count at the top of the steps.
5. **How sure?** Every claim carries evidence: `tested` / `sourced` (with link) / `uncertain`, plus a checked-on date. Each guide is marked `hand_verified` or `agent_generated`. Curated guides include a verification log (claim → agent said → we found → fix).

## Starter kit (the "component" equivalent): 3 tabs
1. **Config & Manifest**: the value for each field in the provider console, with copy buttons. Includes a paste-in manifest where the provider supports one (Slack app manifest, GitHub App manifest; both unverified).
2. **Composio Wiring**: a BYO auth-config snippet (secrets from env vars) plus the Composio callback URL.
3. **Agent Handoff Prompt**: paste it into Claude Code or Cursor. The agent does the agent steps and stops at each human step.
Review-kit items (scope justifications, demo video shot list) go under blockers, not a separate tab.

## Difficulty archetypes (showcase)
- Easy: GitHub (self-serve, minutes).
- Medium / manifest: Slack.
- Hard: Google Gmail. Testing mode allows up to 100 users. Sensitive scopes need verification. Restricted scopes need the annual CASA assessment (unverified).
- Gated: LinkedIn or Meta (partner program / app review). This one stays agent-generated and sourced-only, with uncertainty shown honestly.

## Architecture decisions
- One zod schema (`lib/guide.ts`) shared by the curated JSON, the agent's structured output, and the page renderer. That's why live guides look like curated ones.
- Live agent: one streamed Messages API call with server-side web_search and web_fetch tools. Model `claude-sonnet-5-5` at effort `medium`, for speed in the demo. Structured output validated with zod. Progress is streamed to the page.
- Composio's managed list is snapshotted to `data/composio-managed.json` and injected into the prompt, so the agent doesn't fetch that page on every run.
- Input can be a name or a URL. The agent resolves a canonical name and a normalized slug. Cached by slug, with an explicit Regenerate button. Basic per-IP rate limit.
- Storage: curated guides in `guides/*.json`. Generated guides go to Vercel Blob in production (required) and `.data/` in local dev.
- Setup uses `ANTHROPIC_API_KEY` in `.env.local`.

## UI: HeiGin UI library (decided 2026-12-05)
- Use HeiGin UI (https://github.com/paragjha/HeiGin-Design-Library) instead of plain Tailwind. Copy components with `node scripts/copy-component.mjs <names> --dest <dir>`, which copies each component plus its tokens and helpers and never overwrites existing files.
- Candidate components: badge, card, tabs, button, kbd, toast, skeleton, spinner, empty-state, table, search-input. From crm/: agent-thinking and agent-task-trail (live generation view), trust-rung-badge and status-badge (evidence levels), page-header, record-header, metric-card, task-row, approval-card, detail-list, filter-chip, filter-toolbar, activity-timeline.
- Some components use Base UI primitives and CSS modules, so their dependencies must be added to package.json.
- License: HeiGin's license is proprietary. The owner (the user) approves this use. Add this line to the README: "HeiGin UI components used with permission of the copyright holder."
- Open question before submitting: the copied source will sit in a repo shared with Composio. Confirm the owner is fine with that distribution, or keep the repo private and share it only with reviewers.
