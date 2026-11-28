"use client";

import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { DEMO_ANALYTICS, demoDayLabels } from "@/lib/demo-analytics";
import { cn } from "@/lib/utils";

const data = DEMO_ANALYTICS;
const dayLabels = demoDayLabels(data.dailyConnects.length);
const maxDaily = Math.max(...data.dailyConnects);
const maxEngagement = Math.max(...data.engagement.map((d) => d.count));
const maxAgent = Math.max(...data.topAgents.map((d) => d.count));

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Wins across conversations — interest, long talks, and engagement quality."
        actions={
          <>
            <Link
              href="/app/reports"
              className="rounded-full border border-line bg-white px-4 py-2 font-ui text-xs font-semibold text-ink/70 transition hover:border-ink/25"
            >
              Reports
            </Link>
            <Link
              href="/app/calls"
              className="rounded-full border border-line bg-white px-4 py-2 font-ui text-xs font-semibold text-ink/70 transition hover:border-ink/25"
            >
              Call history
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Callers interested",
            value: String(data.interestedCallers),
            hint: `${data.interestRate}% of reviewed conversations`,
          },
          {
            label: "Calls over 1 minute",
            value: String(data.callsOverOneMinute),
            hint: `${data.qualityTalkRate}% of timed conversations`,
          },
          {
            label: "Connect rate",
            value: `${data.connectRate}%`,
            hint: `${data.conversationsToday} conversations today`,
          },
          {
            label: "Avg talk time",
            value: data.avgDurationLabel,
            hint: `${data.totalTalkLabel} total talk this week`,
          },
        ].map((stat) => (
          <Card key={stat.label} className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-lilac via-lilac-soft to-coral/70" />
            <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{stat.label}</p>
            <p className="mt-2 font-ui text-3xl font-medium tracking-[-0.06em] text-ink">{stat.value}</p>
            <p className="mt-1 text-xs text-muted">{stat.hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {data.qualityScores.map((score) => (
          <Card key={score.label}>
            <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{score.label}</p>
            <p className="mt-2 font-ui text-3xl font-medium tracking-tight text-ink">{score.value}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
              <div className="h-full rounded-full bg-lilac" style={{ width: `${score.value}%` }} />
            </div>
            <p className="mt-2 text-xs text-muted">{score.hint}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-ui text-lg font-semibold tracking-tight">Successful connects</h2>
              <p className="text-xs text-muted">Last 14 days</p>
            </div>
            <p className="font-ui text-sm text-muted">
              {data.weekConnects} of {data.weekDials} dials
            </p>
          </div>
          <div className="flex h-44 items-end gap-1.5 sm:gap-2">
            {data.dailyConnects.map((value, index) => (
              <div key={`${dayLabels[index]}-${index}`} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <div
                  className="w-full max-w-[18px] rounded-t-md bg-lilac"
                  style={{ height: `${Math.max(10, (value / maxDaily) * 100)}%` }}
                  title={`${value} connects`}
                />
                <span className="truncate text-[9px] text-muted">{dayLabels[index]}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-ui text-lg font-semibold tracking-tight">Interest snapshot</h2>
          <p className="mb-4 text-xs text-muted">Callers who sounded ready to continue</p>
          <div className="rounded-2xl bg-lilac/55 px-4 py-5">
            <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60">Interested callers</p>
            <p className="mt-1 font-ui text-4xl font-medium tracking-tight">{data.interestedCallers}</p>
            <p className="mt-1 text-sm text-ink/65">{data.interestRate}% interest rate</p>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-paper px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Over 1 minute</p>
              <p className="font-ui text-xl font-semibold tracking-tight">{data.callsOverOneMinute}</p>
            </div>
            <div className="rounded-xl bg-paper px-3 py-2.5">
              <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Bookings</p>
              <p className="font-ui text-xl font-semibold tracking-tight">{data.appointments}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-ui text-lg font-semibold tracking-tight">Engagement quality</h2>
          <p className="mb-4 text-xs text-muted">How long people stayed on the line</p>
          <div className="space-y-2.5">
            {data.engagement.map((row) => (
              <div key={row.label} className="flex items-center gap-3">
                <div className="w-20 shrink-0 text-sm text-ink/80">{row.label}</div>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/[0.06]">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      row.positive ? "bg-gradient-to-r from-lilac to-lilac-soft" : "bg-ink/20",
                    )}
                    style={{ width: `${(row.count / maxEngagement) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-right text-xs text-muted">{row.count}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-xl bg-paper px-3 py-2 text-sm text-ink/75">
            <span className="font-semibold text-ink">{data.callsOverOneMinute}</span> conversations lasted more than a
            minute — a strong engagement signal.
          </p>
        </Card>

        <Card>
          <h2 className="font-ui text-lg font-semibold tracking-tight">Top agents</h2>
          <p className="mb-4 text-xs text-muted">Where interested conversations clustered</p>
          <div className="space-y-3">
            {data.topAgents.map((row, index) => (
              <div key={row.label} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lilac/70 font-ui text-[10px] font-semibold">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">{row.label}</p>
                    <span className="text-xs text-muted">{row.count}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.06]">
                    <div
                      className="h-full rounded-full bg-ink/80"
                      style={{ width: `${(row.count / maxAgent) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="overflow-hidden p-0">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-ui text-lg font-semibold tracking-tight">Callers were interested</h2>
            <p className="text-xs text-muted">Interest signals from recent conversations</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-paper font-ui text-[11px] uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Caller</th>
                  <th className="px-5 py-3 font-semibold">Signal</th>
                  <th className="px-5 py-3 font-semibold">Duration</th>
                  <th className="px-5 py-3 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {data.interestedRows.map((row) => (
                  <tr key={row.name} className="border-t border-line">
                    <td className="px-5 py-3 font-medium">{row.name}</td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-lilac/70 px-2 py-0.5 text-xs font-medium">Interested</span>
                    </td>
                    <td className="px-5 py-3">{row.duration}</td>
                    <td className="px-5 py-3 text-muted">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-ui text-lg font-semibold tracking-tight">Calls lasted more than a minute</h2>
            <p className="text-xs text-muted">Longer talks that usually mean real engagement</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-paper font-ui text-[11px] uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Caller</th>
                  <th className="px-5 py-3 font-semibold">Duration</th>
                  <th className="px-5 py-3 font-semibold">Agent</th>
                  <th className="px-5 py-3 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {data.longCalls.map((row) => (
                  <tr key={row.name} className="border-t border-line">
                    <td className="px-5 py-3 font-medium">{row.name}</td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-medium text-lilac">{row.duration}</span>
                    </td>
                    <td className="px-5 py-3 text-muted">{row.agent}</td>
                    <td className="px-5 py-3 text-muted">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line px-5 py-3 text-sm text-muted">
            <Link href="/app/calls" className="font-ui text-xs font-semibold text-pine hover:underline">
              Open call history →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
