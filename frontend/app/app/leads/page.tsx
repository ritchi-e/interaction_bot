"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui";
import { api, rows } from "@/lib/api";

type Lead = { id: string; name: string; phone_e164: string; campaign_name: string | null; created_at: string };

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);

  useEffect(() => {
    api<Lead[] | { results: Lead[] }>("/api/leads/").then((data) => setLeads(rows(data)));
  }, []);

  return (
    <div>
      <PageHeader title="Leads" description="People who replied on WhatsApp and entered the calling flow." />
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper font-ui text-[11px] uppercase tracking-[0.08em] text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Phone</th>
              <th className="px-4 py-3 font-semibold">Agent</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id} className="border-t border-line hover:bg-paper/70">
                <td className="px-4 py-3">{lead.name || "—"}</td>
                <td className="px-4 py-3">{lead.phone_e164}</td>
                <td className="px-4 py-3 text-muted">{lead.campaign_name || "—"}</td>
              </tr>
            ))}
            {leads.length === 0 && (
              <tr>
                <td className="px-4 py-10 text-center text-muted" colSpan={3}>
                  No replies yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
