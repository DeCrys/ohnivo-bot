import { getTranslations } from "next-intl/server";
import { Blocks } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { Badge } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function ModulesPage({ params }: { params: { guildId: string } }) {
  const session = await requireUser();
  await assertGuildAccess(session.user.id, params.guildId);
  const t = await getTranslations("dashboard.guild");
  const tc = await getTranslations("common");

  return (
    <div className="panel flex flex-col items-center px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-inner bg-spark-500/10">
        <Blocks className="h-5 w-5 text-spark-300" aria-hidden="true" />
      </span>
      <h2 className="display mt-4 text-xl leading-tight text-chalk">{t("modulesSoon")}</h2>
      <Badge variant="soon" className="mt-4">
        {tc("comingSoon")}
      </Badge>
    </div>
  );
}
