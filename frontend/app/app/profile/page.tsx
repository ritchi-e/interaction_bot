"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input, Label, PageHeader } from "@/components/ui";
import { api, type User } from "@/lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<User>("/api/auth/me/")
      .then((data) => {
        setUser(data);
        setName(data.name || "");
      })
      .catch(() => {});
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const updated = await api<User>("/api/auth/me/", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim() }),
      });
      setUser(updated);
      setName(updated.name || "");
      setMessage("Profile saved.");
      window.dispatchEvent(new Event("phonwa-user"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    router.replace("/");
  }

  const initial = (name || user?.email || "P").slice(0, 1).toUpperCase();

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Your account details for this Phonwa workspace." />

      <Card className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink font-ui text-sm font-semibold text-lilac">
            {initial}
          </div>
          <div>
            <p className="font-ui text-base font-semibold tracking-tight">{name.trim() || user?.email || "—"}</p>
            <p className="text-sm text-muted">{user?.email || "—"}</p>
          </div>
        </div>

        <form className="space-y-3" onSubmit={save}>
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <Label>Email</Label>
            <Input value={user?.email || ""} readOnly className="bg-paper text-muted" />
          </div>
          <div>
            <Label>Organisation</Label>
            <Input value={user?.organisation_name || ""} readOnly className="bg-paper text-muted" />
          </div>
          {message ? <p className="text-sm text-pine">{message}</p> : null}
          {error ? <p className="text-sm text-coral">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save name"}
            </Button>
            <Button type="button" variant="outline" onClick={logout}>
              Log out
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
