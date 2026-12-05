import { z } from "zod";

// One contract for curated guides, the agent's structured output, and the page renderer.

export const Evidence = z.object({
  level: z.enum(["tested", "sourced", "uncertain"]),
  sourceUrl: z.string().optional(),
  note: z.string().optional(),
});

export const Owner = z.enum(["agent", "agent_drafts", "human"]);

export const Guide = z.object({
  app: z.object({ name: z.string(), slug: z.string(), website: z.string() }),
  checkedOn: z.string(), // YYYY-MM-DD
  verificationStatus: z.enum(["hand_verified", "agent_generated"]),
  verificationLog: z
    .array(z.object({ claim: z.string(), agentSaid: z.string(), found: z.string(), fix: z.string() }))
    .optional(),
  verdict: z.object({
    difficulty: z.enum(["easy", "medium", "hard", "gated"]),
    summary: z.string(),
  }),
  needOwnApp: z.object({
    managedAvailable: z.boolean(),
    reasonsForOwnApp: z.array(z.string()),
    evidence: Evidence,
  }),
  effort: z.object({ hours: z.string(), evidence: Evidence }),
  wait: z.array(z.object({ path: z.string(), duration: z.string(), evidence: Evidence })),
  blockers: z.array(
    z.object({
      requirement: z.string(),
      appliesWhen: z.string(),
      howToProceed: z.string(),
      evidence: Evidence,
    }),
  ),
  steps: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      owner: Owner,
      consoleUrl: z.string().optional(),
      evidence: Evidence,
    }),
  ),
  starter: z.object({
    config: z.object({
      fields: z.array(z.object({ field: z.string(), value: z.string(), note: z.string().optional() })),
      manifest: z.object({ format: z.enum(["yaml", "json"]), content: z.string(), evidence: Evidence }).optional(),
    }),
    composio: z.object({ callbackUrl: z.string(), snippet: z.string() }),
    agentPrompt: z.string(),
  }),
});

export type Guide = z.infer<typeof Guide>;

/** Name or URL -> lowercase kebab-case slug. "https://www.linear.app/x" -> "linear", "Google Gmail" -> "google-gmail". */
export function slugify(input: string): string {
  let s = input.trim().toLowerCase();
  const looksLikeUrl = /^https?:\/\//.test(s) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/.test(s);
  if (looksLikeUrl) {
    const host = new URL(s.startsWith("http") ? s : `https://${s}`).hostname.replace(/^www\./, "");
    const parts = host.split(".");
    // shortcut: takes the label before the TLD; multi-part TLDs (co.uk) and app subdomains get it wrong, the agent's canonical slug overrides
    s = parts.length > 1 ? parts[parts.length - 2] : parts[0];
  }
  return s.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const OWNER_LABEL = { agent: "Agent", agent_drafts: "Agent drafts → you submit", human: "You" } as const;
const ev = (e: z.infer<typeof Evidence>) => `_[${e.level}${e.sourceUrl ? `: ${e.sourceUrl}` : ""}]_`;

export function ownerCounts(g: Guide) {
  const counts = { agent: 0, agent_drafts: 0, human: 0 };
  for (const s of g.steps) counts[s.owner]++;
  return counts;
}

export function toMarkdown(g: Guide): string {
  const c = ownerCounts(g);
  const lines = [
    `# ${g.app.name} OAuth app setup`,
    `${g.app.website} · checked ${g.checkedOn} · ${g.verificationStatus.replace("_", " ")}`,
    ``,
    `**Difficulty: ${g.verdict.difficulty}.** ${g.verdict.summary}`,
    ``,
    `- Your effort: ${g.effort.hours} ${ev(g.effort.evidence)}`,
    ...g.wait.map((w) => `- Wait (${w.path}): ${w.duration} ${ev(w.evidence)}`),
    ``,
    `## Do I need my own app?`,
    `Composio-managed OAuth: ${g.needOwnApp.managedAvailable ? "available" : "not available, so you need your own app"} ${ev(g.needOwnApp.evidence)}`,
    ...g.needOwnApp.reasonsForOwnApp.map((r) => `- ${r}`),
    ``,
    `## Blockers`,
    ...g.blockers.map((b) => `- **${b.requirement}** (when: ${b.appliesWhen}). How to proceed: ${b.howToProceed} ${ev(b.evidence)}`),
    ``,
    `## Steps (${c.agent} agent · ${c.agent_drafts} agent drafts · ${c.human} you)`,
    ...g.steps.map(
      (s, i) => `${i + 1}. **${s.title}** [${OWNER_LABEL[s.owner]}]: ${s.detail}${s.consoleUrl ? ` (${s.consoleUrl})` : ""} ${ev(s.evidence)}`,
    ),
    ``,
    `## Starter: console fields`,
    ...g.starter.config.fields.map((f) => `- ${f.field}: \`${f.value}\`${f.note ? `. ${f.note}` : ""}`),
  ];
  if (g.starter.config.manifest) {
    const m = g.starter.config.manifest;
    lines.push(``, `## Starter: manifest`, "```" + m.format, m.content, "```");
  }
  lines.push(
    ``,
    `## Starter: Composio wiring`,
    `Callback URL: \`${g.starter.composio.callbackUrl}\``,
    "```",
    g.starter.composio.snippet,
    "```",
    ``,
    `## Agent handoff prompt`,
    "```",
    g.starter.agentPrompt,
    "```",
  );
  return lines.join("\n");
}

// Leading duration of a free-text effort/wait string, e.g. "1–2h to set up the client; +4–8h…" → "1–2h".
export function shortDuration(s: string): string {
  let out = s.split(/;|\(|,| [—–-] (?=[A-Za-z])| to (?=[a-z])| for (?=[A-Za-z])/)[0].trim();
  if (/^[\d.]+$/.test(out)) out += " h";
  return out.charAt(0).toUpperCase() + out.slice(1);
}
