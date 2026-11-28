/** Placeholder analytics seed until live interest + quality signals ship. */

export const DEMO_ANALYTICS = {
  conversationsToday: 18,
  connectRate: 74,
  interestRate: 68,
  qualityTalkRate: 61,
  interestedCallers: 54,
  callsOverOneMinute: 47,
  avgDurationLabel: "2m 36s",
  totalTalkLabel: "2h 14m",
  weekConnects: 96,
  weekDials: 128,
  appointments: 11,
  activeAgents: 3,
  engagement: [
    { label: "Under 30s", count: 12, positive: false },
    { label: "30–60s", count: 19, positive: false },
    { label: "1–3 min", count: 28, positive: true },
    { label: "3–5 min", count: 14, positive: true },
    { label: "5+ min", count: 5, positive: true },
  ],
  qualityScores: [
    { label: "Listen score", value: 86, hint: "Caller spoke freely without barge-in issues" },
    { label: "Reply clarity", value: 91, hint: "Agent answered within facts" },
    { label: "Intent capture", value: 78, hint: "Need / next step recorded" },
    { label: "Warm close", value: 82, hint: "Call ended with a clear next step" },
  ],
  dailyConnects: [6, 8, 5, 9, 11, 7, 10, 8, 12, 9, 7, 11, 10, 8],
  topAgents: [
    { label: "Phonwa originals", count: 41 },
    { label: "Receptionist", count: 27 },
    { label: "Sales follow-up", count: 18 },
  ],
  interestedRows: [
    {
      name: "Ananya Sharma",
      interest: "Interested",
      duration: "3m 12s",
      overOneMin: true,
      agent: "Phonwa originals",
      note: "Asked for a product walkthrough",
    },
    {
      name: "Rahul Mehta",
      interest: "Interested",
      duration: "2m 48s",
      overOneMin: true,
      agent: "Sales follow-up",
      note: "Wanted pricing for 1,000 minutes",
    },
    {
      name: "City Care Desk",
      interest: "Interested",
      duration: "4m 05s",
      overOneMin: true,
      agent: "Receptionist",
      note: "Booked a callback for tomorrow",
    },
    {
      name: "Priya Kapoor",
      interest: "Interested",
      duration: "1m 42s",
      overOneMin: true,
      agent: "Phonwa originals",
      note: "Said the pitch felt relevant",
    },
    {
      name: "Vikram Thakur",
      interest: "Interested",
      duration: "5m 18s",
      overOneMin: true,
      agent: "Sales follow-up",
      note: "Requested multilingual demo",
    },
    {
      name: "Neha Joshi",
      interest: "Interested",
      duration: "2m 09s",
      overOneMin: true,
      agent: "Receptionist",
      note: "Asked how handoff to humans works",
    },
    {
      name: "Aman Gupta",
      interest: "Interested",
      duration: "3m 33s",
      overOneMin: true,
      agent: "Phonwa originals",
      note: "Ready to try a pilot this month",
    },
    {
      name: "Sana Khan",
      interest: "Interested",
      duration: "1m 21s",
      overOneMin: true,
      agent: "Sales follow-up",
      note: "Shared WhatsApp for follow-up",
    },
  ],
  longCalls: [
    { name: "Clinic Front Desk", duration: "6m 02s", agent: "Receptionist", note: "Detailed after-hours flow" },
    { name: "Devansh Patel", duration: "4m 44s", agent: "Phonwa originals", note: "Compared with current IVR" },
    { name: "Meera Iyer", duration: "3m 51s", agent: "Sales follow-up", note: "Discussed team seats" },
    { name: "Orbit Motors", duration: "2m 27s", agent: "Receptionist", note: "Lead qualification questions" },
    { name: "Kabir Singh", duration: "5m 10s", agent: "Phonwa originals", note: "Stayed through full pitch" },
  ],
};

export function demoDayLabels(days = 14) {
  const labels: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    labels.push(d.toLocaleDateString("en-IN", { weekday: "short" }));
  }
  return labels;
}
