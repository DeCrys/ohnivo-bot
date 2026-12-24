import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { progressCounts, type ApplyJobStatus } from "@ohnivo/shared";
import {
  ArrowRight,
  Blocks,
  Plus,
  RotateCcw,
  Server,
  Sparkles,
} from "lucide-react";
import type { ApplyJobRow, BlueprintRow, UserRow } from "@/lib/types";
import { Alert, Badge } from "@/components/ui/primitives";
import { PixelButton } from "@/components/ui/pixel-button";
import { buttonClasses } from "@/components/ui/button";
import { ManualDraftToolCard } from "@/components/dashboard/manual-draft-tool-card";
import { formatDate, formatDateTime } from "@/lib/utils";

const JOB_BADGE: Record<ApplyJobStatus, "success" | "danger" | "info" | "default"> = {
  queued: "default",
  running: "info",
  completed: "success",
  failed: "danger",
  cancelled: "default",
  rolled_back: "danger",
};

const JOB_DOT: Record<ApplyJobStatus, string> = {
  queued: "bg-chalk-500",
  running: "bg-ember-400",
  completed: "bg-status-online",
  failed: "bg-red-400",
  cancelled: "bg-red-400/60",
  rolled_back: "bg-red-400",
};

const JOB_BAR: Record<ApplyJobStatus, string> = {
  queued: "bg-chalk-500",
  running: "bg-ember-400",
  completed: "bg-status-online",
  failed: "bg-red-400/70",
  cancelled: "bg-red-400/50",
  rolled_back: "bg-red-400/70",
};

function jobPercent(job: ApplyJobRow): number {
  if (job.status === "completed") return 100;
  const counts = progressCounts(job.progress ?? []);
  if (counts.total === 0) return 0;
  return Math.round((counts.done / counts.total) * 100);
}

export interface GuildOverviewProps {
  guildId: string;
  guildName: string;
  guildIconUrl: string | null;
  botPresent: boolean;
  inviteUrl: string | null;
  plan: UserRow["plan"];
  planRenewsAt: string | null;
  planSource: UserRow["plan_source"];
  balance: number;
  modulesReady: boolean;
  activeModuleCount: number;
  blueprints: BlueprintRow[];
  jobs: ApplyJobRow[];
}

