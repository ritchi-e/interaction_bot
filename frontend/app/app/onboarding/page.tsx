"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Setup lives inside Agent Studio now. */
export default function OnboardingRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/app/agents/studio?tab=setup");
  }, [router]);
  return <p className="text-sm text-muted">Opening workspace setup in Agent Studio…</p>;
}
