import { getFormatter, getTranslations } from "next-intl/server";
import { ArrowRight, Clock } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getLastBuildDates, getManagedGuilds } from "@/lib/guilds";
import { getBotInviteUrl, guildBannerUrl, guildIconUrl } from "@/lib/discord";
import { getGuildDiscordSummaries } from "@/lib/discord-guild-summary";
import { latestPresenceCheck, type ServerCardData } from "@/lib/server-list";
import { ServersBrowser } from "@/components/dashboard/servers-browser";
import { RefreshGuildsButton } from "@/components/dashboard/refresh-guilds";
import { EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { PixelButton } from "@/components/ui/pixel-button";

export const dynamic = "force-dynamic";

export default async function ServersPage() {
  const session = await requireUser();
  const t = await getTranslations("dashboard");
  const format = await getFormatter();
  const guilds = await getManagedGuilds(session.user.id);
  const genericInvite = getBotInviteUrl();
  const guildIds = guilds.map((guild) => guild.id);
  const presentIds = guilds.filter((guild) => guild.bot_present).map((guild) => guild.id);

  const [lastBuilds, summaries] = await Promise.all([
    getLastBuildDates(guildIds),
    getGuildDiscordSummaries(presentIds),
  ]);

  const latestCheck = latestPresenceCheck(guilds.map((guild) => guild.bot_present_checked_at));
  const checkedLabel = latestCheck
    ? t("checkedAt", {
        time: format.relativeTime(new Date(latestCheck), new Date()),
      })
    : t("checkedNever");

  const servers: ServerCardData[] = guilds.map((guild) => {
    const summary = summaries[guild.id] ?? null;
    return {
      id: guild.id,
      name: guild.name,
      iconUrl: guildIconUrl(guild.id, guild.icon, 256),
      bannerUrl: guildBannerUrl(guild.id, summary?.banner ?? null, 512),
      botPresent: guild.bot_present,
      members: summary?.members ?? null,
      channels: summary?.channels ?? null,
      roles: summary?.roles ?? null,
      lastBuildAt: lastBuilds[guild.id] ?? null,
    };
  });

  return (
    <div>
      <PageHeader
        index="01"
        label={t("indexLabel")}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <RefreshGuildsButton
              label={t("refresh")}
              doneLabel={t("refreshDone")}
              failedLabel={t("refreshFailed")}
            />
            <p className="flex items-center gap-1.5 text-[12px] text-chalk-500">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {checkedLabel}
            </p>
          </div>
        }
      />

      {guilds.length === 0 ? (
        <div className="pad py-10 lg:py-14">
          <EmptyState
            title={t("emptyTitle")}
            body={t("emptyBody")}
            action={
              genericInvite ? (
                <PixelButton
                  href={genericInvite}
                  target="_blank"
                  rel="noreferrer"
                  color="var(--pixel-install)"
                  size="md"
                >
                  {t("addBot")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </PixelButton>
              ) : null
            }
          />
        </div>
      ) : (
        <div className="pad py-6 lg:py-8">
          <ServersBrowser servers={servers} />
        </div>
      )}
    </div>
  );
}
