import { connection } from "next/server";
import { listGuides, managedList } from "@/lib/store";
import { PageHeader } from "@/heigin/components/crm/page-header";
import { MetricCard, MetricGroup } from "@/heigin/components/crm/metric-card";
import { GenerateBox } from "./generate-box";
import { LibraryGrid } from "./library-grid";

export const instant = false;

export default async function Home() {
  await connection();
  const guides = await listGuides();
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
        <LibraryGrid guides={guides} managed={managed} />
      </section>
    </div>
  );
}
