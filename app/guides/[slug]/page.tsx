import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BarChart3, BookOpen, Bot, Check, ChevronDown, Circle, Clock, Code2, ExternalLink, Hourglass, Layers, User, Zap } from "lucide-react";
import { readGuide, listGuides } from "@/lib/store";
import { ownerCounts, shortDuration, toMarkdown, type Guide } from "@/lib/guide";
import { Badge } from "@/heigin/components/ui/badge";
import { Card } from "@/heigin/components/ui/card";
import { AppLogo } from "../../app-logo";
import { StarterKit } from "./starter-kit";
import { CopyButton } from "./copy-button";

export async function generateStaticParams() {
  return (await listGuides()).map((g) => ({ slug: g.app.slug }));
}

type Evidence = Guide["steps"][number]["evidence"];

const DIFFICULTY_TONE = { easy: "success", medium: "info", hard: "warning", gated: "danger" } as const;
const OWNER_LABEL = { agent: "Agent", agent_drafts: "Agent drafts → you submit", human: "You" } as const;
const OWNER_TONE = { agent: "info", agent_drafts: "warning", human: "neutral" } as const;
const EV_TONE = { tested: "success", sourced: "info", uncertain: "warning" } as const;

const SECTIONS = [
  ["overview", "Overview"],
  ["own-app", "Do I need my own app?"],
  ["approval", "Approval paths & wait"],
  ["steps", "Steps"],
  ["blockers", "Common blockers"],
  ["agent-vs-you", "Agent vs You"],
  ["starter-kit", "Starter kit"],
  ["sources", "Sources"],
] as const;

const muted = "text-[var(--hg-color-muted)]";

function Ev({ e }: { e: Evidence }) {
  const inner = <Badge tone={EV_TONE[e.level]} size="sm">{e.level}</Badge>;
  return e.sourceUrl ? (
    <a href={e.sourceUrl} target="_blank" rel="noreferrer" title={e.note ?? e.sourceUrl} className="inline-flex shrink-0">{inner}</a>
  ) : (
    <span title={e.note} className="inline-flex shrink-0">{inner}</span>
  );
}

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return <h2 id={id} className="text-lg font-semibold mb-3 scroll-mt-6">{children}</h2>;
}

