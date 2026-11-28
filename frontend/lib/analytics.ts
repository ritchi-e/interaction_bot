import { latestAttempt } from "@/lib/calls";
import type { CallRow } from "@/lib/api";

export type DayBucket = {
  key: string;
  label: string;
  total: number;
  completed: number;
  failed: number;
  handoff: number;
};

export type OutcomeSlice = {
  key: string;
  label: string;
  count: number;
  tone: "ok" | "warn" | "bad" | "muted";
};

function dayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dayLabel(date: Date) {
  return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function isHandoff(call: CallRow) {
  const d = (call.disposition || "").toLowerCase();
  return d.includes("handoff") || Boolean(call.violations?.length);
}

export function callDuration(call: CallRow) {
  return latestAttempt(call.attempts)?.duration_seconds ?? null;
}

export function outcomeKey(call: CallRow): OutcomeSlice["key"] {
  if (isHandoff(call)) return "handoff";
  const status = (call.status || "").toLowerCase();
  if (status === "completed") return "completed";
  if (status === "failed" || status === "skipped") return "failed";
  if (status === "in_progress" || status === "dialing" || status === "queued") return "in_progress";
  return status || "other";
}

export function buildDailyVolume(calls: CallRow[], days = 14): DayBucket[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets: DayBucket[] = [];
  const index = new Map<string, DayBucket>();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dayKey(d);
    const bucket: DayBucket = {
      key,
      label: dayLabel(d),
      total: 0,
      completed: 0,
      failed: 0,
      handoff: 0,
    };
    buckets.push(bucket);
    index.set(key, bucket);
  }

  for (const call of calls) {
    const created = new Date(call.created_at);
    if (Number.isNaN(created.getTime())) continue;
    const key = dayKey(created);
    const bucket = index.get(key);
    if (!bucket) continue;
    bucket.total += 1;
    const outcome = outcomeKey(call);
    if (outcome === "completed") bucket.completed += 1;
    else if (outcome === "failed") bucket.failed += 1;
    if (outcome === "handoff") bucket.handoff += 1;
  }

  return buckets;
}

