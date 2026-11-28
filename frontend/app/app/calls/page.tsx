"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Input, PageHeader } from "@/components/ui";
import { api, rows, type CallRow } from "@/lib/api";
import { endedByLabel, formatDuration, latestAttempt } from "@/lib/calls";

export default function CallsPage() {
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    api<CallRow[] | { results: CallRow[] }>("/api/calls/").then((data) => setCalls(rows(data)));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return calls;
    return calls.filter(
      (call) =>
        call.lead_name?.toLowerCase().includes(q) ||
        call.phone_e164?.toLowerCase().includes(q) ||
        call.campaign_name?.toLowerCase().includes(q) ||
        call.status?.toLowerCase().includes(q) ||
        call.disposition?.toLowerCase().includes(q),
    );
  }, [calls, query]);

  return (
    <div>
      <PageHeader
        title="Call History"
        description="Status, duration, hang-up side, and whether the call needed a person."
        actions={
          <Link
            href="/app/analytics"
            className="rounded-full border border-line bg-white px-4 py-2 font-ui text-xs font-semibold text-ink/70 transition hover:border-ink/25"
          >
            View analytics
          </Link>
        }
      />
      <div className="mb-4 max-w-md">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search calls…" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper font-ui text-[11px] uppercase tracking-[0.08em] text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">When</th>
              <th className="px-4 py-3 font-semibold">Person</th>
              <th className="px-4 py-3 font-semibold">Agent</th>
              <th className="px-4 py-3 font-semibold">Length</th>
              <th className="px-4 py-3 font-semibold">Hung up by</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((call) => (
              <tr key={call.id} className="border-t border-line transition hover:bg-paper/70">
                <td className="px-4 py-3 text-ink/80">{new Date(call.created_at).toLocaleString("en-IN")}</td>
                <td className="px-4 py-3">
                  <Link href={`/app/calls/${call.id}`} className="font-medium text-pine hover:underline">
                    {call.lead_name || call.phone_e164}
                  </Link>
                </td>
                <td className="px-4 py-3 text-ink/70">{call.campaign_name}</td>
                <td className="px-4 py-3">{formatDuration(latestAttempt(call.attempts)?.duration_seconds)}</td>
                <td className="px-4 py-3">{endedByLabel(latestAttempt(call.attempts))}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-paper px-2 py-0.5 text-xs text-ink/80">
                    {call.status}
                    {call.skip_reason ? ` · ${call.skip_reason}` : ""}
                    {call.disposition ? ` · ${call.disposition}` : ""}
                  </span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td className="px-4 py-10 text-center text-muted" colSpan={6}>
                  No calls yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
