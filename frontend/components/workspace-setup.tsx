"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button, Card, Input, Label, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "business", label: "Business" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "calling", label: "Calling" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function WorkspaceSetup({ initialTab = "business" }: { initialTab?: TabId }) {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [message, setMessage] = useState("");
  const [profile, setProfile] = useState({ display_name: "", description: "", industry: "" });
  const [whatsapp, setWhatsapp] = useState({
    waba_id: "",
    phone_number_id: "",
    verify_token: "",
    access_token: "",
    app_secret: "",
    webhook_path: "",
    access_token_masked: "",
  });
  const [calling, setCalling] = useState({
    auth_id: "",
    auth_token: "",
    auth_token_masked: "",
    caller_id: "",
    is_ready: false,
  });

  useEffect(() => {
    api<typeof profile>("/api/settings/profile/").then(setProfile).catch(() => {});
    api<typeof whatsapp>("/api/settings/whatsapp/").then(setWhatsapp).catch(() => {});
    api<typeof calling>("/api/settings/plivo/").then(setCalling).catch(() => {});
  }, []);

  async function save(path: string, body: unknown) {
    setMessage("");
    await api(path, { method: "PUT", body: JSON.stringify(body) });
    setMessage("Saved.");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 font-ui text-xs font-semibold transition",
              tab === item.id ? "bg-ink text-bone" : "border border-line bg-white text-ink/70 hover:border-ink/25",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {message ? <p className="text-sm text-pine">{message}</p> : null}

      {tab === "business" && (
        <Card>
          <p className="mb-4 text-sm text-muted">Name and description callers hear across agents.</p>
          <form
            className="space-y-3"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              save("/api/settings/profile/", profile).then(() => setTab("whatsapp"));
            }}
          >
            <div>
              <Label>Name customers will hear</Label>
              <Input
                value={profile.display_name}
                onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
              />
            </div>
            <div>
              <Label>Industry</Label>
              <Input value={profile.industry} onChange={(e) => setProfile({ ...profile, industry: e.target.value })} />
            </div>
            <div>
              <Label>What the business does</Label>
              <Textarea
                value={profile.description}
                onChange={(e) => setProfile({ ...profile, description: e.target.value })}
              />
            </div>
            <Button type="submit">Save and continue</Button>
          </form>
        </Card>
      )}

      {tab === "whatsapp" && (
        <Card>
          <p className="mb-3 text-sm text-muted">
            In Meta, set the callback URL to your public host followed by <code>{whatsapp.webhook_path}</code>. Use the
            verify token below.
          </p>
          <form
            className="space-y-3"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              save("/api/settings/whatsapp/", {
                waba_id: whatsapp.waba_id,
                phone_number_id: whatsapp.phone_number_id,
                verify_token: whatsapp.verify_token,
                access_token: whatsapp.access_token,
                app_secret: whatsapp.app_secret,
              }).then(() => setTab("calling"));
            }}
          >
            <div>
              <Label>WhatsApp Business account id</Label>
              <Input value={whatsapp.waba_id} onChange={(e) => setWhatsapp({ ...whatsapp, waba_id: e.target.value })} />
            </div>
            <div>
              <Label>Phone number id</Label>
              <Input
                value={whatsapp.phone_number_id}
                onChange={(e) => setWhatsapp({ ...whatsapp, phone_number_id: e.target.value })}
              />
            </div>
            <div>
              <Label>Verify token</Label>
              <Input
                value={whatsapp.verify_token}
                onChange={(e) => setWhatsapp({ ...whatsapp, verify_token: e.target.value })}
              />
            </div>
            <div>
              <Label>
                Access token {whatsapp.access_token_masked ? `(saved ${whatsapp.access_token_masked})` : ""}
              </Label>
              <Input
                type="password"
                value={whatsapp.access_token}
                onChange={(e) => setWhatsapp({ ...whatsapp, access_token: e.target.value })}
                placeholder="Leave blank to keep the saved token"
              />
            </div>
            <div>
              <Label>App secret</Label>
              <Input
                type="password"
                value={whatsapp.app_secret}
                onChange={(e) => setWhatsapp({ ...whatsapp, app_secret: e.target.value })}
                placeholder="Leave blank to keep the saved secret"
              />
            </div>
            <Button type="submit">Save and continue</Button>
          </form>
        </Card>
      )}

      {tab === "calling" && (
        <Card>
          <p className="mb-3 text-sm text-muted">
            A WhatsApp reply starts the campaign. The agent then calls that mobile number through Plivo, between 09:00
            and 21:00 IST.
          </p>
          <p className="mb-3 text-sm">
            Status:{" "}
            <span className={calling.is_ready ? "font-semibold text-pine" : "text-coral"}>
              {calling.is_ready ? "ready to dial" : "not connected yet"}
            </span>
          </p>
          <form
            className="space-y-3"
            onSubmit={async (event: FormEvent) => {
              event.preventDefault();
              setMessage("");
              try {
                const saved = await api<typeof calling>("/api/settings/plivo/", {
                  method: "PUT",
                  body: JSON.stringify({
                    auth_id: calling.auth_id,
                    auth_token: calling.auth_token,
                    caller_id: calling.caller_id,
                  }),
                });
                setCalling(saved);
                setMessage("Plivo line saved.");
              } catch (err) {
                setMessage(err instanceof Error ? err.message : "Could not save Plivo");
              }
            }}
          >
            <div>
              <Label>Plivo Auth ID</Label>
              <Input value={calling.auth_id} onChange={(e) => setCalling({ ...calling, auth_id: e.target.value })} />
            </div>
            <div>
              <Label>Auth Token {calling.auth_token_masked ? `(saved ${calling.auth_token_masked})` : ""}</Label>
              <Input
                type="password"
                value={calling.auth_token}
                onChange={(e) => setCalling({ ...calling, auth_token: e.target.value })}
                placeholder="Leave blank to keep the saved token"
              />
            </div>
            <div>
              <Label>Caller ID</Label>
              <Input
                value={calling.caller_id}
                onChange={(e) => setCalling({ ...calling, caller_id: e.target.value })}
                placeholder="+919800000000"
              />
            </div>
            <Button type="submit">Save Plivo line</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
