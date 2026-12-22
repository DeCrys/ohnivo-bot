"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RefreshGuildsButton({
  label,
  doneLabel,
  failedLabel,
}: {
  label: string;
  doneLabel: string;
  failedLabel?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "done" | "error">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleReset() {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setStatus("idle"), 4000);
  }

  function refresh() {
    startTransition(async () => {
      try {
        const response = await fetch("/api/guilds/refresh", { method: "POST" });
        if (!response.ok) throw new Error("refresh failed");
        setStatus("done");
        router.refresh();
      } catch {
        setStatus("error");
      } finally {
        scheduleReset();
      }
    });
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={refresh}
      disabled={pending}
      aria-live="polite"
    >
      <RefreshCw
        className={pending ? "h-3.5 w-3.5 animate-spin motion-reduce:animate-none" : "h-3.5 w-3.5"}
        aria-hidden="true"
      />
      {status === "done" ? doneLabel : status === "error" && failedLabel ? failedLabel : label}
    </Button>
  );
}
