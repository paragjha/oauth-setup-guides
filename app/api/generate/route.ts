import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { slugify, Guide } from "@/lib/guide";
import { readGuide, writeGenerated, managedList } from "@/lib/store";

export const maxDuration = 300;

function line(obj: unknown) { return new TextEncoder().encode(JSON.stringify(obj) + "\n"); }

// Minimal in-memory rate limit — per cold start, not per user. shortcut: enough for a demo, not production.
const recent = new Map<string, number[]>();
function rateLimit(ip: string, max = 5, windowMs = 60_000) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length <= max;
}

export async function POST(req: NextRequest) {
  const { input } = (await req.json().catch(() => ({ input: "" }))) as { input?: string };
  const raw = (input ?? "").trim();
  if (!raw) return new Response("input required", { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(ip)) return new Response("rate limited", { status: 429 });

  const slug = slugify(raw);
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(line(obj));
      try {
        send({ status: `Resolving "${raw}" → ${slug}` });
        const existing = readGuide(slug);
        if (existing) {
          send({ status: `Cached guide for ${existing.app.name}` });
          send({ slug });
          controller.close();
          return;
        }
        if (!process.env.ANTHROPIC_API_KEY) {
          send({ error: `No cached guide for "${slug}" and ANTHROPIC_API_KEY is not set. Add it to .env.local.` });
          controller.close();
          return;
        }

        const client = new Anthropic();
        const managed = managedList();
        const managedHit = managed.includes(slug) || managed.includes(slug.replace(/-/g, "_"));
        send({ status: "Agent starting (Claude Sonnet 5.5 + web search)…" });

        const system = `You produce one OAuth-setup guide as structured JSON that validates against the provided schema.

Research order:
1. Composio's per-app guide at https://composio.dev/auth/${slug} (or similar); then
2. the provider's own developer docs.
Composio's managed-OAuth directory is snapshotted — ${managedHit ? `"${slug}" IS in the managed list.` : `"${slug}" is NOT in the managed list we snapshotted.`}
Composio's current OAuth callback URL is https://backend.composio.dev/api/v3/toolkits/auth/callback.

Rules for the guide:
- Lead with a verdict: difficulty (easy/medium/hard/gated), one-sentence summary.
- Separate "your effort" (hours) from "approval wait" (per path: testing / sensitive / restricted / partner / etc).
- Every blocker needs a concrete \`howToProceed\` workaround, not just the obstacle.
- Tag every step with owner: \`agent\` (reads docs, prepares config), \`agent_drafts\` (agent drafts, user submits), \`human\` (sign in, pay, verify identity, record a video, wait).
- Every claim has an \`evidence\` object: \`sourced\` with a real URL when you have one, \`uncertain\` otherwise. Never claim \`tested\`.
- Starter kit: console field values, optional manifest (YAML/JSON where the provider supports one), a Composio session snippet in Python, and an agent-handoff prompt that stops at human steps.
- Keep slug lowercase kebab-case. Website is the provider's main developer docs or product URL.
- Set verificationStatus to "agent_generated". checkedOn today (ISO).`;

        const userMsg = `App: ${raw}\nNormalized slug: ${slug}\n\nResearch and produce the guide now.`;

        // One request, server-side web tools do the research. Stream so long runs don't hit HTTP timeout.
        const sdkStream = client.messages.stream({
          model: "claude-sonnet-5-5",
          max_tokens: 16000,
          output_config: { format: zodOutputFormat(Guide), effort: "medium" },
          tools: [
            // Dynamic filtering needs the _20260209 variant; capped to avoid runaway tool loops.
            { type: "web_search_20260209", name: "web_search", max_uses: 6 },
            { type: "web_fetch_20260209", name: "web_fetch", max_uses: 4 },
          ],
          system,
          messages: [{ role: "user", content: userMsg }],
        });

        sdkStream.on("contentBlock", (block) => {
          if (block.type === "server_tool_use" && block.name) send({ status: `${block.name}…` });
          if (block.type === "web_search_tool_result") send({ status: "web_search results in" });
          if (block.type === "web_fetch_tool_result") send({ status: "web_fetch result in" });
        });

        const final = await sdkStream.finalMessage();
        if (final.stop_reason === "refusal") {
          send({ error: `Model declined: ${final.stop_details?.explanation ?? "refusal"}` });
          controller.close();
          return;
        }

        // Parse the structured output. parsed_output is populated by zodOutputFormat.
        const parsed = (final as unknown as { parsed_output?: unknown }).parsed_output;
        if (!parsed) {
          send({ error: "Model returned no structured output." });
          controller.close();
          return;
        }
        const guide = Guide.parse(parsed);
        // Prefer our normalized slug over the model's — the URL uses it.
        guide.app.slug = slug;
        writeGenerated(guide);
        send({ status: `Saved ${guide.app.name}` });
        send({ slug });
      } catch (e) {
        send({ error: e instanceof Error ? e.message : String(e) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson" } });
}
