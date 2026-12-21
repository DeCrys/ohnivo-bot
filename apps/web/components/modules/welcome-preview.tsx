"use client";

import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Hash, Monitor, Smartphone } from "lucide-react";
import {
  buildWelcomePayload,
  type WelcomeMessageKind,
  type WelcomeModuleConfig,
} from "@ohnivo/shared";
import { Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const PREVIEW_USER_ID = "preview-user";

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*\n]+\*\*|_[^_\n]+_)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={`${match.index}-b`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      nodes.push(<em key={`${match.index}-i`}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function renderDiscordText(text: string, sampleName: string): ReactNode {
  const parts = text.split(/(<@!?[\w-]+>)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (/^<@!?[\w-]+>$/.test(part)) {
          return (
            <span
              key={index}
              className="rounded-control bg-spark-500/20 px-1 py-0.5 font-medium text-spark-200"
            >
              @{sampleName}
            </span>
          );
        }
        return <span key={index}>{renderInline(part)}</span>;
      })}
    </>
  );
}

function hexFromInt(color: number | undefined): string {
  return `#${(color ?? 0x8b5cf6).toString(16).padStart(6, "0")}`;
}

interface WelcomePreviewProps {
  kind: Extract<WelcomeMessageKind, "join" | "leave" | "boost">;
  config: WelcomeModuleConfig;
  guildName: string;
  channelName?: string;
}

export function WelcomePreview({ kind, config, guildName, channelName }: WelcomePreviewProps) {
  const t = useTranslations("modules.welcome.preview");
  const locale = useLocale();
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const sampleName = t("sampleUser");

  const payload = buildWelcomePayload(
    locale,
    config,
    {
      mention: `<@${PREVIEW_USER_ID}>`,
      username: sampleName,
      serverName: guildName,
      memberCount: 128,
    },
    kind,
  );
  const embed = payload.embeds[0];
  const isPanel = kind === "join" && config.format === "panel";
  const thumbnailUrl =
    isPanel && embed?.thumbnail?.url && /^https:\/\//i.test(embed.thumbnail.url)
      ? embed.thumbnail.url
      : null;
  const imageUrl =
    kind === "join" && embed?.image?.url && /^https:\/\//i.test(embed.image.url)
      ? embed.image.url
      : null;

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] font-medium text-white">{t("title")}</p>
        <div
          role="group"
          aria-label={t("deviceAria")}
          className="inline-flex rounded-pill border border-white/[0.06] bg-white/[0.03] p-1"
        >
          <button
            type="button"
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
            className={cn(
              "focus-ring inline-flex min-h-[40px] items-center gap-1.5 rounded-pill px-3.5 text-[12px] transition-colors duration-150 motion-reduce:transition-none",
              device === "desktop"
                ? "bg-white/[0.08] text-white"
                : "text-chalk-400 hover:text-chalk",
            )}
          >
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            {t("desktop")}
          </button>
          <button
            type="button"
            aria-pressed={device === "mobile"}
            onClick={() => setDevice("mobile")}
            className={cn(
              "focus-ring inline-flex min-h-[40px] items-center gap-1.5 rounded-pill px-3.5 text-[12px] transition-colors duration-150 motion-reduce:transition-none",
              device === "mobile"
                ? "bg-white/[0.08] text-white"
                : "text-chalk-400 hover:text-chalk",
            )}
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            {t("mobile")}
          </button>
        </div>
      </div>

      <div
        className={cn(
          "mt-4",
          device === "mobile" ? "mx-auto max-w-[320px]" : "max-w-none",
        )}
      >
        <div className="rounded-inner border border-white/[0.06] bg-void p-4">
          <div className="mb-3 flex items-center gap-1.5 border-b border-white/[0.06] pb-2.5 text-[13px] text-chalk-400">
            <Hash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate text-chalk-300">{channelName || t("channelFallback")}</span>
          </div>

          <div className="flex gap-3">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-pill bg-gradient-to-br from-spark-400 to-spark-700 text-[14px] font-semibold text-white"
            >
              G
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-medium leading-none text-white">
                  {t("botName")}
                </span>
                <span className="rounded-pill bg-spark-500/20 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-spark-200">
                  {t("botBadge")}
                </span>
                <span className="text-[11px] leading-none text-chalk-500">
                  {t("today")} 12:34
                </span>
              </div>

              <div className="mt-2 space-y-2">
                {embed ? (
                  <div
                    className={cn(
                      "relative overflow-hidden rounded-inner border border-white/[0.06] py-3 pl-4 pr-3",
                      isPanel ? "bg-void-800" : "bg-white/[0.03]",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1"
                      style={{ backgroundColor: hexFromInt(embed.color) }}
                    />
                    <div className="flex gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {isPanel && embed.author ? (
                          <div className="flex items-center gap-1.5 text-[12px] font-medium text-chalk-400">
                            <span
                              aria-hidden="true"
                              className="grid h-4 w-4 shrink-0 place-items-center rounded-pill bg-spark-500 text-[9px] font-semibold leading-none text-white"
                            >
                              G
                            </span>
                            <span className="truncate">{embed.author.name}</span>
                          </div>
                        ) : null}
                        {embed.title ? (
                          <p className="text-[15px] font-semibold leading-snug text-white">
                            {renderDiscordText(embed.title, sampleName)}
                          </p>
                        ) : null}
                        {embed.description ? (
                          <div className="text-[14px] leading-[1.45] text-chalk-300">
                            {renderDiscordText(embed.description, sampleName)}
                          </div>
                        ) : null}
                      </div>
                      {thumbnailUrl ? (
                        <div
                          aria-hidden="true"
                          className="h-14 w-14 shrink-0 rounded-control border border-white/[0.06] bg-white/[0.04] bg-cover bg-center"
                          style={{ backgroundImage: `url("${thumbnailUrl}")` }}
                        />
                      ) : null}
                    </div>
                    {imageUrl ? (
                      <div
                        aria-hidden="true"
                        className="mt-3 aspect-[16/9] w-full rounded-control border border-white/[0.06] bg-white/[0.04] bg-cover bg-center"
                        style={{ backgroundImage: `url("${imageUrl}")` }}
                      />
                    ) : null}
                    {isPanel && embed.footer?.text ? (
                      <p className="mt-2.5 border-t border-white/[0.06] pt-2 text-[11px] leading-snug text-chalk-500">
                        {embed.footer.text}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap break-words text-[14px] leading-[1.45] text-chalk-300">
                    {renderDiscordText(payload.content, sampleName)}
                  </div>
                )}

                {kind === "join" && config.buttonSayHi ? (
                  <div>
                    <span
                      aria-hidden="true"
                      className="inline-flex min-h-[36px] items-center gap-2 rounded-control border border-white/[0.08] bg-white/[0.04] px-3.5 text-[13px] font-medium text-chalk"
                    >
                      {t("sayHi")}
                    </span>
                  </div>
                ) : null}

                {kind === "join" && config.reactions.length > 0 ? (
                  <div
                    className="flex flex-wrap gap-1.5"
                    aria-label={t("reactionsAria")}
                  >
                    {config.reactions.map((emoji, index) => (
                      <span
                        key={`${emoji}-${index}`}
                        className="inline-flex items-center gap-1 rounded-pill border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[13px] text-chalk-300"
                      >
                        <span>{emoji}</span>
                        <span className="text-[11px] text-chalk-500">1</span>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
