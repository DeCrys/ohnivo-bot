import { getTranslations } from "next-intl/server";
import { isDemoMode } from "@/lib/ai/service";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { generationAccess, getGenerationUsage } from "@/lib/usage-limits";
import { PromptForm } from "@/components/ai/prompt-form";
import { Alert } from "@/components/ui/primitives";
import { BackLink } from "@/components/ui/back-link";
import { PixelButton } from "@/components/ui/pixel-button";

export const dynamic = "force-dynamic";

export default async function RestyleServerPage({ params }: { params: { guildId: string } }) {
  const session = await requireUser();
  await assertGuildAccess(session.user.id, params.guildId);
  const t = await getTranslations("ai.restyle");
  const used = await getGenerationUsage(session.user.id);
  const quota = generationAccess(session.user, used);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <BackLink href={`/dashboard/${params.guildId}/ai`}>{t("back")}</BackLink>
      <div className="border-b border-wire pb-6">
        <h2 className="display text-[clamp(1.35rem,2.2vw,1.75rem)] leading-[1.12] text-chalk">
          {t("title")}
        </h2>
        <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-chalk-400">
          {t("subtitle")}
        </p>
      </div>

      {quota.planRequired ? (
        <Alert variant="warning" title={t("planRequired")}>
          <p>{t("planRequiredBody")}</p>
          <PixelButton href="/dashboard/billing" size="sm" className="mt-3">
            {t("viewPlans")}
          </PixelButton>
        </Alert>
      ) : null}

      <PromptForm guildId={params.guildId} quota={quota} demo={isDemoMode()} mode="restyle" />
    </div>
  );
}
