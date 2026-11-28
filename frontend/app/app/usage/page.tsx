"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { summarizeCalls } from "@/lib/analytics";
import { api, rows, type CallRow } from "@/lib/api";
import { formatDuration } from "@/lib/calls";
import { formatCredits, readCredits } from "@/lib/credits";

export default function UsagePage() {
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [credits, setCredits] = useState(500);

  useEffect(() => {
    api<CallRow[] | { results: CallRow[] }>("/api/calls/")
      .then((data) => setCalls(rows(data)))
      .catch(() => {});
    const sync = () => setCredits(readCredits());
    sync();
    window.addEventListener("phonwa-credits", sync);
    return () => window.removeEventListener("phonwa-credits", sync);
  }, []);

  const summary = useMemo(() => summarizeCalls(calls), [calls]);
  // Rough placeholder burn: 1 credit ≈ 1 connected minute
  const minutesUsed = Math.round((summary.totalSeconds || 0) / 60);

  return (
    <div className="space-y-6">
      <PageHeader title="Usage" description="How this workspace is spending call minutes and credits." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Credits left", value: formatCredits(credits) },
          { label: "Talk minutes", value: String(minutesUsed) },
          { label: "Calls", value: String(summary.total) },
          { label: "Avg duration", value: formatDuration(summary.avgSeconds || null) },
        ].map((stat) => (
          <Card key={stat.label}>
            <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{stat.label}</p>
            <p className="mt-2 font-ui text-3xl font-medium tracking-tight">{stat.value}</p>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="font-ui text-lg font-semibold tracking-tight">This period</h2>
        <p className="mt-1 text-sm text-muted">
          Connected talk time {formatDuration(summary.totalSeconds || null)} across {summary.completed} completed
          calls. Credit burn estimates will refine once billing is wired to live metering.
        </p>
      </Card>
    </div>
  );
}
