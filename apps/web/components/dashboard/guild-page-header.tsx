"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

interface GuildPageHeaderProps {
  guildId: string;
  guildName: string;
}

export function GuildPageHeader({ guildId, guildName }: GuildPageHeaderProps) {
  const pathname = usePathname();
  const aiT = useTranslations("ai.hub");
  const isAiHub = pathname.replace(/\/+$/, "") === `/dashboard/${guildId}/ai`;

  return (
    <header className="mb-5 border-b border-wire pb-3">
      {isAiHub ? (
        <div>
          <p className="mono-label flex items-center gap-3">
            <span className="h-1.5 w-1.5 rounded-pill bg-spark-300" aria-hidden="true" />
            <span className="text-chalk-500">02</span>
            <span>{aiT("toolsEyebrow")}</span>
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="display whitespace-nowrap text-[clamp(1.35rem,2.2vw,1.75rem)] leading-[1.12]">
              {aiT("title")}
            </h1>
            <p className="basis-full text-[14px] leading-relaxed text-chalk-400 lg:min-w-[220px] lg:flex-1 lg:basis-auto">
              {aiT("subtitle")}
            </p>
          </div>
        </div>
      ) : null}
      {!isAiHub ? (
        <h1 className="display truncate text-[clamp(1.35rem,2.2vw,1.75rem)] leading-tight text-chalk">
          {guildName}
        </h1>
      ) : null}
    </header>
  );
}
