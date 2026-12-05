import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { Guide, slugify, toMarkdown, ownerCounts } from "../lib/guide.ts";

test("slugify normalizes names and URLs", () => {
  assert.equal(slugify("https://linear.app"), "linear");
  assert.equal(slugify("notion.so"), "notion");
  assert.equal(slugify("https://www.hubspot.com/products"), "hubspot");
  assert.equal(slugify("Google Gmail"), "google-gmail");
  assert.equal(slugify("  Monday.com "), "monday");
  assert.equal(slugify("Zoho CRM!"), "zoho-crm");
});

const sourced = { level: "sourced" as const, sourceUrl: "https://example.com/docs" };
const fixture: Guide = {
  app: { name: "Example", slug: "example", website: "https://example.com" },
  checkedOn: "2026-12-05",
  verificationStatus: "agent_generated",
  verdict: { difficulty: "easy", summary: "Self-serve." },
  needOwnApp: { managedAvailable: false, reasonsForOwnApp: ["No managed app"], evidence: sourced },
  effort: { hours: "0.5–1h", evidence: sourced },
  wait: [{ path: "default", duration: "none", evidence: sourced }],
  blockers: [{ requirement: "Privacy policy URL", appliesWhen: "always", howToProceed: "Host a simple page", evidence: sourced }],
  steps: [
    { title: "Sign in", detail: "Open the console", owner: "human", evidence: sourced },
    { title: "Fill fields", detail: "Paste values", owner: "agent", evidence: { level: "uncertain" } },
  ],
  starter: {
    config: { fields: [{ field: "Redirect URI", value: "https://backend.composio.dev/api/v3/toolkits/auth/callback" }] },
    composio: { callbackUrl: "https://backend.composio.dev/api/v3/toolkits/auth/callback", snippet: "// snippet" },
    agentPrompt: "Do the agent steps; stop at human steps.",
  },
};

test("fixture validates and renders markdown", () => {
  Guide.parse(fixture);
  const md = toMarkdown(fixture);
  assert.match(md, /# Example OAuth app setup/);
  assert.match(md, /How to proceed: Host a simple page/);
  assert.deepEqual(ownerCounts(fixture), { agent: 1, agent_drafts: 0, human: 1 });
});

test("every curated guide validates and its slug matches the filename", () => {
  for (const file of readdirSync("guides").filter((f) => f.endsWith(".json"))) {
    const g = Guide.parse(JSON.parse(readFileSync(`guides/${file}`, "utf8")));
    assert.equal(`${g.app.slug}.json`, file);
    assert.equal(slugify(g.app.slug), g.app.slug);
  }
});

test("shortDuration keeps the leading duration", async () => {
  const { shortDuration } = await import("../lib/guide.ts");
  assert.equal(shortDuration("1–2h to set up the client; +4–8h to prepare"), "1–2h");
  assert.equal(shortDuration("30 min — 1h for a single workspace via manifest; +2–4h"), "30 min — 1h");
  assert.equal(shortDuration("none — credentials issued immediately"), "None");
  assert.equal(shortDuration("Instant to 3 business days"), "Instant to 3 business days");
  assert.equal(shortDuration("0.5"), "0.5 h");
});
