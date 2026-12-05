"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/heigin/components/ui/button";
import { Card } from "@/heigin/components/ui/card";

export function GenerateBox() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [force, setForce] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setError(null);
    setStatus("Contacting agent…");
    let gotError: string | null = null;
    let finalSlug: string | null = null;
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, force }),
      });
      if (!res.body) throw new Error("No stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      const handle = (line: string) => {
        if (!line) return;
        try {
          const evt = JSON.parse(line);
          if (evt.status) setStatus(evt.status);
          if (evt.error) { gotError = evt.error; setError(evt.error); }
          if (evt.slug) finalSlug = evt.slug;
        } catch {
          /* ignore malformed lines */
        }
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) handle(line);
      }
      buf += decoder.decode();
      for (const line of buf.split("\n")) handle(line);
      if (finalSlug) router.push(`/guides/${finalSlug}`);
      else if (!gotError) setError("Agent did not return a guide.");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setStatus(null);
    }
  }

  return (
    <Card>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          className="flex-1 bg-black/20 border border-white/10 rounded px-3 py-2 text-sm"
          placeholder="App name or website (e.g. Linear, https://notion.so)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && input.trim() && !status) run(); }}
        />
        <Button onClick={run} disabled={!input.trim() || !!status}>
          {status ? "Working…" : "Generate"}
        </Button>
      </div>
      <label className="flex items-center gap-2 text-xs opacity-70 mt-2 select-none">
        <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
        Regenerate even if cached
      </label>
      {status && <div className="text-xs opacity-70 mt-2">{status}</div>}
      {error && <div className="text-xs text-red-400 mt-2">{error}</div>}
    </Card>
  );
}
