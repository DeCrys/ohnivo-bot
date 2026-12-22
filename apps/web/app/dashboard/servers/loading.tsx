import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui/page-header";

function CardSkeleton() {
  return (
    <div className="server-card flex flex-col sm:min-h-[180px] sm:flex-row" aria-hidden="true">
      <div className="server-art-frame h-44 w-full shrink-0 overflow-hidden sm:h-auto sm:w-[240px]">
        <div className="skeleton h-full w-full" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 p-4 sm:px-5 sm:py-4">
        <div className="flex flex-wrap items-start justify-between gap-4 lg:flex-nowrap">
          <div className="w-full min-w-0 flex-1 lg:w-auto">
            <div className="skeleton h-5 w-56 max-w-full rounded-control" />
            <div className="skeleton mt-2.5 h-3 w-36 max-w-full rounded-pill" />
          </div>
          <div className="flex w-full items-center gap-1.5 sm:gap-2 lg:w-auto">
            <div className="skeleton h-10 flex-1 rounded-control sm:w-32 sm:flex-none" />
            <div className="skeleton h-10 w-40 shrink-0 rounded-control" />
            <div className="skeleton h-10 w-10 shrink-0 rounded-control" />
          </div>
        </div>
        <div className="border-t border-wire" />
        <div className="flex flex-wrap gap-x-6 gap-y-2.5">
          {[80, 96, 72, 128].map((width) => (
            <div key={width} className="skeleton h-3.5 rounded-pill" style={{ width }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function ServersLoading() {
  const t = await getTranslations("dashboard");

  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{t("loadingTitle")}</span>
      <PageHeader
        index="01"
        label={t("indexLabel")}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <div className="skeleton h-10 w-40 rounded-control" aria-hidden="true" />
            <div className="skeleton h-3 w-32 rounded-pill" aria-hidden="true" />
          </div>
        }
      />
      <div className="pad py-6 lg:py-8">
        <div className="space-y-4">
          <div className="skeleton h-11 w-full max-w-md rounded-control" aria-hidden="true" />
          <div className="space-y-3">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
          <div className="skeleton h-3.5 w-24 rounded-pill" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
