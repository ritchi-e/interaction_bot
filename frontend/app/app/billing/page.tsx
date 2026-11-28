"use client";

import { useEffect, useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui";
import { addCredits, formatCredits, readCredits } from "@/lib/credits";

const PACKS = [
  { credits: 500, label: "Starter", price: "₹499" },
  { credits: 2000, label: "Growth", price: "₹1,799" },
  { credits: 10000, label: "Scale", price: "₹7,999" },
];

export default function BillingPage() {
  const [credits, setCredits] = useState(500);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const sync = () => setCredits(readCredits());
    sync();
    window.addEventListener("phonwa-credits", sync);
    return () => window.removeEventListener("phonwa-credits", sync);
  }, []);

  function buy(amount: number, label: string) {
    addCredits(amount);
    setMessage(`Added ${formatCredits(amount)} credits (${label}). Payment gateway can plug in here later.`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing"
        description="Credits power outbound minutes and voice usage across your workspace."
      />

      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Available credits</p>
          <p className="mt-2 font-ui text-4xl font-medium tracking-tight">{formatCredits(credits)}</p>
        </div>
        <Button type="button" onClick={() => buy(500, "Quick top-up")}>
          Add credits
        </Button>
      </Card>

      {message ? <p className="text-sm text-pine">{message}</p> : null}

      <div className="grid gap-3 md:grid-cols-3">
        {PACKS.map((pack) => (
          <Card key={pack.label} className="flex flex-col">
            <p className="font-ui text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{pack.label}</p>
            <p className="mt-2 font-ui text-2xl font-semibold tracking-tight">{formatCredits(pack.credits)}</p>
            <p className="mt-1 text-sm text-muted">credits · {pack.price}</p>
            <Button type="button" className="mt-4" variant="outline" onClick={() => buy(pack.credits, pack.label)}>
              Add {formatCredits(pack.credits)} credits
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
