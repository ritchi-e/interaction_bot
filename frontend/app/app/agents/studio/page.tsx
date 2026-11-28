"use client";

import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { WorkspaceSetup } from "@/components/workspace-setup";

export default function AgentStudioPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Agent Studio"
        description="Workspace setup — business profile, WhatsApp webhook, and Plivo dialling."
        actions={
          <Link
            href="/app/agents"
            className="rounded-full border border-line bg-white px-4 py-2 font-ui text-xs font-semibold text-ink/70 transition hover:border-ink/25"
          >
            Manage agents
          </Link>
        }
      />

      <Card className="bg-paper">
        <p className="font-ui text-sm font-semibold tracking-tight text-ink">Connect the line</p>
        <p className="mt-1 text-sm text-muted">
          Script and persona live under Agents. Studio is only for business, WhatsApp, and calling credentials.
        </p>
      </Card>

      <WorkspaceSetup />
    </div>
  );
}
