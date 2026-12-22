"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * When the user leaves the tab to install the bot in Discord and comes back,
 * re-check presence through the API and refresh the server page so the install
 * guide can turn into the builder entry without a manual reload.
 */
export function BotPresenceReturnRefresh({ guildId }: { guildId: string }) {
  const router = useRouter();
  const awayRef = useRef(false);
  const checkingRef = useRef(false);

  useEffect(() => {
    let disposed = false;

    async function refreshPresence() {
      if (checkingRef.current) return;
      checkingRef.current = true;
      try {
        await fetch(`/api/guilds/${guildId}/presence`, { method: "POST" });
      } catch {
        // Network failure: router.refresh() still asks the server to re-check.
      } finally {
        checkingRef.current = false;
        if (!disposed) router.refresh();
      }
    }

    function refreshAfterAway() {
      if (!awayRef.current) return;
      awayRef.current = false;
      void refreshPresence();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        awayRef.current = true;
        return;
      }
      refreshAfterAway();
    }

    function handleBlur() {
      awayRef.current = true;
    }

    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        awayRef.current = true;
        refreshAfterAway();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", refreshAfterAway);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", refreshAfterAway);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [guildId, router]);

  return null;
}
