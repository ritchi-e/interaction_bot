"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Button, Card, Input, Label, PageHeader } from "@/components/ui";
import { api, rows, type Campaign } from "@/lib/api";

const LANGUAGE_LABEL: Record<string, string> = {
  hi: "Hindi",
  hinglish: "Hinglish",
  en_in: "Indian English",
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<Campaign[]>([]);
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("hi");
  const [error, setError] = useState("");

  function load() {
    api<Campaign[] | { results: Campaign[] }>("/api/campaigns/")
      .then((data) => setAgents(rows(data)))
      .catch(() => {});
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
        body: JSON.stringify({ name, language, is_default: agents.length === 0 }),
      });
      setName("");
      window.location.href = `/app/agents/${created.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the agent");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agents"
        description="Create and edit what each voice agent says — persona, facts, greeting, and publish."
      />

      <Card>
        <form className="flex flex-wrap items-end gap-3" onSubmit={create}>
          <div className="min-w-64 flex-1">
            <Label>New agent name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Receptionist · Hindi" required />
          </div>
          <div>
            <Label>Language</Label>
            <select
              className="h-10 rounded-xl border border-line bg-white px-3 font-sans text-sm outline-none focus:border-lilac"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
              <option value="en_in">Indian English</option>
            </select>
          </div>
          <Button type="submit">Create agent</Button>
        </form>
        {error ? <p className="mt-2 text-sm text-coral">{error}</p> : null}
      </Card>

      <div className="grid gap-3">
        {agents.map((agent) => {
          const voice = agent.tts_voice === "male" ? "Male" : agent.tts_voice === "female" ? "Female" : agent.tts_voice;
          const meta = [
            LANGUAGE_LABEL[agent.language] || agent.language,
            agent.agent_name ? `Speaks as ${agent.agent_name}` : null,
            voice ? `${voice} voice` : null,
          ].filter(Boolean);

          return (
            <Card key={agent.id} className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-ui text-base font-semibold tracking-tight text-ink">{agent.name}</p>
                  <span
                    className={
                      agent.is_active
                        ? "rounded-full bg-lilac/70 px-2 py-0.5 font-ui text-[10px] font-semibold uppercase tracking-[0.08em] text-ink"
                        : "rounded-full bg-ink/[0.06] px-2 py-0.5 font-ui text-[10px] font-semibold uppercase tracking-[0.08em] text-muted"
                    }
                  >
                    {agent.is_active ? "Active" : "Inactive"}
                  </span>
                  {agent.is_default ? (
                    <span className="rounded-full border border-line px-2 py-0.5 font-ui text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                      Default
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                  {meta.map((item, index) => (
                    <span key={item} className="inline-flex items-center gap-2">
                      {index > 0 ? <span className="text-line" aria-hidden>•</span> : null}
                      {item}
                    </span>
                  ))}
                </p>
              </div>
              <Link
                href={`/app/agents/${agent.id}`}
                className="inline-flex h-9 shrink-0 items-center rounded-full bg-lilac px-4 font-ui text-xs font-semibold text-ink transition hover:bg-lilac-soft"
              >
                Edit script
              </Link>
            </Card>
          );
        })}
        {agents.length === 0 ? (
          <Card className="py-12 text-center">
            <p className="font-ui text-lg font-medium tracking-tight text-ink">No agents yet</p>
            <p className="mt-1 text-sm text-muted">Create one above to write greeting, facts, and publish.</p>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
