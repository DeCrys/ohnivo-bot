import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { guildIconUrl } from "@/lib/discord";
import { GuildSidebar } from "@/components/dashboard/guild-sidebar";
import { GuildPageHeader } from "@/components/dashboard/guild-page-header";

export const dynamic = "force-dynamic";

export default async function GuildLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { guildId: string };
}) {
  const session = await requireUser();
  let access;
  try {
    access = await assertGuildAccess(session.user.id, params.guildId);
  } catch {
    redirect("/dashboard/servers");
  }
  return (
    <div className="pad grid gap-8 py-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-8">
      <GuildSidebar
        guildId={access.guild.id}
        guildName={access.guild.name}
        guildIcon={guildIconUrl(access.guild.id, access.guild.icon, 64)}
        botPresent={access.guild.bot_present}
      />
      <div className="min-w-0">
        <GuildPageHeader
          guildId={access.guild.id}
          guildName={access.guild.name}
        />
        {children}
      </div>
    </div>
  );
}