export function buildOutcomes(calls: CallRow[]): OutcomeSlice[] {
  const counts = new Map<string, number>();
  for (const call of calls) {
    const key = outcomeKey(call);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const labels: Record<string, { label: string; tone: OutcomeSlice["tone"] }> = {
    completed: { label: "Completed", tone: "ok" },
    failed: { label: "Failed / no answer", tone: "bad" },
    handoff: { label: "Handoff needed", tone: "warn" },
    in_progress: { label: "In progress", tone: "muted" },
    skipped: { label: "Skipped", tone: "muted" },
    other: { label: "Other", tone: "muted" },
  };
  return [...counts.entries()]
    .map(([key, count]) => ({
      key,
      count,
      label: labels[key]?.label || key.replaceAll("_", " "),
      tone: labels[key]?.tone || "muted",
    }))
    .sort((a, b) => b.count - a.count);
}

export function buildDispositionBreakdown(calls: CallRow[]) {
  const counts = new Map<string, number>();
  for (const call of calls) {
    const raw = (call.disposition || "").trim() || (call.skip_reason || "").trim() || call.status || "unknown";
    const key = raw.replaceAll("_", " ");
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

export function buildCampaignVolume(calls: CallRow[]) {
  const counts = new Map<string, number>();
  for (const call of calls) {
    const name = call.campaign_name || "Unassigned";
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

export function summarizeCalls(calls: CallRow[]) {
  // Include demo/test dials — most workspace activity is test calls today.
  const scoped = calls;
  const durations = scoped.map(callDuration).filter((n): n is number => n != null && n > 0);
  const totalSeconds = durations.reduce((a, b) => a + b, 0);
  const avgSeconds = durations.length ? Math.round(totalSeconds / durations.length) : 0;
  const completed = scoped.filter((c) => {
    const key = outcomeKey(c);
    return key === "completed" || key === "handoff";
  }).length;
  const failed = scoped.filter((c) => outcomeKey(c) === "failed").length;
  const handoffs = scoped.filter((c) => outcomeKey(c) === "handoff").length;
  const todayKey = dayKey(new Date());
  const todayCount = scoped.filter((c) => {
    const created = new Date(c.created_at);
    if (Number.isNaN(created.getTime())) return false;
    return dayKey(created) === todayKey;
  }).length;
  const dialed = scoped.filter((c) => {
    const s = (c.status || "").toLowerCase();
    return s !== "queued" && s !== "awaiting_permission";
  });
  const connectRate = dialed.length ? Math.round((completed / dialed.length) * 100) : 0;

  return {
    total: scoped.length,
    todayCount,
    completed,
    failed,
    handoffs,
    avgSeconds,
    totalSeconds,
    connectRate,
    testCount: calls.filter((c) => c.is_test).length,
  };
}

export function buildDurationBuckets(calls: CallRow[]) {
  const buckets = [
    { key: "0-30", label: "Under 30s", min: 0, max: 30, count: 0 },
    { key: "30-60", label: "30–60s", min: 30, max: 60, count: 0 },
    { key: "60-180", label: "1–3 min", min: 60, max: 180, count: 0 },
    { key: "180-300", label: "3–5 min", min: 180, max: 300, count: 0 },
    { key: "300+", label: "5+ min", min: 300, max: Infinity, count: 0 },
  ];
  for (const call of calls.filter((c) => !c.is_test)) {
    const seconds = callDuration(call);
    if (seconds == null || seconds <= 0) continue;
    const bucket = buckets.find((b) => seconds >= b.min && seconds < b.max) || buckets[buckets.length - 1];
    bucket.count += 1;
  }
  return buckets;
}

/** Placeholder interest model until disposition captures yes/no interest. */
export function buildInterestInsights(calls: CallRow[]) {
  const live = calls.filter((c) => !c.is_test);
  let interested = 0;
  let notInterested = 0;
  let unclear = 0;

  for (const call of live) {
    const disposition = `${call.disposition || ""} ${call.skip_reason || ""}`.toLowerCase();
    const seconds = callDuration(call) || 0;
    if (disposition.includes("interest") && !disposition.includes("not")) {
      interested += 1;
    } else if (disposition.includes("not_interested") || disposition.includes("no_interest") || disposition.includes("declined")) {
      notInterested += 1;
    } else if (outcomeKey(call) === "completed" && seconds >= 90) {
      interested += 1; // heuristic placeholder
    } else if (outcomeKey(call) === "failed" || seconds > 0 && seconds < 25) {
      notInterested += 1;
    } else {
      unclear += 1;
    }
  }

  // Seed demo-friendly numbers when the workspace is empty / sparse.
  if (live.length < 3) {
    return {
      source: "sample" as const,
      interested: 42,
      notInterested: 28,
      unclear: 15,
      sampleRows: [
        { name: "Ananya S.", interest: "Interested", duration: "3m 12s", agent: "Receptionist", note: "Asked for demo slot" },
        { name: "Rahul M.", interest: "Not interested", duration: "0m 48s", agent: "Sales follow-up", note: "Said already using another tool" },
        { name: "Clinic Desk", interest: "Interested", duration: "4m 05s", agent: "Receptionist", note: "Wanted pricing for 2 lines" },
        { name: "Priya K.", interest: "Unclear", duration: "1m 20s", agent: "Feedback", note: "Asked to call later" },
        { name: "Vikram T.", interest: "Interested", duration: "2m 41s", agent: "Sales follow-up", note: "Booked callback" },
      ],
    };
  }

  return {
    source: "heuristic" as const,
    interested,
    notInterested,
    unclear,
    sampleRows: live.slice(0, 8).map((call) => {
      const seconds = callDuration(call);
      const disposition = `${call.disposition || ""} ${call.skip_reason || ""}`.toLowerCase();
      let interest = "Unclear";
      if (
        (disposition.includes("interest") && !disposition.includes("not")) ||
        (outcomeKey(call) === "completed" && (seconds || 0) >= 90)
      ) {
        interest = "Interested";
      } else if (
        disposition.includes("not_interested") ||
        disposition.includes("declined") ||
        outcomeKey(call) === "failed" ||
        ((seconds || 0) > 0 && (seconds || 0) < 25)
      ) {
        interest = "Not interested";
      }
      return {
        name: call.lead_name || call.phone_e164,
        interest,
        duration: seconds != null ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : "—",
        agent: call.campaign_name || "—",
        note: call.disposition || call.status || "—",
      };
    }),
  };
}

export function agentPerformance(calls: CallRow[], campaignName: string) {
  const mine = calls.filter((c) => !c.is_test && c.campaign_name === campaignName);
  const summary = summarizeCalls(mine);
  const last = [...mine].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))[0];
  return { ...summary, lastCallAt: last?.created_at || null };
}
