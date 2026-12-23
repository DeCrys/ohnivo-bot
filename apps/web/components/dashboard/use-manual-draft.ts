"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { blueprintEditorHref, createManualDraft } from "@/lib/manual-draft";

export function useManualDraft(guildId: string) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function start() {
    if (pending) return;
    setPending(true);
    setFailed(false);
    const blueprintId = await createManualDraft(guildId);
    if (!blueprintId) {
      setFailed(true);
      setPending(false);
      return;
    }
    router.push(blueprintEditorHref(guildId, blueprintId));
  }

  return { start, pending, failed };
}
