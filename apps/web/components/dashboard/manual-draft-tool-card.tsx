"use client";

import { Blocks } from "lucide-react";
import { useTranslations } from "next-intl";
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
    <button
      type="button"
      onClick={start}
      disabled={pending}
      aria-busy={pending}
      className="surface focus-ring h-full w-full p-6 text-left transition-colors hover:border-wire-strong disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none"
    >
      <span className="flex items-center justify-between">
        <Blocks className="h-4 w-4 text-spark-300" aria-hidden="true" />
      </span>
      <span className="mt-5 block text-[15px] font-medium text-white">{title}</span>
      <span
        className={`mt-2 block text-[13px] leading-relaxed text-chalk-400 ${
          pending ? "hidden" : "line-clamp-2"
        }`}
      >
        {body}
      </span>
      {pending ? (
        <span className="mt-2 block text-[13px] leading-relaxed text-spark-300" role="status">
          {t("creating")}
        </span>
      ) : null}
      {failed ? (
        <span className="mt-2 block text-[13px] leading-relaxed text-red-200" role="alert">
          {t("createFailed")}
        </span>
      ) : null}
    </button>
  );
}
