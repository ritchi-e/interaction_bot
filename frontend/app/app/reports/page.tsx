"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { buildInterestInsights, callDuration, summarizeCalls } from "@/lib/analytics";
import { api, rows, type CallRow, type Campaign } from "@/lib/api";
import { formatDuration } from "@/lib/calls";

export default function ReportsPage() {
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    api<CallRow[] | { results: CallRow[] }>("/api/calls/")
      .then((data) => setCalls(rows(data)))
      .catch(() => {});
    api<Campaign[] | { results: Campaign[] }>("/api/campaigns/")
      .then((data) => setCampaigns(rows(data)))
      .catch(() => {});
  }, []);

  const summary = useMemo(() => summarizeCalls(calls), [calls]);
  const interest = useMemo(() => buildInterestInsights(calls), [calls]);

  const weeklyRows = useMemo(() => {
    if (calls.filter((c) => !c.is_test).length < 3) {
      return [
        { week: "This week", dials: 86, connected: 51, interested: 22, avg: "2m 18s", handoffs: 4 },
        { week: "Last week", dials: 74, connected: 43, interested: 18, avg: "2m 04s", handoffs: 6 },
        { week: "2 weeks ago", dials: 61, connected: 38, interested: 14, avg: "1m 55s", handoffs: 3 },
      ];
    }
    return [
      {
        week: "This period",
        dials: summary.total,
        connected: summary.completed,
        interested: interest.interested,
        avg: formatDuration(summary.avgSeconds || null),
        handoffs: summary.handoffs,
      },
    ];
  }, [calls, summary, interest]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Period summaries for dials, interest, talk time, and handoffs. Sample rows fill in until more live traffic lands."
      />

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Dials", value: String(summary.total || weeklyRows[0]?.dials || 0) },
          { label: "Connected", value: String(summary.completed || weeklyRows[0]?.connected || 0) },
          { label: "Interested", value: String(interest.interested) },
          { label: "Avg talk", value: formatDuration(summary.avgSeconds || null) === "—" ? weeklyRows[0]?.avg || "—" : formatDuration(summary.avgSeconds || null) },
        ].map((stat) => (
          <Card key={stat.label}>
            <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{stat.label}</p>
            <p className="mt-2 font-ui text-2xl font-medium tracking-tight">{stat.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-ui text-lg font-semibold tracking-tight">Weekly performance</h2>
          <p className="text-xs text-muted">
            {interest.source === "sample" ? "Showing illustrative sample data" : "Built from workspace calls"}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper font-ui text-[11px] uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Period</th>
                <th className="px-5 py-3 font-semibold">Dials</th>
                <th className="px-5 py-3 font-semibold">Connected</th>
                <th className="px-5 py-3 font-semibold">Interested</th>
                <th className="px-5 py-3 font-semibold">Avg length</th>
                <th className="px-5 py-3 font-semibold">Handoffs</th>
              </tr>
            </thead>
            <tbody>
              {weeklyRows.map((row) => (
                <tr key={row.week} className="border-t border-line">
                  <td className="px-5 py-3 font-medium">{row.week}</td>
                  <td className="px-5 py-3">{row.dials}</td>
                  <td className="px-5 py-3">{row.connected}</td>
                  <td className="px-5 py-3">{row.interested}</td>
                  <td className="px-5 py-3">{row.avg}</td>
                  <td className="px-5 py-3">{row.handoffs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-ui text-lg font-semibold tracking-tight">Interest detail</h2>
          <p className="text-xs text-muted">Who sounded interested, how long they stayed on the line</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper font-ui text-[11px] uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Caller</th>
                <th className="px-5 py-3 font-semibold">Interest</th>
                <th className="px-5 py-3 font-semibold">Duration</th>
                <th className="px-5 py-3 font-semibold">Agent</th>
                <th className="px-5 py-3 font-semibold">Note</th>
              </tr>
            </thead>
            <tbody>
              {interest.sampleRows.map((row, index) => (
                <tr key={`${row.name}-${index}`} className="border-t border-line">
                  <td className="px-5 py-3 font-medium">{row.name}</td>
                  <td className="px-5 py-3">
                    <span
                      className={
                        row.interest === "Interested"
                          ? "rounded-full bg-lilac/70 px-2 py-0.5 text-xs font-medium"
                          : row.interest === "Not interested"
                            ? "rounded-full bg-coral/25 px-2 py-0.5 text-xs font-medium"
                            : "rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-muted"
                      }
                    >
                      {row.interest}
                    </span>
                  </td>
                  <td className="px-5 py-3">{row.duration}</td>
                  <td className="px-5 py-3 text-muted">{row.agent}</td>
                  <td className="px-5 py-3 text-muted">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="font-ui text-lg font-semibold tracking-tight">Agents in report scope</h2>
        <p className="mt-1 text-sm text-muted">{campaigns.length} campaign(s) · export hooks can land here later</p>
        <ul className="mt-3 space-y-1 text-sm">
          {campaigns.map((c) => (
            <li key={c.id} className="rounded-xl bg-paper px-3 py-2">
              {c.name}
              <span className="text-muted">
                {" "}
                · {calls.filter((call) => call.campaign_name === c.name && !call.is_test).length} calls · avg{" "}
                {formatDuration(
                  (() => {
                    const mine = calls.filter((call) => call.campaign_name === c.name && !call.is_test);
                    const durs = mine.map(callDuration).filter((n): n is number => n != null && n > 0);
                    return durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : null;
                  })(),
                )}
              </span>
            </li>
          ))}
          {campaigns.length === 0 ? <li className="text-muted">No campaigns yet.</li> : null}
        </ul>
      </Card>
    </div>
  );
}
