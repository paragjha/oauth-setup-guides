"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Card } from "@/heigin/components/ui/card";
import { Badge } from "@/heigin/components/ui/badge";
import { FilterChip } from "@/heigin/components/crm/filter-chip";
import type { StoredGuide } from "@/lib/store";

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
          {filtered.map((g) => (
            <Link key={g.app.slug} href={`/guides/${g.app.slug}`} className="block">
              <Card>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="font-semibold">{g.app.name}</div>
                  <div className="flex gap-2">
                    <Badge tone={DIFFICULTY_TONE[g.verdict.difficulty as Difficulty]}>{g.verdict.difficulty}</Badge>
                    {isManagedSlug(g.app.slug) && <Badge tone="neutral">managed available</Badge>}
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
    </div>
  );
}
