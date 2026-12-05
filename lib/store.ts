import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { Guide } from "./guide.ts";

// Curated guides live in guides/ and are committed. Generated guides live in .data/ (dev) or Vercel Blob (prod).

const CURATED_DIR = join(process.cwd(), "guides");
const DATA_DIR = join(process.cwd(), ".data");

export type StoredGuide = Guide & { _source: "curated" | "generated" };

export function readGuide(slug: string): StoredGuide | null {
  const curated = join(CURATED_DIR, `${slug}.json`);
  if (existsSync(curated)) return { ...Guide.parse(JSON.parse(readFileSync(curated, "utf8"))), _source: "curated" };
  const generated = join(DATA_DIR, `${slug}.json`);
  if (existsSync(generated)) return { ...Guide.parse(JSON.parse(readFileSync(generated, "utf8"))), _source: "generated" };
  return null;
}

export function listGuides(): StoredGuide[] {
  const out: StoredGuide[] = [];
  const seen = new Set<string>();
  for (const dir of [CURATED_DIR, DATA_DIR]) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".json") || seen.has(f)) continue;
      seen.add(f);
      const source = dir === CURATED_DIR ? "curated" : "generated";
      try {
        out.push({ ...Guide.parse(JSON.parse(readFileSync(join(dir, f), "utf8"))), _source: source });
      } catch {
        // ignore malformed files; the writer validates
      }
    }
  }
  return out.sort((a, b) => a.app.name.localeCompare(b.app.name));
}

export function writeGenerated(guide: Guide): void {
  // shortcut: dev-only local store; production needs Vercel Blob (fail loudly when deployed)
  if (process.env.VERCEL && !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("On Vercel, generated guides need BLOB_READ_WRITE_TOKEN. See README.");
  }
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(join(DATA_DIR, `${guide.app.slug}.json`), JSON.stringify(guide, null, 2));
}

export function managedList(): string[] {
  return JSON.parse(readFileSync(join(process.cwd(), "data", "composio-managed.json"), "utf8")).managed;
}
