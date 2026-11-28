"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { buildDailyVolume, summarizeCalls } from "@/lib/analytics";
import { api, rows, type Campaign } from "@/lib/api";
import { fetchCalls } from "@/lib/calls-fetch";
import type { CallRow } from "@/lib/api";
import { formatDuration } from "@/lib/calls";

type Alert = { id: number; message: string; created_at: string };

export default function DashboardPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    api<Campaign[] | { results: Campaign[] }>("/api/campaigns/")
      .then((data) => setCampaigns(rows(data)))
      .catch(() => {});
    fetchCalls(300)
      .then(setCalls)
      .catch(() => {});
    api<Alert[] | { results: Alert[] }>("/api/handoffs/")
      .then((data) => setAlerts(rows(data)))
      .catch(() => {});
  }, []);

  const summary = useMemo(() => summarizeCalls(calls), [calls]);
  const daily = useMemo(() => buildDailyVolume(calls, 7), [calls]);
  const maxDaily = Math.max(1, ...daily.map((d) => d.total));
  const handoffCount = Math.max(summary.handoffs, alerts.length);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Replies become calls. Anything the agent cannot answer becomes a handoff."
        actions={
          <>
            <Link
              href="/app/agents/studio"
              className="rounded-full bg-lilac px-4 py-2 font-ui text-xs font-semibold text-ink transition hover:bg-lilac-soft"
            >
              Agent Studio
            </Link>
            <Link
              href="/app/analytics"
              className="rounded-full border border-line bg-white px-4 py-2 font-ui text-xs font-semibold text-ink/70 transition hover:border-ink/25"
            >
              Analytics
            </Link>
          </>
        }
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Agents", value: campaigns.length, href: "/app/agents" },
          { label: "Calls today", value: summary.todayCount, href: "/app/calls" },
          { label: "Connect rate", value: `${summary.connectRate}%`, href: "/app/analytics" },
          { label: "Handoffs", value: handoffCount, href: "/app/analytics" },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="h-full transition hover:border-lilac">
              <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{stat.label}</p>
              <p className="mt-2 font-ui text-3xl font-medium tracking-[-0.06em] text-ink">{stat.value}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-ui text-lg font-semibold tracking-tight">This week</h2>
              <p className="text-xs text-muted">Daily call volume</p>
            </div>
            <p className="font-ui text-sm text-muted">Avg {formatDuration(summary.avgSeconds || null)}</p>
          </div>
          <div className="flex h-36 items-end gap-2">
            {daily.map((day) => (
              <div key={day.key} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <div
                  className="w-full max-w-[28px] rounded-t-md bg-gradient-to-t from-ink to-lilac"
                  style={{ height: `${Math.max(8, (day.total / maxDaily) * 100)}%` }}
                  title={`${day.total} calls`}
                />
                <span className="truncate text-[9px] text-muted">{day.label.split(" ")[0]}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-ui text-lg font-semibold tracking-tight">Handoffs</h2>
          <p className="mb-3 text-xs text-muted">People waiting on a human</p>
          {alerts.length === 0 ? (
            <p className="rounded-xl bg-paper px-3 py-6 text-center text-sm text-muted">
              {summary.handoffs
                ? `${summary.handoffs} handoff signal(s) in recent calls. None waiting unacked.`
                : "None right now."}
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {alerts.slice(0, 5).map((alert) => (
                <li key={alert.id} className="rounded-xl bg-paper px-3 py-2 text-ink/80">
                  {alert.message}
                </li>
              ))}
            </ul>
          )}
          <Link href="/app/agents" className="mt-4 inline-block font-ui text-xs font-semibold text-pine hover:underline">
            Set up an agent →
          </Link>
        </Card>
      </div>
    </div>
  );
}
