"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Hash, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import {
  detectModerationViolation,
  type ModerationModuleConfig,
} from "@ohnivo/shared";
import { Badge, Card } from "@/components/ui/primitives";
import { Label, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";

interface ModerationPreviewProps {
  config: ModerationModuleConfig;
  logChannelName: string;
}

function ActionChip({
  children,
  muted,
}: {
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill border px-2.5 py-1 text-[12px] leading-none",
        muted
          ? "border-white/[0.06] bg-white/[0.02] text-chalk-500"
          : "border-white/[0.08] bg-white/[0.04] text-chalk-300",
      )}
    >
      {children}
    </span>
  );
}

export function ModerationPreview({ config, logChannelName }: ModerationPreviewProps) {
  const t = useTranslations("modules.moderation");
  const [testText, setTestText] = useState(() => t("preview.sampleMessage"));

  const violation = detectModerationViolation(testText, config);
  const sampleMessage = testText.trim() ? testText : "—";
  const channelLabel = logChannelName || t("preview.channelFallback");

  return (
    <Card className="p-5 sm:p-6">
      <p className="text-[15px] font-medium text-white">{t("preview.title")}</p>

      <div className="mt-4">
        <Label htmlFor="moderation-preview-message">{t("preview.testLabel")}</Label>
        <Textarea
          id="moderation-preview-message"
          rows={3}
          maxLength={2000}
          value={testText}
          onChange={(event) => setTestText(event.target.value)}
          placeholder={t("preview.testPlaceholder")}
        />
        <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
          {t("preview.testHint")}
        </p>
      </div>

      <div className="mt-4" aria-live="polite">
        {violation ? (
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="danger">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              {t(`rules.${violation.rule}`)}
            </Badge>
            <span className="text-[13px] leading-relaxed text-red-200">
              {t("preview.blocked")}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[13px] leading-relaxed text-spark-200">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t("preview.clean")}</span>
          </div>
        )}
      </div>

      <div className="mt-4 rounded-inner border border-white/[0.06] bg-void p-4">
        <div className="mb-3 flex items-center gap-1.5 border-b border-white/[0.06] pb-2.5 text-[13px] text-chalk-400">
          <Hash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate text-chalk-300">{channelLabel}</span>
        </div>

        <div className="flex gap-3">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-pill bg-gradient-to-br from-spark-400 to-spark-700 text-[14px] font-semibold text-white"
          >
            N
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-medium leading-none text-white">
                {t("preview.sampleUser")}
              </span>
              <span className="text-[11px] leading-none text-chalk-500">
                {t("preview.today")} 12:34
              </span>
            </div>
            <div
              className={cn(
                "mt-2 whitespace-pre-wrap break-words rounded-inner border px-3 py-2 text-[14px] leading-[1.45]",
                violation
                  ? "border-red-400/20 bg-red-400/[0.06] text-chalk-400"
                  : "border-transparent text-chalk-300",
              )}
            >
              <span className={cn(violation && "line-through decoration-red-300/70")}>
                {sampleMessage}
              </span>
              {violation ? (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-red-200">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("preview.deleted")}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-inner border border-white/[0.06] bg-white/[0.02] p-4">
        <p className="text-[13px] font-medium text-white">{t("preview.whatHappens")}</p>
        {violation ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <ActionChip>{t("preview.actionDelete")}</ActionChip>
            {config.timeoutSeconds > 0 ? (
              <ActionChip>
                {t("preview.actionTimeout", {
                  duration: t(`timeoutOptions.timeout${config.timeoutSeconds}`),
                })}
              </ActionChip>
            ) : null}
            {config.notifyUser ? <ActionChip>{t("preview.actionDm")}</ActionChip> : null}
            {config.logChannelId ? (
              <>
                <ActionChip>{t("preview.actionLog")}</ActionChip>
                <ActionChip>
                  <Hash className="h-3 w-3" aria-hidden="true" />
                  {channelLabel}
                </ActionChip>
              </>
            ) : (
              <ActionChip muted>{t("preview.actionNoLog")}</ActionChip>
            )}
          </div>
        ) : (
          <p className="mt-1.5 text-[13px] leading-relaxed text-chalk-400">
            {t("preview.nothingHappens")}
          </p>
        )}
      </div>
    </Card>
  );
}
