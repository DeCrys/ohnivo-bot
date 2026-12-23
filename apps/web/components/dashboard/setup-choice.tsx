"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, Blocks, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PixelButton } from "@/components/ui/pixel-button";
import { Alert, Badge, Card } from "@/components/ui/primitives";
import { useManualDraft } from "./use-manual-draft";

export function SetupChoice({ guildId }: { guildId: string }) {
  const t = useTranslations("dashboard.setup");
  const { start: startManual, pending, failed } = useManualDraft(guildId);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-inner bg-spark-500/10">
              <Sparkles className="h-4 w-4 text-spark-300" aria-hidden="true" />
            </span>
            <Badge variant="success">{t("withPlan")}</Badge>
          </div>
          <h2 className="display mt-7 text-[20px] leading-snug text-white">{t("aiTitle")}</h2>
          <p className="mt-3 max-w-[46ch] flex-1 text-[15px] leading-[1.55] text-chalk-400">
            {t("aiBody")}
          </p>
          <PixelButton
            href={`/dashboard/${guildId}/ai/new`}
            size="lg"
            className="mt-8 w-full"
          >
            {t("aiCta")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </PixelButton>
        </Card>

        <Card className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-inner bg-white/[0.04]">
              <Blocks className="h-4 w-4 text-chalk-300" aria-hidden="true" />
            </span>
            <Badge>{t("free")}</Badge>
          </div>
          <h2 className="display mt-7 text-[20px] leading-snug text-white">{t("manualTitle")}</h2>
          <p className="mt-3 max-w-[46ch] flex-1 text-[15px] leading-[1.55] text-chalk-400">
            {t("manualBody")}
          </p>
          <Button
            variant="secondary"
            size="lg"
            className="mt-8 w-full"
            onClick={startManual}
            disabled={pending}
          >
            {pending ? t("creating") : t("manualCta")}
            {!pending ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
          </Button>
        </Card>
      </div>

      {failed ? <Alert variant="danger">{t("createFailed")}</Alert> : null}
      <p className="text-[13px] leading-relaxed text-chalk-500">{t("note")}</p>
    </div>
  );
}
