import { getTranslations } from "next-intl/server";
import { MODULE_KEYS } from "@ohnivo/shared";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { loadGuildModules } from "@/lib/modules";
import { ModuleCard } from "@/components/modules/module-card";
import { Alert, Badge } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function ModulesPage({ params }: { params: { guildId: string } }) {
  const session = await requireUser();
  await assertGuildAccess(session.user.id, params.guildId);
  const t = await getTranslations("modules");
  const { ready, modules } = await loadGuildModules(params.guildId);

  return (
    <div className="space-y-5">
      <section className="surface p-6 sm:p-8">
        <p className="mono-label flex items-center gap-2.5">
          <span className="h-1.5 w-1.5 rounded-pill bg-spark-300" aria-hidden="true" />
          <span>{t("eyebrow")}</span>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h2 className="display text-[clamp(1.25rem,2.4vw,1.75rem)] leading-tight">{t("title")}</h2>
          <Badge variant="success">{t("free")}</Badge>
        </div>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-[1.55] text-chalk-400">
          {t("subtitle")}
        </p>
      </section>

      {!ready ? <Alert variant="warning">{t("errors.not_ready")}</Alert> : null}

      <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {MODULE_KEYS.map((key) => (
          <ModuleCard
            key={key}
            guildId={params.guildId}
            moduleKey={key}
            enabled={modules[key].enabled}
            config={modules[key].config}
          />
        ))}
      </section>
    </div>
  );
}
