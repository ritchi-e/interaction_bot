"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui";
import { api, rows, type AppointmentRow } from "@/lib/api";

export default function AppointmentsPage() {
  const [items, setItems] = useState<AppointmentRow[]>([]);

  useEffect(() => {
    api<AppointmentRow[] | { results: AppointmentRow[] }>("/api/appointments/").then((data) => setItems(rows(data)));
  }, []);

  return (
    <div>
      <PageHeader
        title="Appointments"
        description="Bookings saved from calls. A row appears here after the slot is stored."
      />
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper font-ui text-[11px] uppercase tracking-[0.08em] text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Time</th>
              <th className="px-4 py-3 font-semibold">Agent</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-line hover:bg-paper/70">
                <td className="px-4 py-3">{item.caller_name}</td>
                <td className="px-4 py-3">{item.appointment_date}</td>
                <td className="px-4 py-3">{item.appointment_time.slice(0, 5)}</td>
                <td className="px-4 py-3 text-muted">{item.campaign_name}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-paper px-2 py-0.5 text-xs text-ink/80">{item.status}</span>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td className="px-4 py-10 text-center text-muted" colSpan={5}>
                  No appointments yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
