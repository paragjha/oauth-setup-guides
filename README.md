# OAuth Setup Guides

Decision-first guides for setting up provider OAuth apps for AI agents, built for the Composio APM take-home.

A developer building an agent that needs their user's Gmail or Slack usually has to register their own OAuth app with the provider. Composio has managed apps for 139 toolkits, but 548 toolkits need their own — and even the managed path has limits that push teams off it in production.

Existing docs cover the *steps*. What they don't tell you is **should I even do this, and when will I ship?** Every guide here opens with a verdict (easy / medium / hard / gated, effort vs wait, top blocker), then the detail is below.

## What's in the box

- **Four curated guides** spanning the difficulty spectrum: [GitHub](guides/github.json) (easy), [Slack](guides/slack.json) (medium, with a paste-in app manifest), [Gmail](guides/gmail.json) (hard — scope tiers, verification, CASA assessment), [LinkedIn](guides/linkedin.json) (gated — Partner Program with no SLA).
- **A shared schema** ([lib/guide.ts](lib/guide.ts)) used by both the curated JSON and the live agent. Every claim carries an evidence badge: `tested` / `sourced` / `uncertain`, with a link. Every blocker has a `howToProceed` workaround. Every step is tagged `agent` / `agent_drafts` / `human`.
- **A starter kit** per app (the "component" equivalent of a shadcn block): console field values with copy buttons, a paste-in manifest where the provider supports one, the Composio wiring snippet, and an agent-handoff prompt you can paste into Claude Code or Cursor that stops at every human step.
- **A live generation box** — submit an app name or URL and the agent fills in the same schema, zod-validated and cached by slug (see [Live generation](#live-generation)).
- **A snapshot** of Composio's managed-OAuth list ([data/composio-managed.json](data/composio-managed.json), 139 slugs) so we don't hit `docs.composio.dev` on every generation.

## Run it

```bash
npm install
npm run build
npm run dev
# http://localhost:3000
```

Node 20+. The one dependency with a quirk: Base UI (via HeiGin components) needs React 19, which the Next 16 scaffold already provides.

## Live generation

[app/api/generate/route.ts](app/api/generate/route.ts) runs two Gemini 3.5 Flash Lite calls — research in markdown, then format into the `Guide` schema via `responseJsonSchema` — zod-validates, caches by slug, and streams NDJSON progress to the UI. To turn it on:

1. Put `GEMINI_API_KEY=...` in `.env.local` (gitignored). A free-tier Google AI Studio key is enough; usage is yours to watch.

Google Search grounding is deliberately off — it requires billing on the AI Studio project. The research step runs on the model's own knowledge, so generated guides stay `agent_generated` and their URLs are not live-verified. Flip the `tools: [{ googleSearch: {} }]` config back on in the route if you've enabled billing and want fresher citations.

Swapping the provider: all of this lives in `app/api/generate/route.ts`. The schema, UI, cache and storage don't know which LLM is behind the box.

## Key decisions

- **Decision-first format over step-by-step.** Existing docs already have steps. The gap is a verdict a developer can defend to a teammate.
- **One schema everywhere.** The curated JSON, the live agent's structured output, and the page renderer all use [lib/guide.ts](lib/guide.ts). That's why a generated guide looks like a hand-verified one.
- **Honest confidence.** Evidence badges and `verificationStatus` are visible per claim and per guide. Gated apps stay `agent_generated` instead of being dressed up.
- **Managed-first framing.** All four showcase apps have managed OAuth. The guide's first question is "do you even need your own app?" — only the blockers that push you off managed matter.
- **Snapshot, don't scrape.** The Composio managed list is a committed JSON file. Live agent runs don't re-fetch it. Re-snapshot by hand when it looks stale.

## Limitations (what we didn't check)

- All four curated guides are `agent_generated`. No real end-to-end OAuth-app setup was done; step labels in provider consoles may have drifted since Composio's own screenshots. [docs/verification.md](docs/verification.md) names what was and wasn't checked.
- Approval timelines (Google verification, Slack App Directory, LinkedIn Partner Program) are provider-published ranges or agency reports; none is a measured sample.
- Live generation runs without Google Search grounding, so a generated guide's URLs reflect what the model remembers, not what's live right now — hence the `agent_generated` label.
- The `/api/generate` rate limit is in-memory per worker (resets on cold start). Vercel Blob storage is wired in `lib/store.ts` and activates automatically when `BLOB_READ_WRITE_TOKEN` is set (generated guides go to the `guides/` prefix in Blob); the local `.data/` path is dev-only. Not yet exercised against a live Blob store.
- `slugify` picks the label before the TLD, which gets multi-part TLDs (`.co.uk`) and marketing subdomains wrong. The agent's canonical slug is meant to override.

## Credits

HeiGin UI components used with permission of the copyright holder.
