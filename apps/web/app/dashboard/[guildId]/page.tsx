import { MODULE_KEYS } from "@ohnivo/shared";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { getCreditBalance } from "@/lib/credits";
import { getBotInviteUrl, guildIconUrl } from "@/lib/discord";
import { getServiceClient } from "@/lib/supabase/service";
import { loadGuildModules } from "@/lib/modules";
import type { ApplyJobRow, BlueprintRow } from "@/lib/types";
import { GuildOverview } from "@/components/dashboard/guild-overview";

export const dynamic = "force-dynamic";

export default async function GuildHomePage({ params }: { params: { guildId: string } }) {
  const session = await requireUser();
  const access = await assertGuildAccess(session.user.id, params.guildId);
  const service = getServiceClient();

  const [balance, modulesResult, blueprintsResult, jobsResult] = await Promise.all([
    getCreditBalance(session.user.id),
    loadGuildModules(access.guild.id),
    service
      .from("blueprints")
      .select("*")
      .eq("guild_id", access.guild.id)
      .eq("user_id", session.user.id)
      .order("updated_at", { ascending: false })
      .limit(5),
    service
      .from("apply_jobs")
      .select("*")
      .eq("guild_id", access.guild.id)
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const blueprints = (blueprintsResult.data ?? []) as BlueprintRow[];
  const jobs = (jobsResult.data ?? []) as ApplyJobRow[];
  const activeModuleCount = MODULE_KEYS.filter(
    (key) => modulesResult.modules[key].enabled,
  ).length;

  return (
    <GuildOverview
      guildId={access.guild.id}
      guildName={access.guild.name}
      guildIconUrl={guildIconUrl(access.guild.id, access.guild.icon, 128)}
      botPresent={access.guild.bot_present}
      inviteUrl={getBotInviteUrl(access.guild.id)}
      plan={session.user.plan}
      planRenewsAt={session.user.plan_renews_at}
      planSource={session.user.plan_source}
      balance={balance}
      modulesReady={modulesResult.ready}
      activeModuleCount={activeModuleCount}
      blueprints={blueprints}
      jobs={jobs}
    />
  );
}
