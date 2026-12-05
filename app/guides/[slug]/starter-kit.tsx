"use client";

import { useState } from "react";
import type { Guide } from "@/lib/guide";
import { Tabs, TabsList, Tab, TabsPanel } from "@/heigin/components/ui/tabs";
import { Card } from "@/heigin/components/ui/card";
import { CopyButton } from "./copy-button";

export function StarterKit({ starter }: { starter: Guide["starter"] }) {
  const [value, setValue] = useState("config");
  return (
    <Tabs value={value} onValueChange={setValue}>
      <TabsList>
        <Tab value="config">Config &amp; Manifest</Tab>
        <Tab value="composio">Composio wiring</Tab>
        <Tab value="agent">Agent handoff prompt</Tab>
      </TabsList>

      <TabsPanel value="config">
        <Card className="mt-3">
          <table className="w-full text-sm">
            <tbody>
              {starter.config.fields.map((f, i) => (
                <tr key={i} className="border-b border-white/5 last:border-0">
                  <td className="py-2 pr-3 align-top opacity-70 w-1/3">{f.field}</td>
                  <td className="py-2">
                    <code className="text-xs break-all">{f.value}</code>
                    {f.note && <div className="text-xs opacity-60 mt-1">{f.note}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        {starter.config.manifest && (
          <Card className="mt-3">
            <div className="flex items-center justify-between mb-2">
              <div className="font-medium text-sm">Paste-in manifest ({starter.config.manifest.format})</div>
              <CopyButton text={starter.config.manifest.content} label="Copy manifest" />
            </div>
            <pre>{starter.config.manifest.content}</pre>
          </Card>
        )}
      </TabsPanel>

      <TabsPanel value="composio">
        <Card className="mt-3">
          <div className="text-sm mb-2">Callback URL (paste into the provider's console):</div>
          <div className="flex items-center justify-between mb-3">
            <code className="text-xs break-all">{starter.composio.callbackUrl}</code>
            <CopyButton text={starter.composio.callbackUrl} label="Copy URL" />
          </div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium">Session snippet</div>
            <CopyButton text={starter.composio.snippet} label="Copy snippet" />
          </div>
          <pre>{starter.composio.snippet}</pre>
        </Card>
      </TabsPanel>

      <TabsPanel value="agent">
        <Card className="mt-3">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium">Paste this into Claude Code, Cursor, or another agent</div>
            <CopyButton text={starter.agentPrompt} label="Copy prompt" />
          </div>
          <pre className="whitespace-pre-wrap">{starter.agentPrompt}</pre>
        </Card>
      </TabsPanel>
    </Tabs>
  );
}
