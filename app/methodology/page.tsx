import { PageHeader } from "@/heigin/components/crm/page-header";
import { Card } from "@/heigin/components/ui/card";
import { Badge } from "@/heigin/components/ui/badge";

export default function Methodology() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <PageHeader
        title="Methodology"
        description="How the guides are written, what the badges mean, and what we didn't check."
      />

      <Card>
        <h2 className="text-base font-semibold mb-2">What question each guide answers</h2>
        <ol className="list-decimal pl-5 space-y-1 text-sm">
          <li><b>Do I need my own OAuth app at all?</b> Composio provides managed OAuth for 139 toolkits. We flag whether the app is managed, and the three reasons to still bring your own (branding, custom scopes, dedicated rate limits).</li>
          <li><b>How long will it take?</b> Two numbers: your active hours, and the provider's approval wait — separately, per path (testing vs sensitive vs restricted, etc.).</li>
          <li><b>What will block me, and how do I proceed?</b> Every blocker names a workaround or interim path (e.g. Google testing mode while CASA is pending).</li>
          <li><b>Who does what?</b> Each step is tagged <Badge tone="info">Agent</Badge>, <Badge tone="warning">Agent → you submit</Badge>, or <Badge tone="neutral">You</Badge>.</li>
          <li><b>How sure are we?</b> Each claim is <Badge tone="success">tested</Badge>, <Badge tone="info">sourced</Badge>, or <Badge tone="warning">uncertain</Badge>, with a source link.</li>
        </ol>
      </Card>

      <Card>
        <h2 className="text-base font-semibold mb-2">Badges</h2>
        <ul className="text-sm space-y-2">
          <li><Badge tone="success">hand verified</Badge> — someone did the real setup end-to-end and watched the Composio connection go Active. Any claims they confirmed are marked <Badge tone="success">tested</Badge>.</li>
          <li><Badge tone="neutral">agent generated</Badge> — written by the research agent from provider docs and Composio's own per-app pages, without a real setup attempt. Expect some step labels to have drifted since those pages were written.</li>
          <li><Badge tone="warning">uncertain</Badge> on a claim — we could not find a primary source, or the provider publishes no SLA. Treat as a starting point.</li>
        </ul>
      </Card>

      <Card>
        <h2 className="text-base font-semibold mb-2">Why "decision first"</h2>
        <p className="text-sm opacity-90">Existing docs (Composio's own guides, provider developer portals) already cover the steps. What developers can't find is a decision they can defend to a teammate: can we ship this week, or will we be in review for a month? Every guide here opens with that verdict, then the detail is below for when it matters.</p>
      </Card>

      <Card>
        <h2 className="text-base font-semibold mb-2">What's live-generated vs curated</h2>
        <p className="text-sm opacity-90">The library grid shows curated guides for a few apps that span the difficulty spectrum (GitHub → Slack → Gmail → LinkedIn). Any other app can be generated on demand; results are cached by slug, so the second request serves the saved copy. Generated guides use the same schema and badges, so an agent-produced guide looks like a hand-verified one, with its confidence labels showing honestly.</p>
      </Card>

      <Card>
        <h2 className="text-base font-semibold mb-2">Limitations we know about</h2>
        <ul className="text-sm list-disc pl-5 space-y-1">
          <li>No guide has been through a real end-to-end OAuth-app setup attempt by us yet; all four curated guides are agent_generated.</li>
          <li>Approval timelines (Google verification, Slack App Directory, LinkedIn Partner Program) have no published SLAs; our ranges come from provider docs and agency reports, not a measured sample.</li>
          <li>The Composio managed list is a snapshot (fetched 2026-12-05). Use the API (<code>composio_managed_auth_schemes</code>) at runtime for up-to-date truth.</li>
          <li>Live generation runs on Gemini model memory without Google Search grounding (grounding needs billing on AI Studio). A generated guide's URLs reflect what the model remembers, not a live fetch — treat them as leads to verify.</li>
        </ul>
      </Card>
    </div>
  );
}
