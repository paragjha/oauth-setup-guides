import { notFound } from "next/navigation";
import { readGuide, listGuides } from "@/lib/store";
import { ownerCounts, toMarkdown, type Guide } from "@/lib/guide";
import { Badge } from "@/heigin/components/ui/badge";
import { Card, CardHeader } from "@/heigin/components/ui/card";
import { Button } from "@/heigin/components/ui/button";
import { PageHeader } from "@/heigin/components/crm/page-header";
import { MetricCard, MetricGroup } from "@/heigin/components/crm/metric-card";
import { StarterKit } from "./starter-kit";
import { CopyButton } from "./copy-button";

export async function generateStaticParams() {
  return (await listGuides()).map((g) => ({ slug: g.app.slug }));
}

const DIFFICULTY_TONE = { easy: "success", medium: "info", hard: "warning", gated: "danger" } as const;
const OWNER_LABEL = { agent: "Agent", agent_drafts: "Agent → you submit", human: "You" } as const;
const OWNER_TONE = { agent: "info", agent_drafts: "warning", human: "neutral" } as const;
const EV_TONE = { tested: "success", sourced: "info", uncertain: "warning" } as const;

function Ev({ e }: { e: Guide["steps"][number]["evidence"] }) {
  const inner = <Badge tone={EV_TONE[e.level]} className="text-[11px]">{e.level}</Badge>;
  return e.sourceUrl ? (
    <a href={e.sourceUrl} target="_blank" rel="noreferrer" title={e.note ?? e.sourceUrl} className="inline-block">{inner}</a>
  ) : (
    <span title={e.note}>{inner}</span>
  );
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const { slug } = await params;
  const g = await readGuide(slug);
  if (!g) notFound();
  const c = ownerCounts(g);

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <PageHeader
        title={<span className="flex items-center gap-3">{g.app.name} <Badge tone={DIFFICULTY_TONE[g.verdict.difficulty]}>{g.verdict.difficulty}</Badge></span>}
        description={<><a href={g.app.website} target="_blank" rel="noreferrer" className="underline">{g.app.website}</a> · checked {g.checkedOn} · <Badge tone={g._source === "curated" && g.verificationStatus === "hand_verified" ? "success" : "neutral"}>{g.verificationStatus.replace("_", " ")}</Badge></>}
        actions={<CopyButton label="Copy as markdown" text={toMarkdown(g)} />}
      />

      <Card>
        <p className="text-base leading-relaxed">{g.verdict.summary}</p>
      </Card>

      <MetricGroup columns={3}>
        <MetricCard label="Your effort" value={g.effort.hours} hint="active work" />
        <MetricCard label="Wait (fastest path)" value={g.wait[0]?.duration ?? "—"} hint={g.wait[0]?.path} />
        <MetricCard label="Agent · You split" value={`${c.agent + c.agent_drafts} · ${c.human}`} hint={`${c.agent} agent · ${c.agent_drafts} agent drafts · ${c.human} you`} />
      </MetricGroup>

      <section>
        <h2 className="text-lg font-semibold mb-2">Do I need my own app?</h2>
        <Card>
          <p className="mb-2">
            Composio-managed OAuth: {g.needOwnApp.managedAvailable ? <Badge tone="success">available</Badge> : <Badge tone="warning">not available — you need your own</Badge>} <Ev e={g.needOwnApp.evidence} />
          </p>
          {g.needOwnApp.reasonsForOwnApp.length > 0 && (
            <>
              <p className="text-sm opacity-80 mt-3 mb-1">You'll still need your own app when:</p>
              <ul className="list-disc pl-5 space-y-1 text-sm">{g.needOwnApp.reasonsForOwnApp.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </>
          )}
        </Card>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Approval paths and wait</h2>
        <div className="space-y-2">
          {g.wait.map((w, i) => (
            <Card key={i}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm opacity-70">{w.path}</div>
                  <div className="font-medium">{w.duration}</div>
                </div>
                <Ev e={w.evidence} />
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Blockers</h2>
        <div className="space-y-2">
          {g.blockers.map((b, i) => (
            <Card key={i}>
              <div className="flex items-start justify-between gap-4 mb-2">
                <div className="font-medium">{b.requirement}</div>
                <Ev e={b.evidence} />
              </div>
              <div className="text-sm opacity-80"><span className="opacity-60">When:</span> {b.appliesWhen}</div>
              <div className="text-sm mt-1"><span className="opacity-60">How to proceed:</span> {b.howToProceed}</div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Steps ({c.agent} agent · {c.agent_drafts} agent drafts · {c.human} you)</h2>
        <ol className="space-y-2">
          {g.steps.map((s, i) => (
            <li key={i}>
              <Card>
                <div className="flex items-start justify-between gap-4 mb-1">
                  <div className="font-medium">{i + 1}. {s.title}</div>
                  <div className="flex gap-2 items-center">
                    <Badge tone={OWNER_TONE[s.owner]}>{OWNER_LABEL[s.owner]}</Badge>
                    <Ev e={s.evidence} />
                  </div>
                </div>
                <p className="text-sm opacity-90">{s.detail}</p>
                {s.consoleUrl && <a href={s.consoleUrl} target="_blank" rel="noreferrer" className="text-xs underline opacity-70 mt-1 inline-block">Open console ↗</a>}
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-2">Starter kit</h2>
        <StarterKit starter={g.starter} />
      </section>

      {g.verificationLog && g.verificationLog.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-lg font-semibold">Verification log ({g.verificationLog.length})</summary>
          <div className="mt-3 space-y-3">
            {g.verificationLog.map((v, i) => (
              <Card key={i}>
                <div className="text-xs opacity-60 mb-1">Claim</div><div className="mb-2">{v.claim}</div>
                <div className="text-xs opacity-60 mb-1">Agent said</div><div className="mb-2 opacity-80">{v.agentSaid}</div>
                <div className="text-xs opacity-60 mb-1">We found</div><div className="mb-2">{v.found}</div>
                <div className="text-xs opacity-60 mb-1">Fix</div><div>{v.fix}</div>
              </Card>
            ))}
          </div>
        </details>
      )}

      <div className="pt-6 text-sm opacity-60">
        <a href="/" className="underline">← Back to library</a>
      </div>
    </div>
  );
}
