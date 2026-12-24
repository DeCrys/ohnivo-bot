"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

interface GuildPageHeaderProps {
  guildId: string;
  guildName: string;
}

function sectionImage(pathname: string, guildId: string): string | null {
  const path = pathname.replace(/\/+$/, "");
  const base = `/dashboard/${guildId}`;
  if (path === `${base}/ai`) return "/Gathos-ai-nastroje.png";
  if (path === `${base}/modules` || path.startsWith(`${base}/modules/`)) return "/Gathos-moduly.png";
  if (path === `${base}/server`) return "/Gathos-server.png";
  return null;
}

export function GuildPageHeader({ guildId, guildName }: GuildPageHeaderProps) {
  const pathname = usePathname();
  const aiT = useTranslations("ai.hub");
  const path = pathname.replace(/\/+$/, "");
  const isOverview = path === `/dashboard/${guildId}`;
  const isAiHub = path === `/dashboard/${guildId}/ai`;
  const image = sectionImage(pathname, guildId);

  // The guild overview carries its own hero card with the server name as h1.
  if (isOverview) return null;

  return (
    <header className="mb-5 flex items-center gap-4 border-b border-wire pb-3">
      {image ? (
        <Image
          src={image}
          alt=""
          width={160}
          height={160}
          priority
          aria-hidden="true"
          className="pointer-events-none h-14 w-14 shrink-0 select-none object-contain sm:h-16 sm:w-16"
        />
      ) : null}
      <div className="min-w-0 flex-1">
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
        ) : (
          <h1 className="display truncate text-[clamp(1.35rem,2.2vw,1.75rem)] leading-tight text-chalk">
            {guildName}
          </h1>
        )}
      </div>
    </header>
  );
}