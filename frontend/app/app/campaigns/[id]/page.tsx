"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/** Agent script editing moved to /app/agents/[id]. */
export default function CampaignEditorRedirectPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  useEffect(() => {
    if (params.id) router.replace(`/app/agents/${params.id}`);
  }, [params.id, router]);

  return <p className="text-sm text-muted">Opening agent editor…</p>;
}
