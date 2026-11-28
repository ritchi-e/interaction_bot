"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { callDuration } from "@/lib/analytics";
import { api, rows, type CallRow } from "@/lib/api";
import { formatDuration, latestAttempt } from "@/lib/calls";

type Alert = { id: number; message: string; created_at: string };

export default function DebuggingPage() {
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    api<CallRow[] | { results: CallRow[] }>("/api/calls/")
      .then((data) => setCalls(rows(data)))
      .catch(() => {});
    api<Alert[] | { results: Alert[] }>("/api/handoffs/")
      .then((data) => setAlerts(rows(data)))
      .catch(() => {});
  }, []);

  const failed = useMemo(
    () =>
      calls
        .filter((c) => {
          const status = (c.status || "").toLowerCase();
          return status === "failed" || status === "skipped" || Boolean(c.skip_reason);
        })
        .slice(0, 20),
    [calls],
  );

  const shortHangups = useMemo(
    () =>
      calls
        .filter((c) => {
          const seconds = callDuration(c);
          return seconds != null && seconds > 0 && seconds < 20;
        })
        .slice(0, 12),
    [calls],
  );

  const sampleIssues =
    failed.length === 0
      ? [
          {
            title: "No-answer spike (sample)",
            detail: "Carrier returned no_answer on 6 dials between 14:00–15:00 IST",
          },
          {
            title: "Webhook lag (sample)",
            detail: "Dograh status webhook delayed ~40s for run 88421",
          },
          {
            title: "TTS timeout recovered (sample)",
            detail: "Maya proxy retried once; call completed after 1.2s delay",
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Debugging"
        description="Failed dials, short hang-ups, handoffs, and placeholder engine issues while deeper logs ship."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Failed / skipped</p>
          <p className="mt-2 font-ui text-3xl font-medium tracking-tight">{failed.length}</p>
        </Card>
        <Card>
          <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Short hang-ups</p>
          <p className="mt-2 font-ui text-3xl font-medium tracking-tight">{shortHangups.length}</p>
          <p className="mt-1 text-xs text-muted">Under 20 seconds</p>
        </Card>
        <Card>
          <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Open handoffs</p>
          <p className="mt-2 font-ui text-3xl font-medium tracking-tight">{alerts.length}</p>
        </Card>
      </div>

      {sampleIssues.length > 0 ? (
        <Card>
          <h2 className="font-ui text-lg font-semibold tracking-tight">Engine signals</h2>
          <p className="mb-3 text-xs text-muted">Illustrative until realtime debug feeds are wired</p>
          <ul className="space-y-2">
            {sampleIssues.map((issue) => (
              <li key={issue.title} className="rounded-xl border border-line bg-paper px-3 py-3">
                <p className="font-ui text-sm font-semibold">{issue.title}</p>
                <p className="mt-1 text-sm text-muted">{issue.detail}</p>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="overflow-hidden p-0">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-ui text-lg font-semibold tracking-tight">Recent failures</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-paper font-ui text-[11px] uppercase tracking-[0.08em] text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">When</th>
                <th className="px-5 py-3 font-semibold">Caller</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Reason</th>
                <th className="px-5 py-3 font-semibold">Length</th>
              </tr>
            </thead>
            <tbody>
              {failed.map((call) => (
                <tr key={call.id} className="border-t border-line">
                  <td className="px-5 py-3">{new Date(call.created_at).toLocaleString("en-IN")}</td>
                  <td className="px-5 py-3">
                    <Link href={`/app/calls/${call.id}`} className="text-pine hover:underline">
                      {call.lead_name || call.phone_e164}
                    </Link>
                  </td>
                  <td className="px-5 py-3">{call.status}</td>
                  <td className="px-5 py-3 text-muted">
                    {call.skip_reason || latestAttempt(call.attempts)?.end_reason || call.disposition || "—"}
                  </td>
                  <td className="px-5 py-3">{formatDuration(callDuration(call))}</td>
                </tr>
              ))}
              {failed.length === 0 ? (
                <tr>
                  <td className="px-5 py-8 text-center text-muted" colSpan={5}>
                    No failed or skipped calls in the current list.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="font-ui text-lg font-semibold tracking-tight">Handoff queue</h2>
        {alerts.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No open handoffs.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {alerts.map((alert) => (
              <li key={alert.id} className="rounded-xl bg-paper px-3 py-2">
                {alert.message}
                <span className="ml-2 text-xs text-muted">{new Date(alert.created_at).toLocaleString("en-IN")}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
