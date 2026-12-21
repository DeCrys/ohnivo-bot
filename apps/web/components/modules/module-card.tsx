"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  PartyPopper,
  ShieldCheck,
  SmilePlus,
  Ticket,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { MODULE_DEFINITIONS, type ModuleKey } from "@ohnivo/shared";
import { Badge, Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { moduleErrorKey } from "./module-errors";
import { ModuleSwitch } from "./module-switch";

const MODULE_ICONS: Record<ModuleKey, LucideIcon> = {
  welcome: PartyPopper,
  moderation: ShieldCheck,
  tickets: Ticket,
  reaction_roles: SmilePlus,
  levels: TrendingUp,
};

interface ModuleCardProps {
  guildId: string;
  moduleKey: ModuleKey;
  enabled: boolean;
  config: unknown;
}

export function ModuleCard({ guildId, moduleKey, enabled, config }: ModuleCardProps) {
  const t = useTranslations("modules");
  const router = useRouter();
  const [currentEnabled, setCurrentEnabled] = useState(enabled);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const available = MODULE_DEFINITIONS[moduleKey].available;
  const Icon = MODULE_ICONS[moduleKey];
  const title = t(`items.${moduleKey}.title`);

  useEffect(() => {
    setCurrentEnabled(enabled);
  }, [enabled]);

  async function handleToggle(next: boolean) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/guilds/${guildId}/modules/${moduleKey}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next, config }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: { code?: string; detail?: { reason?: string } };
      } | null;
      if (!response.ok) {
        const key = moduleErrorKey(data?.error?.code, data?.error?.detail?.reason);
        setError(
          key === "channel_required" || key === "rule_required"
            ? t("toggleNeedsSetup")
            : t(`errors.${key}`),
        );
        return;
      }
      setCurrentEnabled(next);
      router.refresh();
    } catch {
      setError(t("errors.unknown"));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className={cn("flex h-full flex-col p-5 sm:p-6", !available && "opacity-80")}>
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-inner border border-white/[0.08] bg-void-900/75">
          <Icon className="h-4 w-4 text-spark-300" aria-hidden="true" />
        </span>
        {available ? (
          <Badge variant={currentEnabled ? "success" : "default"}>
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-pill",
                currentEnabled ? "bg-spark-300" : "bg-wire-strong",
              )}
              aria-hidden="true"
            />
            {currentEnabled ? t("enabled") : t("disabled")}
          </Badge>
        ) : (
          <Badge variant="soon">{t("planned")}</Badge>
        )}
      </div>

      <h3 className="mt-4 text-[17px] font-medium leading-snug text-white">{title}</h3>
      <p className="mt-2 flex-1 text-[14px] leading-relaxed text-chalk-400">
        {t(`items.${moduleKey}.body`)}
      </p>

      {available ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-wire pt-3">
          <ModuleSwitch
            checked={currentEnabled}
            onChange={(next) => void handleToggle(next)}
            disabled={pending}
            label={t("toggleAria", { name: title })}
          />
          <Link
            href={`/dashboard/${guildId}/modules/${moduleKey}`}
            className="focus-ring inline-flex min-h-[44px] items-center gap-1 rounded-control text-[13px] font-medium text-spark-200 transition-colors hover:text-white motion-reduce:transition-none"
          >
            {t("configure")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 text-[12px] leading-relaxed text-amber-200" role="alert">
          {error}
        </p>
      ) : null}
    </Card>
  );
}
