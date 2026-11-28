"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { PhoneCall, Upload } from "lucide-react";
import { Button, Card, Input, Label, PageHeader } from "@/components/ui";
import { api, rows, type CallRow, type Campaign } from "@/lib/api";

type ImportResult = {
  created: number;
  updated: number;
  queued: number;
  skipped: number;
  errors: string[];
};

function parseContactsCsv(text: string): { phone: string; name: string }[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const splitRow = (line: string) => {
    const cells: string[] = [];
    let current = "";
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        quoted = !quoted;
        continue;
      }
      if (ch === "," && !quoted) {
        cells.push(current.trim());
        current = "";
        continue;
      }
      current += ch;
    }
    cells.push(current.trim());
    return cells;
  };

  const header = splitRow(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = header.some((c) => c.includes("phone") || c.includes("mobile") || c.includes("name"));
  const start = hasHeader ? 1 : 0;
  const phoneIdx = hasHeader
    ? Math.max(
        0,
        header.findIndex((c) => c.includes("phone") || c.includes("mobile") || c.includes("number")),
      )
    : 0;
  const nameIdx = hasHeader ? header.findIndex((c) => c.includes("name")) : 1;

  const contacts: { phone: string; name: string }[] = [];
  for (const line of lines.slice(start)) {
    const cells = splitRow(line);
    const phone = cells[phoneIdx] || cells[0] || "";
    const name = nameIdx >= 0 ? cells[nameIdx] || "" : cells[1] || "";
    if (!phone) continue;
    contacts.push({ phone, name });
  }
  return contacts;
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("hi");
  const [error, setError] = useState("");
  const [demoPhone, setDemoPhone] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [status, setStatus] = useState<Record<string, string>>({});
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  function load() {
    api<Campaign[] | { results: Campaign[] }>("/api/campaigns/").then((data) => setCampaigns(rows(data)));
  }

  useEffect(() => {
    load();
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const created = await api<Campaign>("/api/campaigns/", {
        method: "POST",
        body: JSON.stringify({ name, language, is_default: campaigns.length === 0 }),
      });
      setName("");
      window.location.href = `/app/agents/${created.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the campaign");
    }
  }

  async function demoCall(campaignId: string) {
    const phone = (demoPhone[campaignId] || "").trim();
    if (!phone) {
      setStatus((s) => ({ ...s, [campaignId]: "Enter a mobile number for the demo call." }));
      return;
    }
    setBusyId(campaignId);
    setStatus((s) => ({ ...s, [campaignId]: "Placing demo call…" }));
    try {
      const call = await api<CallRow>(`/api/campaigns/${campaignId}/test-call/`, {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setStatus((s) => ({
        ...s,
        [campaignId]: `Demo call ${call.status}${call.skip_reason ? ` · ${call.skip_reason}` : ""}`,
      }));
    } catch (err) {
      setStatus((s) => ({
        ...s,
        [campaignId]: err instanceof Error ? err.message : "Demo call failed",
      }));
    } finally {
      setBusyId(null);
    }
  }

  async function onCsvSelected(campaignId: string, file: File | null) {
    if (!file) return;
    setBusyId(campaignId);
    setStatus((s) => ({ ...s, [campaignId]: "Reading CSV…" }));
    try {
      const text = await file.text();
      const contacts = parseContactsCsv(text);
      if (!contacts.length) {
        setStatus((s) => ({ ...s, [campaignId]: "No phone numbers found in that CSV." }));
        return;
      }
      const result = await api<ImportResult>(`/api/campaigns/${campaignId}/import-contacts/`, {
        method: "POST",
        body: JSON.stringify({ contacts, queue_calls: true }),
      });
      setStatus((s) => ({
        ...s,
        [campaignId]: `Imported ${result.created + result.updated} contact(s), queued ${result.queued} call(s)${
          result.skipped ? `, skipped ${result.skipped}` : ""
        }.`,
      }));
    } catch (err) {
      setStatus((s) => ({
        ...s,
        [campaignId]: err instanceof Error ? err.message : "Import failed",
      }));
    } finally {
      setBusyId(null);
      const input = fileRefs.current[campaignId];
      if (input) input.value = "";
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        description="Run outbound work — pick the agent, place a demo call, or upload contacts to dial."
      />

      <Card>
        <form className="flex flex-wrap items-end gap-3" onSubmit={create}>
          <div className="min-w-64 flex-1">
            <Label>New campaign name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <Label>Language</Label>
            <select
              className="h-10 rounded-xl border border-line bg-white px-3 text-sm"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
              <option value="en_in">Indian English</option>
            </select>
          </div>
          <Button type="submit">Create</Button>
        </form>
        {error && <p className="mt-2 text-sm text-coral">{error}</p>}
        <p className="mt-2 text-xs text-muted">Creating opens the agent script editor so you can set what it says.</p>
      </Card>

      <div className="grid gap-3">
        {campaigns.map((campaign) => (
          <Card key={campaign.id} className="space-y-4">
            <div>
              <p className="font-ui text-lg font-semibold tracking-tight text-ink">{campaign.name}</p>
              <p className="mt-1 text-sm text-muted">
                Agent: {campaign.agent_name || campaign.name}
                {" · "}
                {campaign.language}
                {campaign.is_default ? " · default" : ""}
              </p>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <div className="rounded-2xl border border-line bg-paper p-4">
                <p className="mb-2 font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Demo call
                </p>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-[160px] flex-1">
                    <Label>Mobile</Label>
                    <Input
                      value={demoPhone[campaign.id] || ""}
                      onChange={(e) => setDemoPhone((s) => ({ ...s, [campaign.id]: e.target.value }))}
                      placeholder="9876543210"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === campaign.id}
                    onClick={() => demoCall(campaign.id)}
                  >
                    <PhoneCall className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.75} />
                    Demo call
                  </Button>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-paper p-4">
                <p className="mb-2 font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Add contacts
                </p>
                <p className="mb-3 text-xs text-muted">CSV with phone (and optional name) columns. Queues outbound calls.</p>
                <input
                  ref={(el) => {
                    fileRefs.current[campaign.id] = el;
                  }}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => onCsvSelected(campaign.id, e.target.files?.[0] || null)}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busyId === campaign.id}
                  onClick={() => fileRefs.current[campaign.id]?.click()}
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.75} />
                  Upload CSV
                </Button>
              </div>
            </div>

            {status[campaign.id] ? <p className="text-sm text-muted">{status[campaign.id]}</p> : null}
          </Card>
        ))}
        {campaigns.length === 0 ? (
          <Card className="py-10 text-center text-sm text-muted">No campaigns yet. Create one above.</Card>
        ) : null}
      </div>
    </div>
  );
}
