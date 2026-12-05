"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Layers, Link2, Search, Sparkles, X } from "lucide-react";
import { Button } from "@/heigin/components/ui/button";
import { Card } from "@/heigin/components/ui/card";

const PHASES = [
  { key: "resolve", title: "Understanding the app", hint: "Normalising the name, checking the cache" },
  { key: "research", title: "Researching requirements", hint: "Developer portal, scopes, review rules" },
  { key: "format", title: "Structuring the guide", hint: "Effort, approval paths, blockers, who does what" },
  { key: "save", title: "Finalizing", hint: "Validating against the schema and saving" },
] as const;

const FEATURES = [
  { icon: Search, title: "Researches the app", hint: "Developer portal, scopes and review rules" },
  { icon: Layers, title: "Plans your setup", hint: "Steps, effort, approval wait and blockers" },
  { icon: Sparkles, title: "Writes a shareable guide", hint: "With sources and what's still uncertain" },
];

export function GenerateBox() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [force, setForce] = useState(false);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(t);
  }, [running]);

  async function run() {
    setError(null);
    setPhase(0);
    setElapsed(0);
    setStatus("Contacting agent…");
    setRunning(true);
    let gotError: string | null = null;
    let finalSlug: string | null = null;
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, force }),
      });
      if (!res.ok || !res.body) throw new Error((await res.text()) || `Request failed (${res.status})`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      const handle = (line: string) => {
        if (!line) return;
        try {
          const evt = JSON.parse(line);
          if (evt.phase) setPhase(Math.max(0, PHASES.findIndex((p) => p.key === evt.phase)));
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
      if (finalSlug) {
        setPhase(PHASES.length);
        router.push(`/guides/${finalSlug}`);
        return;
      }
      if (!gotError) setError("Agent did not return a guide.");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setRunning(false);
  }

  const showProgress = running || error;

  return (
    <Card>
      <div className="flex flex-col sm:flex-row gap-2">
        <label className="flex-1 flex items-center gap-2 rounded-lg border border-[var(--hg-color-border)] bg-[var(--tint-input-bg)] px-3 focus-within:ring-2 focus-within:ring-indigo-200">
          <Link2 className="size-4 text-[var(--hg-color-muted)] shrink-0" aria-hidden="true" />
          <span className="sr-only">App name or website</span>
          <input
            className="flex-1 py-2.5 text-sm bg-transparent outline-none"
            placeholder="App name or website (e.g. Notion, https://linear.app)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && input.trim() && !running) run(); }}
          />
        </label>
        <Button onClick={run} disabled={!input.trim() || running}>
          {running ? "Generating…" : <span className="flex items-center gap-2">Generate guide <Sparkles className="size-4" aria-hidden="true" /></span>}
        </Button>
      </div>
      <label className="flex items-center gap-2 text-xs text-[var(--hg-color-muted)] mt-2 select-none w-fit">
        <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
        Regenerate even if cached
      </label>

      <div className="mt-4 pt-4 border-t border-[var(--hg-color-border)]">
        {showProgress ? (
          <div className="grid gap-6 md:grid-cols-2">
            <ol className="space-y-0">
              {PHASES.map((p, i) => {
                const failed = !!error && i === phase;
                const done = i < phase && !failed;
                const active = running && i === phase;
                return (
                  <li key={p.key} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="flex size-6 items-center justify-center rounded-full shrink-0">
                        {failed ? (
                          <span className="flex size-6 items-center justify-center rounded-full" style={{ background: "var(--tint-red-bg)", color: "var(--tint-red-text)" }}><X className="size-3.5" aria-hidden="true" /></span>
                        ) : done ? (
                          <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500 text-[var(--hg-color-on-accent)]"><Check className="size-3.5" aria-hidden="true" /></span>
                        ) : active ? (
                          <span className="thinking-orb" style={{ width: 20, height: 20 }} aria-hidden="true" />
                        ) : (
                          <span className="size-2.5 rounded-full" style={{ background: "var(--tint-step-dot)" }} aria-hidden="true" />
                        )}
                      </span>
                      {i < PHASES.length - 1 && <span className="w-px flex-1 min-h-5" style={{ background: done ? "var(--hg-color-success)" : "var(--tint-step-line)" }} aria-hidden="true" />}
                    </div>
                    <div className="pb-4">
                      <div className={`text-sm font-medium ${!done && !active && !failed ? "text-[var(--hg-color-muted)]" : ""}`}>{p.title}</div>
                      <div className="text-xs text-[var(--hg-color-muted)]">{p.hint}</div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="rounded-xl border border-[var(--hg-color-border)] p-4 self-start" style={{ background: "var(--tint-surface)" }}>
              <div className="flex items-center gap-3">
                {running ? <span className="thinking-orb" aria-hidden="true" /> : (
                  <span className="flex size-10 items-center justify-center rounded-full" style={{ background: "var(--tint-red-bg)", color: "var(--tint-red-text)" }}><X className="size-5" aria-hidden="true" /></span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{running ? "Agent is writing your guide…" : "Generation stopped"}</span>
                    {running && <span className="text-xs text-[var(--hg-color-muted)] tabular-nums">{elapsed}s</span>}
                  </div>
                  <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--tint-progress-bg)" }}>
                    <div className="h-full rounded-full bg-indigo-500 transition-all duration-500" style={{ width: `${Math.min(100, ((phase + (running ? 0.5 : 0)) / PHASES.length) * 100)}%` }} />
                  </div>
                </div>
              </div>
              <p role="status" aria-live="polite" className="text-xs mt-3 break-words" style={{ color: error ? "var(--tint-red-text)" : "var(--hg-color-muted)" }}>
                {error ?? status}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-3">
                <span className="flex size-9 items-center justify-center rounded-full shrink-0" style={{ background: "var(--tint-feature-bg)" }}>
                  <f.icon className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-sm font-medium">{f.title}</div>
                  <div className="text-xs text-[var(--hg-color-muted)]">{f.hint}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
