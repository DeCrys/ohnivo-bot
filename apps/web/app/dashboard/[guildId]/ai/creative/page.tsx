import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { CreativeStudio } from "@/components/ai/creative-studio";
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
      <Link
        href={`/dashboard/${params.guildId}/ai`}
        className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-control text-[13px] text-chalk-500 transition-colors hover:text-chalk motion-reduce:transition-none"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        {t("back")}
      </Link>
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
