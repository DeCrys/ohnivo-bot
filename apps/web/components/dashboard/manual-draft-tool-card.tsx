"use client";

import { Blocks } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge, Spinner } from "@/components/ui/primitives";
import { useManualDraft } from "./use-manual-draft";

export function ManualDraftToolCard({
  guildId,
  title,
  body,
}: {
  guildId: string;
  title: string;
  body: string;
}) {
  const t = useTranslations("dashboard.setup");
  const { start, pending, failed } = useManualDraft(guildId);

  return (
    <div className="surface flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-inner border border-wire bg-void-800">
          <Blocks className="h-4 w-4 text-spark-300" aria-hidden="true" />
        </span>
        <Badge>{t("free")}</Badge>
      </div>
      <h3 className="mt-4 text-[15px] font-medium leading-snug text-white">{title}</h3>
      <p className="mt-2 flex-1 text-[13px] leading-relaxed text-chalk-400">{body}</p>
      {failed ? (
        <p className="mt-2 text-[12px] leading-relaxed text-red-200" role="alert">
          {t("createFailed")}
        </p>
      ) : null}
      <Button
        variant="secondary"
        size="sm"
        className="mt-4 w-full"
        onClick={start}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? (
          <>
            <Spinner className="h-3.5 w-3.5" aria-hidden="true" />
            {t("creating")}
          </>
        ) : (
          t("manualCta")
        )}
      </Button>
    </div>
  );
}
