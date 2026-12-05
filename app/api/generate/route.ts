import { NextRequest } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { slugify, Guide } from "@/lib/guide";
import { readGuide, writeGenerated, managedList } from "@/lib/store";

export const maxDuration = 300;

function line(obj: unknown) { return new TextEncoder().encode(JSON.stringify(obj) + "\n"); }

const recent = new Map<string, number[]>();
function rateLimit(ip: string, max = 5, windowMs = 60_000) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length <= max;
}

export async function POST(req: NextRequest) {
  const { input, force } = (await req.json().catch(() => ({ input: "" }))) as { input?: string; force?: boolean };
  const raw = (input ?? "").trim();
  if (!raw) return new Response("input required", { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(ip)) return new Response("rate limited", { status: 429 });

  const slug = slugify(raw);
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (obj: unknown) => { if (!closed) controller.enqueue(line(obj)); };
      const close = () => { if (!closed) { closed = true; controller.close(); } };
      try {
        send({ phase: "resolve", status: `Resolving "${raw}" → ${slug}` });
        const existing = force ? null : await readGuide(slug);
        if (existing) {
          send({ status: `Cached guide for ${existing.app.name}` });
          send({ slug });
          return;
        }
        const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
        if (!apiKey) {
          send({ error: `No cached guide for "${slug}" and GEMINI_API_KEY is not set. Add it to .env.local.` });
          return;
        }

        const ai = new GoogleGenAI({ apiKey });
        const managed = managedList();
        const managedHit = managed.includes(slug) || managed.includes(slug.replace(/-/g, "_"));

        // --- Step 1: research → markdown summary. Grounding is off (needs billing); can be re-enabled by passing tools: [{ googleSearch: {} }] to config. ---
        send({ phase: "research", status: "Reading what the model knows about this provider…" });
        const researchPrompt = `Research how a developer sets up a custom OAuth app for "${raw}" to use with Composio.

Facts you must find and name sources for:
- Does Composio have a managed OAuth app for this toolkit? (Snapshot says: ${managedHit ? "YES" : "NO"}.)
- Official Composio per-app guide, if one exists (try https://composio.dev/auth/${slug}).
- Provider's developer-portal URL where the OAuth app is created.
- Required console fields (name, redirect URI, scopes, policy URLs).
- Whether the provider supports a manifest / one-paste app creation.
- Review or approval requirements: business verification, partner program, security assessment, scope tiers, review timelines (quote the provider's own pages).
- Known gotchas and workarounds (e.g. domain verification, testing-mode expiries, scope gates).
- Three reasons a developer would bring their own app even when managed OAuth exists.

Quote URLs you are confident about (official developer portals, Composio docs). Flag anything you cannot verify as "uncertain".

Keep the output as plain markdown, under 2000 words. This research is the only source the formatter sees.`;

        const researchStream = await ai.models.generateContentStream({
          model: "gemini-3.5-flash-lite",
          contents: researchPrompt,
        });

        let research = "";
        let chunks = 0;
        for await (const chunk of researchStream) {
          const text = chunk.text ?? "";
          if (text) {
            research += text;
            chunks++;
            if (chunks % 5 === 0) send({ status: `researching… (${research.length} chars)` });
          }
        }
        if (!research.trim()) {
          send({ error: "Research step returned no text (Gemini may have declined)." });
          return;
        }
        send({ phase: "format", status: `Research done (${research.length} chars). Structuring the guide…` });

        // --- Step 2: format into our Guide schema. No grounding here — Gemini supports schema only without tools. ---
        const jsonSchema = z.toJSONSchema(Guide);
        const formatPrompt = `Convert the research below into a single JSON object that validates against the response schema.

Rules:
- app.slug must be "${slug}". app.name is the canonical product name. website is the provider's main developer docs or product URL.
- checkedOn is today's date, ISO (YYYY-MM-DD).
- verificationStatus is "agent_generated".
- Lead with a one-sentence verdict; difficulty ∈ {easy, medium, hard, gated}.
- Separate "your effort" (hours) from "approval wait" (per path).
- Every blocker needs a concrete howToProceed workaround.
- Tag every step with owner: "agent" (reads docs, prepares config), "agent_drafts" (agent drafts, user submits), "human" (sign in, pay, verify identity, record a video, wait).
- Every claim's evidence is {level: "sourced", sourceUrl} when the research names a URL, else {level: "uncertain", note}. Never "tested".
- Composio's current OAuth callback URL is https://backend.composio.dev/api/v3/toolkits/auth/callback.
- Starter kit: console field values, optional manifest if the provider supports one, a Composio Python snippet (session with auth_configs), and an agent-handoff prompt that stops at every human step.

RESEARCH:
${research}`;

        const formatResp = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: formatPrompt,
          config: { responseMimeType: "application/json", responseJsonSchema: jsonSchema },
        });

        const jsonText = formatResp.text ?? "";
        if (!jsonText.trim()) {
          send({ error: "Format step returned no JSON." });
          return;
        }
        let parsed: unknown;
        try { parsed = JSON.parse(jsonText); }
        catch (e) {
          send({ error: `Model returned invalid JSON: ${(e as Error).message}` });
          return;
        }
        const guide = Guide.parse(parsed);
        guide.app.slug = slug; // our normalized slug wins; URL uses it
        guide.checkedOn = new Date().toISOString().slice(0, 10);
        send({ phase: "save", status: "Validated. Saving…" });
        await writeGenerated(guide);
        send({ status: `Saved ${guide.app.name}` });
        send({ slug });
      } catch (e) {
        console.error("[generate]", e);
        send({ error: e instanceof Error ? e.message : String(e) });
      } finally {
        close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson" } });
}
