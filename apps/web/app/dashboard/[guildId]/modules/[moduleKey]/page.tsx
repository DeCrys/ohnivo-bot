import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { MODULE_DEFINITIONS, isModuleKey } from "@ohnivo/shared";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { fetchGuildTextChannels, type GuildTextChannel } from "@/lib/discord-channels";
import { fetchGuildRoles, type GuildRole } from "@/lib/discord-roles";
import { loadGuildModule } from "@/lib/modules";
import { ModerationSettingsForm } from "@/components/modules/moderation-settings-form";
import { WelcomeSettingsForm } from "@/components/modules/welcome-settings-form";
import { BackLink } from "@/components/ui/back-link";
import { Alert } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function ModuleDetailPage({
  params,
}: {
  params: { guildId: string; moduleKey: string };
}) {
  const session = await requireUser();
  const access = await assertGuildAccess(session.user.id, params.guildId);
  const moduleKey = params.moduleKey;
  if (!isModuleKey(moduleKey)) notFound();
  if (!MODULE_DEFINITIONS[moduleKey].available) {
    redirect(`/dashboard/${params.guildId}/modules`);
  }
  if (moduleKey !== "welcome" && moduleKey !== "moderation") notFound();

  const t = await getTranslations("modules");
  const welcomeState = moduleKey === "welcome" ? await loadGuildModule(params.guildId, "welcome") : null;
  const moderationState =
    moduleKey === "moderation" ? await loadGuildModule(params.guildId, "moderation") : null;

  let channels: GuildTextChannel[] = [];
  let channelsError = false;
  try {
    channels = await fetchGuildTextChannels(params.guildId);
  } catch {
    channelsError = true;
  }

  let roles: GuildRole[] = [];
  let rolesError = false;
  try {
    roles = await fetchGuildRoles(params.guildId);
  } catch {
    rolesError = true;
  }

  const lead = moduleKey === "welcome" ? t("welcome.lead") : t("moderation.lead");
  const notReady = <Alert variant="warning">{t("errors.not_ready")}</Alert>;

  return (
    <div className="space-y-5">
      <BackLink href={`/dashboard/${params.guildId}/modules`}>{t("back")}</BackLink>

      <div>
        <h2 className="display text-[clamp(1.2rem,2.2vw,1.6rem)] leading-tight text-chalk">
          {t(`items.${moduleKey}.title`)}
        </h2>
        <p className="mt-2 max-w-[60ch] text-[14px] leading-relaxed text-chalk-400">{lead}</p>
      </div>

      {moduleKey === "welcome" && welcomeState ? (
        welcomeState.ready ? (
          <WelcomeSettingsForm
            guildId={params.guildId}
            guildName={access.guild.name}
            initialEnabled={welcomeState.enabled}
            initialConfig={welcomeState.config}
            channels={channels}
            channelsError={channelsError}
            roles={roles}
            rolesError={rolesError}
          />
        ) : (
          notReady
        )
      ) : null}

      {moduleKey === "moderation" && moderationState ? (
        moderationState.ready ? (
          <ModerationSettingsForm
            guildId={params.guildId}
            initialEnabled={moderationState.enabled}
            initialConfig={moderationState.config}
            channels={channels}
            channelsError={channelsError}
            roles={roles}
            rolesError={rolesError}
          />
        ) : (
          notReady
        )
      ) : null}
    </div>
  );
}
