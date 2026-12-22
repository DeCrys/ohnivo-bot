"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import {
  Download,
  ExternalLink,
  Hammer,
  Hash,
  LayoutDashboard,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import type { ServerCardData } from "@/lib/server-list";
import { buttonClasses } from "@/components/ui/button";
import { PixelButton } from "@/components/ui/pixel-button";
import { cn } from "@/lib/utils";

function iconUrlAtSize(url: string | null, size: number): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "cdn.discordapp.com") {
      parsed.searchParams.set("size", String(size));
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

export function GuildCard({ server }: { server: ServerCardData }) {
  const t = useTranslations("dashboard");
  const format = useFormatter();

  const actionLabel = server.botPresent ? t("newServer") : t("setup.installBot");
  const iconUrl = iconUrlAtSize(server.iconUrl, 512);
  const artworkUrl = server.bannerUrl ?? iconUrl;
  const initial = Array.from(server.name.trim())[0]?.toLocaleUpperCase() ?? "?";
  const lastBuildValue = server.lastBuildAt
    ? format.dateTime(new Date(server.lastBuildAt), {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : t("lastBuildNone");
  const stats = [
    {
      key: "members",
      icon: Users,
      label: t("statsMembers"),
      value: server.members === null ? null : format.number(server.members),
    },
    {
      key: "channels",
      icon: Hash,
      label: t("statsChannels"),
      value: server.channels === null ? null : format.number(server.channels),
    },
    {
      key: "roles",
      icon: Shield,
      label: t("statsRoles"),
      value: server.roles === null ? null : format.number(server.roles),
    },
    {
      key: "lastBuild",
      icon: Hammer,
      label: t("statsLastBuild"),
      value: lastBuildValue,
    },
  ];
  const iconButtonClass = buttonClasses("secondary", "sm", "w-10 shrink-0 px-0");

  return (
    <article className="server-card relative flex flex-col sm:min-h-[180px] sm:flex-row">
      <div
        className="server-art-frame relative h-44 w-full shrink-0 overflow-hidden sm:h-auto sm:w-[240px]"
        aria-hidden="true"
      >
        <div className="server-art-zoom absolute inset-0">
          {artworkUrl ? (
            <div className="server-art-fade absolute inset-0 sm:[-webkit-mask-image:linear-gradient(to_right,#000_75%,transparent_100%)] sm:[mask-image:linear-gradient(to_right,#000_75%,transparent_100%)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={artworkUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-[50%_20%]"
              />
            </div>
          ) : (
            <>
              <div className="server-art-fade absolute inset-0 bg-gradient-to-br from-spark-500/45 via-void-800 to-void-900 sm:[-webkit-mask-image:linear-gradient(to_right,#000_75%,transparent_100%)] sm:[mask-image:linear-gradient(to_right,#000_75%,transparent_100%)]" />
              <span className="absolute inset-0 flex items-center justify-center text-[56px] font-semibold leading-none text-white/80">
                {initial}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col justify-center gap-3 p-4 sm:px-5 sm:py-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 lg:flex-nowrap">
          <div className="min-w-0 flex-1 basis-full lg:basis-0">
            <h3
              title={server.name}
              className="line-clamp-2 break-words text-[18px] font-semibold leading-[1.25] tracking-display text-white"
            >
              {server.name}
            </h3>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-none text-chalk-400">
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-pill ring-4",
                  server.botPresent
                    ? "bg-status-online ring-status-online/15"
                    : "bg-status-offline ring-status-offline/15",
                )}
                aria-hidden="true"
              />
              <span>{server.botPresent ? t("installed") : t("notInstalled")}</span>
            </p>
          </div>

          <div className="relative z-20 flex w-full flex-wrap items-center gap-1.5 sm:gap-2 lg:w-auto lg:shrink-0 lg:flex-nowrap">
            <PixelButton
              href={`/dashboard/new/${server.id}`}
              color={server.botPresent ? "var(--pixel-build)" : "var(--pixel-install)"}
              className="flex-1 whitespace-nowrap sm:flex-none"
            >
              {server.botPresent ? (
                <Sparkles className="hidden h-4 w-4 lg:block" aria-hidden="true" />
              ) : (
                <Download className="hidden h-4 w-4 lg:block" aria-hidden="true" />
              )}
              {actionLabel}
            </PixelButton>

            <Link
              href={`/dashboard/${server.id}`}
              className={buttonClasses("secondary", "sm", "whitespace-nowrap")}
            >
              <LayoutDashboard className="hidden h-4 w-4 lg:block" aria-hidden="true" />
              {t("openPanel")}
            </Link>

            <a
              href={`https://discord.com/channels/${server.id}`}
              target="_blank"
              rel="noreferrer"
              aria-label={t("openInDiscord")}
              title={t("openInDiscord")}
              className={iconButtonClass}
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="border-t border-wire" aria-hidden="true" />

        {server.botPresent ? (
          <dl className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13px] leading-none sm:gap-x-6 sm:gap-y-2">
            {stats.map((stat) => {
              const Icon = stat.icon;
              const missing = stat.value === null;
              return (
                <div key={stat.key} className="flex min-w-0 items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-chalk-500" aria-hidden="true" />
                  <dt className="shrink-0 font-semibold text-white">{stat.label}</dt>
                  <dd
                    className={cn(
                      "truncate tabular-nums",
                      missing ? "text-chalk-500" : "text-chalk-400",
                    )}
                    title={missing ? t("statsUnavailable") : undefined}
                  >
                    {missing ? "—" : stat.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="text-[13px] leading-relaxed text-chalk-400">{t("botStatsHint")}</p>
        )}
      </div>

      <Link
        href={`/dashboard/${server.id}`}
        aria-label={t("openPanel")}
        className="focus-ring absolute inset-0 z-10 rounded-tile"
      />
    </article>
  );
}
