"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Card } from "@/heigin/components/ui/card";
import { Badge } from "@/heigin/components/ui/badge";
import { FilterChip } from "@/heigin/components/crm/filter-chip";
import { CheckCircle2, Clock, Hourglass } from "lucide-react";
import type { StoredGuide } from "@/lib/store";
import { shortDuration } from "@/lib/guide";
import { AppLogo } from "./app-logo";

const DIFFICULTY_TONE = { easy: "success", medium: "info", hard: "warning", gated: "danger" } as const;
const DIFFICULTIES = ["easy", "medium", "hard", "gated"] as const;
type Difficulty = typeof DIFFICULTIES[number];
type AvailabilityFilter = "all" | "managed" | "byo";

export function LibraryGrid({ guides, managed }: { guides: StoredGuide[]; managed: string[] }) {
  const [difficulties, setDifficulties] = useState<Set<Difficulty>>(new Set());
  const [availability, setAvailability] = useState<AvailabilityFilter>("all");

  const managedSet = useMemo(() => new Set(managed), [managed]);
  const isManagedSlug = (slug: string) => managedSet.has(slug) || managedSet.has(slug.replace(/-/g, "_"));

  const filtered = guides.filter((g) => {
    if (difficulties.size > 0 && !difficulties.has(g.verdict.difficulty as Difficulty)) return false;
    const isManaged = isManagedSlug(g.app.slug);
    if (availability === "managed" && !isManaged) return false;
    if (availability === "byo" && isManaged) return false;
    return true;
  });

  const toggle = (d: Difficulty) => {
    const next = new Set(difficulties);
    next.has(d) ? next.delete(d) : next.add(d);
    setDifficulties(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="opacity-60 mr-1">Difficulty:</span>
        {DIFFICULTIES.map((d) => (
          <FilterChip key={d} pressed={difficulties.has(d)} onPressedChange={() => toggle(d)}>
            {d}
          </FilterChip>
        ))}
        <span className="opacity-60 ml-3 mr-1">Managed:</span>
        {(["all", "managed", "byo"] as const).map((a) => (
          <FilterChip key={a} pressed={availability === a} onPressedChange={() => setAvailability(a)}>
            {a === "all" ? "all" : a === "managed" ? "managed available" : "bring your own"}
          </FilterChip>
        ))}
        <span className="opacity-60 ml-auto">{filtered.length} of {guides.length}</span>
      </div>

      {filtered.length === 0 ? (
        <Card><div className="opacity-70 text-sm">No guides match these filters.</div></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((g) => {
            const managedHere = isManagedSlug(g.app.slug);
            const wait = g.wait[0]?.duration;
            return (
              <Link key={g.app.slug} href={`/guides/${g.app.slug}`} className="block h-full">
                <Card interactive className="h-full flex flex-col">
                  <div className="flex items-start gap-3">
                    <AppLogo slug={g.app.slug} name={g.app.name} website={g.app.website} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">{g.app.name}</span>
                        <Badge tone={DIFFICULTY_TONE[g.verdict.difficulty as Difficulty]} size="sm">{g.verdict.difficulty}</Badge>
                        {managedHere && <Badge tone="success" size="sm" icon={<CheckCircle2 />}>managed</Badge>}
                      </div>
                      <p className="text-sm text-[var(--hg-color-muted)] mt-1 line-clamp-2">{g.verdict.summary}</p>
                    </div>
                  </div>
                  <div className="mt-auto pt-4 grid grid-cols-2 gap-3 text-xs">
                    <span className="flex items-center gap-1.5 min-w-0" title={g.effort.hours}>
                      <Clock className="size-3.5 shrink-0 text-[var(--hg-color-muted)]" aria-hidden="true" />
                      <span className="truncate"><span className="text-[var(--hg-color-muted)]">Effort </span>{shortDuration(g.effort.hours)}</span>
                    </span>
                    {wait && (
                      <span className="flex items-center gap-1.5 min-w-0" title={wait}>
                        <Hourglass className="size-3.5 shrink-0 text-[var(--hg-color-muted)]" aria-hidden="true" />
                        <span className="truncate"><span className="text-[var(--hg-color-muted)]">Wait </span>{shortDuration(wait)}</span>
                      </span>
                    )}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
