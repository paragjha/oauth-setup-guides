import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { list, put } from "@vercel/blob";
import { Guide } from "./guide.ts";

// Curated guides live in guides/ (bundled with the deploy and read from disk).
// Generated guides live in .data/ locally, and in Vercel Blob when BLOB_READ_WRITE_TOKEN is set.

const CURATED_DIR = join(process.cwd(), "guides");
const DATA_DIR = join(process.cwd(), ".data");
const BLOB_PREFIX = "guides/";

export type StoredGuide = Guide & { _source: "curated" | "generated" };

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

function parseStored(raw: string, source: "curated" | "generated"): StoredGuide {
  return { ...Guide.parse(JSON.parse(raw)), _source: source };
}

async function fetchBlobJson(url: string): Promise<string> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Blob fetch ${res.status}`);
  return res.text();
}

export async function readGuide(slug: string): Promise<StoredGuide | null> {
  const curated = join(CURATED_DIR, `${slug}.json`);
  if (existsSync(curated)) return parseStored(readFileSync(curated, "utf8"), "curated");

  if (useBlob()) {
    const { blobs } = await list({ prefix: `${BLOB_PREFIX}${slug}.json`, limit: 1 });
    const hit = blobs.find((b) => b.pathname === `${BLOB_PREFIX}${slug}.json`);
    if (hit) return parseStored(await fetchBlobJson(hit.url), "generated");
    return null;
  }

  const local = join(DATA_DIR, `${slug}.json`);
  if (existsSync(local)) return parseStored(readFileSync(local, "utf8"), "generated");
  return null;
}

export async function listGuides(): Promise<StoredGuide[]> {
  const out: StoredGuide[] = [];
  const seen = new Set<string>();

  if (existsSync(CURATED_DIR)) {
    for (const f of readdirSync(CURATED_DIR)) {
      if (!f.endsWith(".json") || seen.has(f)) continue;
      seen.add(f);
      try { out.push(parseStored(readFileSync(join(CURATED_DIR, f), "utf8"), "curated")); } catch {}
    }
  }

  if (useBlob()) {
    const { blobs } = await list({ prefix: BLOB_PREFIX });
    for (const b of blobs) {
      const base = b.pathname.slice(BLOB_PREFIX.length);
      if (!base.endsWith(".json") || seen.has(base)) continue;
      seen.add(base);
      try { out.push(parseStored(await fetchBlobJson(b.url), "generated")); } catch {}
    }
  } else if (existsSync(DATA_DIR)) {
    for (const f of readdirSync(DATA_DIR)) {
      if (!f.endsWith(".json") || seen.has(f)) continue;
      seen.add(f);
      try { out.push(parseStored(readFileSync(join(DATA_DIR, f), "utf8"), "generated")); } catch {}
    }
  }

  return out.sort((a, b) => a.app.name.localeCompare(b.app.name));
}

export async function writeGenerated(guide: Guide): Promise<void> {
  const path = `${guide.app.slug}.json`;
  const body = JSON.stringify(guide, null, 2);
  if (useBlob()) {
    await put(`${BLOB_PREFIX}${path}`, body, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }
  if (process.env.VERCEL) {
    throw new Error("On Vercel, generated guides need BLOB_READ_WRITE_TOKEN. See README.");
  }
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(join(DATA_DIR, path), body);
}

export function managedList(): string[] {
  return JSON.parse(readFileSync(join(process.cwd(), "data", "composio-managed.json"), "utf8")).managed;
}
