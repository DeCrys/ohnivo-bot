import { getTranslations } from "next-intl/server";
import { CreativeStudio } from "@/components/ai/creative-studio";
import { BackLink } from "@/components/ui/back-link";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { getCreditBalance } from "@/lib/credits";

export const dynamic = "force-dynamic";

export default async function CreativeStudioPage({
  params,
}: {
  params: { guildId: string };
}) {
  const session = await requireUser();
  await assertGuildAccess(session.user.id, params.guildId);
  const balance = await getCreditBalance(session.user.id);
  const t = await getTranslations("ai.creative");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <BackLink href={`/dashboard/${params.guildId}/ai`}>{t("back")}</BackLink>
      <div className="border-b border-wire pb-6">
        <h2 className="text-[clamp(1.35rem,2.2vw,1.75rem)] font-medium leading-[1.12] text-white">
          {t("title")}
        </h2>
        <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-chalk-400">
          {t("subtitle")}
        </p>
      </div>
      <CreativeStudio guildId={params.guildId} initialBalance={balance} />
    </div>
  );
}