export async function GuildOverview({
  guildId,
  guildName,
  guildIconUrl,
  botPresent,
  inviteUrl,
  plan,
  planRenewsAt,
  planSource,
  balance,
  modulesReady,
  activeModuleCount,
  blueprints,
  jobs,
}: GuildOverviewProps) {
  const t = await getTranslations("dashboard");
  const tg = await getTranslations("dashboard.guild");
  const ta = await getTranslations("ai.apply");
  const tb = await getTranslations("ai.billing");
  const tm = await getTranslations("modules");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const number = new Intl.NumberFormat(locale);

  const latestJob = jobs[0];
  const olderJobs = jobs.slice(1);
  const latestPercent = latestJob ? jobPercent(latestJob) : 0;

  const planLabel = plan === "free" ? t("planFree") : plan;
  let planSub: string | null = null;
  if (plan === "free") {
    planSub = tb("noPlan");
  } else if (planSource === "manual") {
    planSub = tb("manualPlan");
  } else if (planRenewsAt) {
    planSub = `${tb("renews")} ${formatDate(planRenewsAt, locale)}`;
  }

  function jobMeta(job: ApplyJobRow): string {
    return `${t("channelCount", { count: job.summary?.channels ?? 0 })} · ${t(
      "costLabel",
      { count: job.cost },
    )}`;
  }

  function blueprintStatusLabel(status: BlueprintRow["status"]): string {
    if (status === "applied") return t("applied");
    if (status === "queued") return t("queued");
    if (status === "archived") return tg("archived");
    return t("draft");
  }

  return (
    <div className="space-y-5">
      {!botPresent && inviteUrl ? (
        <Alert variant="warning">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {t("notInstalled")}. {tg("botPermissions")}: {tg("botPermissionsList")}.
            </span>
            <PixelButton
              href={inviteUrl}
              target="_blank"
              rel="noreferrer"
              color="var(--pixel-install)"
              size="sm"
            >
              {t("install")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </PixelButton>
          </div>
        </Alert>
      ) : null}

      <section className="surface relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-0 bg-spark-radial" aria-hidden="true" />
        <div className="relative grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,500px)] xl:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-inner border border-wire bg-void-800 sm:h-16 sm:w-16">
              {guildIconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={guildIconUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <Server className="h-6 w-6 text-spark-300" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="display truncate text-[clamp(1.35rem,2.4vw,1.75rem)] leading-tight text-chalk">
                {guildName}
              </h1>
              <p className="mt-1 text-[14px] leading-relaxed text-chalk-400">
                {tg("overviewBody")}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="surface-muted flex flex-col p-4">
              <p className="mono-label">{t("plan")}</p>
              <p className="mt-2 text-[17px] font-medium capitalize leading-snug text-white">
                {planLabel}
              </p>
              {planSub ? (
                <p className="mt-1 text-[12px] leading-snug text-chalk-500">{planSub}</p>
              ) : null}
            </div>

            <div className="surface-muted flex flex-col p-4">
              <p className="mono-label">{t("creditsLeft")}</p>
              <p className="mt-2 text-[22px] font-medium leading-none tracking-display tabular-nums text-white">
                {number.format(balance)}
              </p>
              <Link
                href="/dashboard/billing"
                className="focus-ring mt-2 inline-flex items-center gap-1 self-start rounded-control py-1 text-[12px] font-medium text-spark-200 transition-colors hover:text-spark-100 motion-reduce:transition-none"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {tg("topUp")}
              </Link>
            </div>

            <div className="surface-muted flex flex-col p-4">
              <p className="mono-label">{t("botStatus")}</p>
              <div className="mt-2">
                {botPresent ? (
                  <Badge variant="success">
                    <span
                      className="h-1.5 w-1.5 rounded-pill bg-spark-300"
                      aria-hidden="true"
                    />
                    {t("botOnline")}
                  </Badge>
                ) : (
                  <Badge variant="warning">
                    <span
                      className="h-1.5 w-1.5 rounded-pill bg-amber-400"
                      aria-hidden="true"
                    />
                    {t("botOffline")}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="min-w-0 space-y-5">
          <section>
            <div className="mb-4">
              <p className="mono-label flex items-center gap-2.5">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-pill bg-spark-300"
                  aria-hidden="true"
                />
                <span>{tg("aiTitle")}</span>
              </p>
              <h2 className="display mt-2 text-[20px] leading-tight">
                {tg("toolsHeading")}
              </h2>
              <p className="mt-1 text-[14px] leading-relaxed text-chalk-400">
                {tg("toolsLead")}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="surface relative flex h-full flex-col overflow-hidden border-spark-500/30 p-5 hover:border-spark-500/50">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-spark-radial"
                  aria-hidden="true"
                />
                <div className="relative flex items-start justify-between gap-2">
                  <span className="grid h-9 w-9 place-items-center rounded-inner border border-wire bg-void-800">
                    <Sparkles className="h-4 w-4 text-spark-300" aria-hidden="true" />
                  </span>
                  <Badge variant="success">{tg("recommended")}</Badge>
                </div>
                <h3 className="relative mt-4 text-[15px] font-medium leading-snug text-white">
                  {t("setup.aiTitle")}
                </h3>
                <p className="relative mt-2 flex-1 text-[13px] leading-relaxed text-chalk-400">
                  {t("setup.aiBody")}
                </p>
                <PixelButton
                  href={`/dashboard/${guildId}/ai/new`}
                  className="relative mt-4 w-full"
                >
                  {t("setup.aiCta")}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </PixelButton>
              </div>

              <ManualDraftToolCard
                guildId={guildId}
                title={t("setup.manualTitle")}
                body={t("setup.manualBody")}
              />
            </div>
          </section>

          <section className="surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[18px] font-medium text-white">{t("recentBlueprints")}</h2>
              <Link
                href={`/dashboard/${guildId}/ai`}
                className="focus-ring rounded-control py-1 text-[13px] text-chalk-400 transition-colors hover:text-white motion-reduce:transition-none"
              >
                <span className="link-rule py-1">{tg("allTools")}</span>
              </Link>
            </div>
            {blueprints.length === 0 ? (
              <p className="mt-3 text-[13px] text-chalk-500">{t("noBlueprints")}</p>
            ) : (
              <ul className="mt-2">
                {blueprints.map((blueprint, index) => (
                  <li
                    key={blueprint.id}
                    className={index < blueprints.length - 1 ? "border-b border-wire" : undefined}
                  >
                    <Link
                      href={`/dashboard/${guildId}/ai/${blueprint.id}`}
                      className="index-row focus-ring -mx-2 flex items-center gap-3 px-2 py-3"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-inner border border-wire bg-void-800">
                        {blueprint.source === "ai" ? (
                          <Sparkles className="h-4 w-4 text-spark-300" aria-hidden="true" />
                        ) : (
                          <Blocks className="h-4 w-4 text-spark-300" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-chalk">
                          {blueprint.title}
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-chalk-500">
                          {formatDateTime(blueprint.updated_at, locale)} · rev.{" "}
                          {blueprint.revision}
                        </span>
                      </span>
                      <Badge variant={blueprint.status === "applied" ? "success" : "default"}>
                        {blueprintStatusLabel(blueprint.status)}
                      </Badge>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-chalk-500"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-5">
          <section className="surface p-5 sm:p-6">
            <h2 className="text-[18px] font-medium text-white">{tg("buildHistory")}</h2>
            {latestJob ? (
              <>
                <div className="mt-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="mono-label">{tg("latestBuild")}</p>
                    <Badge variant={JOB_BADGE[latestJob.status]}>
                      {tc(`jobStatus.${latestJob.status}`)}
                    </Badge>
                  </div>
                  <Link
                    href={`/dashboard/${guildId}/apply/${latestJob.id}`}
                    className="focus-ring group mt-2 block rounded-inner"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-[13px] font-medium text-chalk transition-colors group-hover:text-spark-200 motion-reduce:transition-none">
                        {ta("title")}
                      </p>
                      <span className="shrink-0 text-[12px] tabular-nums text-chalk-500">
                        {latestPercent} %
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-chalk-500">
                      {formatDateTime(latestJob.created_at, locale)} · {jobMeta(latestJob)}
                    </p>
                    <div
                      className="mt-3 h-1.5 w-full overflow-hidden rounded-pill bg-white/5"
                      role="progressbar"
                      aria-label={tg("progressLabel")}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={latestPercent}
                    >
                      <div
                        className={`h-full rounded-pill transition-[width] duration-300 ease-out motion-reduce:transition-none ${JOB_BAR[latestJob.status]}`}
                        style={{ width: `${latestPercent}%` }}
                      />
                    </div>
                  </Link>
                  {latestJob.status === "failed" || latestJob.status === "rolled_back" ? (
                    <Link
                      href={`/dashboard/${guildId}/apply/${latestJob.id}`}
                      className="focus-ring mt-2 inline-flex items-center gap-1.5 rounded-control py-1 text-[12px] font-medium text-spark-200 transition-colors hover:text-spark-100 motion-reduce:transition-none"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      {tc("retry")}
                    </Link>
                  ) : null}
                </div>

                {olderJobs.length > 0 ? (
                  <ul className="mt-4 space-y-1 border-t border-wire pt-3">
                    {olderJobs.map((job) => (
                      <li key={job.id}>
                        <Link
                          href={`/dashboard/${guildId}/apply/${job.id}`}
                          className="index-row focus-ring flex items-center gap-3 px-2 py-2.5"
                        >
                          <span
                            className={`h-2 w-2 shrink-0 rounded-pill ${JOB_DOT[job.status]}`}
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] text-chalk">
                              {formatDateTime(job.created_at, locale)}
                            </span>
                            <span className="mt-0.5 block truncate text-[12px] text-chalk-500">
                              {jobMeta(job)}
                            </span>
                          </span>
                          <Badge variant={JOB_BADGE[job.status]}>
                            {tc(`jobStatus.${job.status}`)}
                          </Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : (
              <p className="mt-3 text-[13px] text-chalk-500">{t("noJobs")}</p>
            )}
          </section>

          <section className="surface p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-inner border border-wire bg-void-800">
                <Blocks className="h-4 w-4 text-spark-300" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-medium text-white">{tm("title")}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-chalk-400">
                  {modulesReady ? tg("activeModules", { count: activeModuleCount }) : tg("modulesSoon")}
                </p>
              </div>
            </div>
            <Link
              href={`/dashboard/${guildId}/modules`}
              className={buttonClasses("secondary", "sm", "mt-4 w-full")}
            >
              {tg("manageModules")}
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
