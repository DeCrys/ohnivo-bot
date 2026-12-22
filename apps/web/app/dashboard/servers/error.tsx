"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ServersError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("dashboard");
  const tc = useTranslations("common");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="pad py-10 lg:py-14">
      <div className="panel flex flex-col items-center gap-4 px-6 py-14 text-center">
        <AlertTriangle className="h-6 w-6 text-status-offline" aria-hidden="true" />
        <div>
          <h2 className="text-[18px] font-semibold tracking-display text-white">
            {t("loadErrorTitle")}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-chalk-400">
            {t("loadErrorBody")}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={reset}>
          {tc("retry")}
        </Button>
      </div>
    </div>
  );
}
