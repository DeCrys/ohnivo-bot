import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, Download } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { AppError } from "@/lib/errors";
import { checkBotPresence, getBotInviteUrl } from "@/lib/discord";
import { SetupChoice } from "@/components/dashboard/setup-choice";
import { BotPresenceReturnRefresh } from "@/components/dashboard/bot-return-refresh";
import { RoleHierarchyGuide } from "@/components/ai/role-hierarchy-guide";
import { PageHeader } from "@/components/ui/page-header";
import { Alert, Badge, Card } from "@/components/ui/primitives";
import { PixelButton } from "@/components/ui/pixel-button";

export const dynamic = "force-dynamic";

export default async function SetupMethodPage({ params }: { params: { guildId: string } }) {
  const session = await requireUser();
  const access = await assertGuildAccess(session.user.id, params.guildId).catch((error: unknown) => {
    if (error instanceof AppError && error.code === "forbidden") notFound();
    throw error;
  });
  const botPresent = await checkBotPresence(access.guild.id);
  const t = await getTranslations("dashboard");
  const setupT = await getTranslations("dashboard.setup");
  const inviteUrl = getBotInviteUrl(access.guild.id);

  return (
    <div>
      <BotPresenceReturnRefresh guildId={access.guild.id} />
      <PageHeader
        index="02"
        label={t("nav.new")}
        title={t("chooseMethod")}
        subtitle={t("chooseMethodBody")}
      />
      <div className="pad py-10 lg:py-12">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard/servers"
            className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-control text-[13px] text-chalk-400 transition-colors hover:text-chalk motion-reduce:transition-none"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t("nav.servers")}
          </Link>
          <span className="text-[12px] text-chalk-500">{t("nav.server")}</span>
          <Badge>{access.guild.name}</Badge>
        </div>
        {botPresent ? (
          <SetupChoice guildId={access.guild.id} />
        ) : (
          <div className="mx-auto max-w-2xl">
            <Card className="space-y-5">
              {botPresent === false ? (
                <>
                  <div className="grid h-10 w-10 place-items-center rounded-inner bg-spark-500/10">
                    <Download className="h-4 w-4 text-spark-300" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="display text-[20px] leading-snug text-white">
                      {setupT("botRequiredTitle")}
                    </h2>
                    <p className="mt-2 text-[15px] leading-[1.55] text-chalk-400">
                      {setupT("botRequiredBody")}
                    </p>
                  </div>
                  {inviteUrl ? (
                    <PixelButton
                      href={inviteUrl}
                      color="var(--pixel-install)"
                      size="lg"
                      target="_blank"
                      rel="noreferrer"
                      className="w-full sm:w-auto"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {setupT("installBot")}
                    </PixelButton>
                  ) : (
                    <Alert variant="danger">{setupT("installUnavailable")}</Alert>
                  )}
                  <RoleHierarchyGuide
                    guildId={access.guild.id}
                    variant="install"
                    className="mt-4"
                  />
                  <a
                    href={`/dashboard/new/${access.guild.id}`}
                    className="focus-ring inline-flex min-h-11 items-center rounded-control text-[13px] text-chalk-400 transition-colors hover:text-chalk motion-reduce:transition-none"
                  >
                    {setupT("checkBotAgain")}
                  </a>
                </>
              ) : (
                <>
                  <Alert variant="warning">{setupT("botCheckUnavailable")}</Alert>
                  <a
                    href={`/dashboard/new/${access.guild.id}`}
                    className="focus-ring inline-flex min-h-11 items-center rounded-control text-[13px] text-chalk-400 transition-colors hover:text-chalk motion-reduce:transition-none"
                  >
                    {setupT("checkBotAgain")}
                  </a>
                </>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
