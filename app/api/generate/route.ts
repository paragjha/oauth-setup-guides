import { NextRequest } from "next/server";
import { slugify } from "@/lib/guide";
import { readGuide } from "@/lib/store";

export const maxDuration = 300;

// shortcut: no live LLM yet; returns the cached guide when there is one, else a clear "configure provider" message.
// When we wire the live agent, only this file changes.

function line(obj: unknown) { return new TextEncoder().encode(JSON.stringify(obj) + "\n"); }

export async function POST(req: NextRequest) {
  const { input } = (await req.json().catch(() => ({ input: "" }))) as { input?: string };
  const raw = (input ?? "").trim();
  if (!raw) return new Response("input required", { status: 400 });

  const slug = slugify(raw);
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(line({ status: `Resolving "${raw}" → ${slug}` }));
      await new Promise((r) => setTimeout(r, 200));
      const existing = readGuide(slug);
      if (existing) {
        controller.enqueue(line({ status: `Found cached guide for ${existing.app.name}` }));
        controller.enqueue(line({ slug }));
        controller.close();
        return;
      }
      if (!process.env.ANTHROPIC_API_KEY) {
        controller.enqueue(line({
          error: `No cached guide for "${slug}" and the live agent isn't configured. Set ANTHROPIC_API_KEY in .env.local (or pick an app from the library).`,
        }));
        controller.close();
        return;
      }
      // When the key is present, this is where the streamed Claude call goes:
      //   anthropic.messages.stream({ model: "claude-opus-5-5", tools: [{type:"web_search_...}, ...], output_config: {format: zodSchemaFormat(Guide)}, ...})
      controller.enqueue(line({ error: "Live generation not implemented yet — see app/api/generate/route.ts." }));
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson" } });
}