function host(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

function sourcesOf(g: Guide) {
  const all: Evidence[] = [g.needOwnApp.evidence, g.effort.evidence, ...g.wait.map((w) => w.evidence), ...g.blockers.map((b) => b.evidence), ...g.steps.map((s) => s.evidence)];
  return [...new Set(all.map((e) => e.sourceUrl).filter((u): u is string => !!u))];
}

function formatDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" });
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const { slug } = await params;
  const g = await readGuide(slug);
  if (!g) notFound();
  const c = ownerCounts(g);
  const managed = g.needOwnApp.managedAvailable;
  const fastest = g.wait[0];
  const agentSteps = g.steps.filter((s) => s.owner !== "human");
  const humanSteps = g.steps.filter((s) => s.owner === "human");
  const sources = sourcesOf(g);
  const checked = formatDate(g.checkedOn);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 lg:grid lg:grid-cols-[180px_1fr] lg:gap-10">
      <aside className="hidden lg:block pt-40">
        <nav className="sticky top-6 text-sm" aria-label="On this page">
          <ul className="space-y-1 border-l border-[var(--hg-color-border)]">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className={`block pl-3 py-1 -ml-px border-l border-transparent hover:border-[var(--hg-color-ink)] hover:text-[var(--hg-color-ink)] ${muted}`}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="min-w-0 space-y-8">
        <Link href="/" className={`inline-flex items-center gap-1.5 text-sm ${muted} hover:text-[var(--hg-color-ink)]`}>
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to library
        </Link>

        <header className="flex flex-col sm:flex-row sm:items-start gap-4">
          <AppLogo slug={g.app.slug} name={g.app.name} website={g.app.website} size={56} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-3xl font-semibold tracking-tight">{g.app.name}</h1>
              <Badge tone={DIFFICULTY_TONE[g.verdict.difficulty]}>{g.verdict.difficulty}</Badge>
            </div>
            <div className={`text-sm mt-1 flex items-center gap-2 flex-wrap ${muted}`}>
              <a href={g.app.website} target="_blank" rel="noreferrer" className="underline">{host(g.app.website)}</a>
              <span aria-hidden="true">·</span>
              <span>Checked {checked}</span>
              <span aria-hidden="true">·</span>
              <Badge tone={g.verificationStatus === "hand_verified" ? "success" : "neutral"} size="sm">{g.verificationStatus.replace("_", " ")}</Badge>
            </div>
          </div>
          <CopyButton label="Copy as markdown" text={toMarkdown(g)} />
        </header>

        <Card padding="none">
          <dl className="grid grid-cols-2 md:grid-cols-4 md:divide-x divide-[var(--hg-color-border)]">
            {[
              { icon: Clock, value: shortDuration(g.effort.hours), label: "Your effort", title: g.effort.hours },
              { icon: Hourglass, value: fastest ? shortDuration(fastest.duration) : "—", label: "Approval wait (fastest path)", title: fastest?.duration },
              { icon: BarChart3, value: g.verdict.difficulty.charAt(0).toUpperCase() + g.verdict.difficulty.slice(1), label: "Overall difficulty" },
              { icon: Layers, value: managed ? "Available" : "Not available", label: "Composio managed OAuth" },
            ].map((m) => (
              <div key={m.label} className="flex items-start gap-3 p-4 min-w-0" title={m.title}>
                <m.icon className={`size-5 mt-0.5 shrink-0 ${muted}`} aria-hidden="true" />
                <div className="min-w-0">
                  <dd className="font-semibold line-clamp-2">{m.value}</dd>
                  <dt className={`text-xs ${muted}`}>{m.label}</dt>
                </div>
              </div>
            ))}
          </dl>
        </Card>

        <section>
          <H2 id="overview">Overview</H2>
          <div className="rounded-xl border border-[var(--hg-color-border)] p-4 text-[15px] leading-relaxed" style={{ background: "var(--tint-surface)" }}>{g.verdict.summary}</div>
        </section>

        <section>
          <H2 id="own-app">Do I need my own app?</H2>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border p-4" style={managed ? { borderColor: "var(--tint-emerald-border)", background: "var(--tint-emerald-bg)" } : { borderColor: "var(--hg-color-border)", background: "var(--tint-surface)", color: "var(--hg-color-muted)" }}>
              <div className="flex items-center gap-2 flex-wrap">
                <Zap className="size-5" style={managed ? { color: "var(--tint-emerald-text)" } : undefined} aria-hidden="true" />
                <span className="font-semibold text-[var(--hg-color-ink)]">Use Composio managed OAuth</span>
                {managed ? <Badge tone="success" size="sm">Recommended</Badge> : <Badge tone="neutral" size="sm">Not available</Badge>}
                <Ev e={g.needOwnApp.evidence} />
              </div>
              <p className="text-sm mt-2">
                {managed
                  ? "Fastest path: no provider console, no review on your side. Connect users through Composio's own app today."
                  : `Composio has no managed app for ${g.app.name}, so you register your own.`}
              </p>
            </div>
            <div className="rounded-xl border p-4" style={managed ? { borderColor: "var(--hg-color-border)", background: "var(--hg-color-surface)" } : { borderColor: "var(--tint-indigo-border)", background: "var(--tint-indigo-bg)" }}>
              <div className="flex items-center gap-2 flex-wrap">
                <Code2 className="size-5" style={{ color: managed ? "var(--hg-color-muted)" : "var(--tint-indigo-text)" }} aria-hidden="true" />
                <span className="font-semibold">Bring your own {g.app.name} app</span>
                {!managed && <Badge tone="info" size="sm">Required</Badge>}
              </div>
              {g.needOwnApp.reasonsForOwnApp.length > 0 ? (
                <>
                  <p className={`text-sm mt-2 ${muted}`}>{managed ? "Only worth it when you need:" : "You'd want your own app anyway for:"}</p>
                  <ul className="mt-1 space-y-1 text-sm">
                    {g.needOwnApp.reasonsForOwnApp.map((r, i) => (
                      <li key={i} className="flex gap-2"><Check className="size-4 mt-0.5 shrink-0" style={{ color: "var(--tint-indigo-text)" }} aria-hidden="true" />{r}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className={`text-sm mt-2 ${muted}`}>Follow the steps below.</p>
              )}
            </div>
          </div>
        </section>

        <section>
          <H2 id="approval">Approval paths &amp; wait</H2>
          <Card padding="none">
            <ul className="divide-y divide-[var(--hg-color-border)]">
              {g.wait.map((w, i) => (
                <li key={i} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-4">
                  <div className="flex-1 min-w-0 text-sm font-medium">{w.path}</div>
                  <div className="flex items-center gap-2 sm:max-w-[55%]">
                    <span className="text-xs rounded-md px-2 py-1" style={i === 0 ? { background: "var(--tint-emerald-pill-bg)", color: "var(--tint-emerald-pill-text)" } : { background: "var(--tint-amber-pill-bg)", color: "var(--tint-amber-pill-text)" }}>{w.duration}</span>
                    <Ev e={w.evidence} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section>
          <H2 id="steps">Steps ({c.agent} agent · {c.agent_drafts} agent drafts · {c.human} you)</H2>
          <ol className="space-y-0">
            {g.steps.map((s, i) => (
              <li key={i} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className="flex size-7 items-center justify-center rounded-full text-sm font-semibold shrink-0" style={i === 0 ? { background: "var(--hg-color-success)", color: "var(--hg-color-on-accent)" } : { background: "var(--tint-step-bg)" }}>{i + 1}</span>
                  {i < g.steps.length - 1 && <span className="w-px flex-1" style={{ background: "var(--tint-step-line)" }} aria-hidden="true" />}
                </div>
                <div className="flex-1 min-w-0 pb-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="font-medium">{s.title}</div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge tone={OWNER_TONE[s.owner]} size="sm">{OWNER_LABEL[s.owner]}</Badge>
                      <Ev e={s.evidence} />
                    </div>
                  </div>
                  <p className={`text-sm mt-1 break-words ${muted}`}>{s.detail}</p>
                  {s.consoleUrl && (
                    <a href={s.consoleUrl} target="_blank" rel="noreferrer" className="text-xs underline mt-1 inline-flex items-center gap-1 break-all">
                      Open console <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <H2 id="blockers">Common blockers</H2>
          {g.blockers.length === 0 ? (
            <p className={`text-sm ${muted}`}>None known.</p>
          ) : (
            <Card padding="none">
              <div className="divide-y divide-[var(--hg-color-border)]">
                {g.blockers.map((b, i) => (
                  <details key={i} className="group">
                    <summary className="flex items-center gap-3 p-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <span className="flex-1 text-sm font-medium">{b.requirement}</span>
                      <Ev e={b.evidence} />
                      <ChevronDown className={`size-4 shrink-0 transition-transform group-open:rotate-180 ${muted}`} aria-hidden="true" />
                    </summary>
                    <div className="px-4 pb-4 text-sm space-y-2">
                      <p><span className={muted}>When: </span>{b.appliesWhen}</p>
                      <p><span className="font-medium">How to proceed: </span>{b.howToProceed}</p>
                    </div>
                  </details>
                ))}
              </div>
            </Card>
          )}
        </section>

        <section>
          <H2 id="agent-vs-you">Agent vs You</H2>
          <div className="rounded-xl border p-5 grid gap-6 md:grid-cols-2" style={{ background: "var(--tint-indigo-bg)", borderColor: "var(--tint-indigo-border)" }}>
            <div>
              <div className="flex items-center gap-2 font-semibold mb-2"><Bot className="size-5" style={{ color: "var(--tint-indigo-text)" }} aria-hidden="true" /> What the agent can do</div>
              {agentSteps.length ? (
                <ul className="space-y-1.5 text-sm">
                  {agentSteps.map((s, i) => (
                    <li key={i} className="flex gap-2">
                      <Check className="size-4 mt-0.5 shrink-0" style={{ color: "var(--tint-emerald-text)" }} aria-hidden="true" />
                      <span>{s.title}{s.owner === "agent_drafts" && <span className={muted}> (drafts, you submit)</span>}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className={`text-sm ${muted}`}>Nothing here can be delegated.</p>}
            </div>
            <div>
              <div className="flex items-center gap-2 font-semibold mb-2"><User className="size-5" aria-hidden="true" /> Where you take over</div>
              {humanSteps.length ? (
                <ul className="space-y-1.5 text-sm">
                  {humanSteps.map((s, i) => (
                    <li key={i} className="flex gap-2"><Circle className={`size-4 mt-0.5 shrink-0 ${muted}`} aria-hidden="true" />{s.title}</li>
                  ))}
                </ul>
              ) : <p className={`text-sm ${muted}`}>No human-only steps.</p>}
            </div>
          </div>
        </section>

        <section>
          <H2 id="starter-kit">Starter kit</H2>
          <StarterKit starter={g.starter} />
        </section>

        <section>
          <H2 id="sources">Sources</H2>
          {sources.length ? (
            <div className="flex flex-wrap gap-2">
              {sources.map((u) => (
                <a key={u} href={u} target="_blank" rel="noreferrer" title={u} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hg-color-border)] px-3 py-1.5 text-sm" style={{ background: "var(--hg-color-surface)" }}>
                  <BookOpen className={`size-3.5 ${muted}`} aria-hidden="true" />
                  <span className="max-w-[240px] truncate">{host(u)}{new URL(u).pathname !== "/" ? new URL(u).pathname : ""}</span>
                  <ExternalLink className={`size-3 ${muted}`} aria-hidden="true" />
                </a>
              ))}
            </div>
          ) : (
            <p className={`text-sm ${muted}`}>No source links on this guide; treat every claim as uncertain.</p>
          )}
          <p className={`text-xs mt-3 ${muted}`}>
            {sources.length} source{sources.length === 1 ? "" : "s"} cited · checked {checked}
            {g.verificationStatus === "agent_generated" && " · not tested end to end"}
          </p>
        </section>

        {g.verificationLog && g.verificationLog.length > 0 && (
          <details className="group">
            <summary className="cursor-pointer text-lg font-semibold">Verification log ({g.verificationLog.length})</summary>
            <div className="mt-3 space-y-3">
              {g.verificationLog.map((v, i) => (
                <Card key={i}>
                  <div className={`text-xs mb-1 ${muted}`}>Claim</div><div className="mb-2">{v.claim}</div>
                  <div className={`text-xs mb-1 ${muted}`}>Agent said</div><div className="mb-2">{v.agentSaid}</div>
                  <div className={`text-xs mb-1 ${muted}`}>We found</div><div className="mb-2">{v.found}</div>
                  <div className={`text-xs mb-1 ${muted}`}>Fix</div><div>{v.fix}</div>
                </Card>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
