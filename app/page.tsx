import Link from "next/link";
import { listGuides, managedList } from "@/lib/store";
import { PageHeader } from "@/heigin/components/crm/page-header";
import { MetricCard, MetricGroup } from "@/heigin/components/crm/metric-card";
import { Card } from "@/heigin/components/ui/card";
import { Badge } from "@/heigin/components/ui/badge";
import { GenerateBox } from "./generate-box";

const DIFFICULTY_TONE = { easy: "success", medium: "info", hard: "warning", gated: "danger" } as const;

export default function Home() {
  const guides = listGuides();
  const managed = managedList();
  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <PageHeader
        title="OAuth setup guides for AI agents"
        description="Decide first, then set up. Every guide answers: do you need your own OAuth app, how long it takes (work vs waiting), what will block you, what an agent can do for you, and how sure we are about each answer."
      />

      <MetricGroup columns={3}>
        <MetricCard label="Composio toolkits (OAuth)" value="687" hint="139 managed · 548 bring your own" />
        <MetricCard label="Curated guides" value={String(guides.filter(g => g._source === "curated").length)} hint="hand-researched for this submission" />
        <MetricCard label="Generated so far" value={String(guides.filter(g => g._source === "generated").length)} hint="live agent output, cached by slug" />
      </MetricGroup>

      <section>
        <h2 className="text-lg font-semibold mb-3">Generate a guide for any app</h2>
        <GenerateBox />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Library</h2>
        {guides.length === 0 ? (
          <Card><div className="opacity-70 text-sm">No guides yet. Generate one above.</div></Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {guides.map((g) => (
              <Link key={g.app.slug} href={`/guides/${g.app.slug}`} className="block">
                <Card>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="font-semibold">{g.app.name}</div>
                    <div className="flex gap-2">
                      <Badge tone={DIFFICULTY_TONE[g.verdict.difficulty]}>{g.verdict.difficulty}</Badge>
                      {managed.includes(g.app.slug) && <Badge tone="neutral">managed available</Badge>}
                    </div>
                  </div>
                  <p className="text-sm opacity-80">{g.verdict.summary}</p>
                  <div className="text-xs opacity-60 mt-3">
                    Effort {g.effort.hours} · {g.verificationStatus.replace("_", " ")}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
