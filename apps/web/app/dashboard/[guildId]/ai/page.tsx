import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Blocks, Image as ImageIcon, Sparkles, Wand2 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth/session";
import { assertGuildAccess } from "@/lib/guild-access";
import { getServiceClient } from "@/lib/supabase/service";
import { AppError } from "@/lib/errors";
import { ToolVideoPreview } from "@/components/ai/tool-video-preview";
import { Badge, Card } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

type BlueprintSummary = {
  id: string;
  title: string;
  updated_at: string;
};

export default async function AiToolsPage({ params }: { params: { guildId: string } }) {
  const session = await requireUser();
  await assertGuildAccess(session.user.id, params.guildId);
  const t = await getTranslations("ai.hub");

  const { data, error } = await getServiceClient()
    .from("blueprints")
    .select("id, title, updated_at")
    .eq("user_id", session.user.id)
    .eq("guild_id", params.guildId)
    .order("updated_at", { ascending: false })
    .limit(6);

  if (error) throw new AppError("unknown", `AI tool proposals could not be loaded: ${error.message}`);

  const blueprints = (data ?? []) as BlueprintSummary[];
  const tools = [
    {
      id: "create",
      icon: Sparkles,
      image: "/ai-tools/video/posters/create.jpg",
      video: "/ai-tools/video/AI_creating_Discord_server_struc…_a17ec9cb.mp4",
      title: t("createTitle"),
      body: t("createBody"),
      badge: undefined,
      href: `/dashboard/${params.guildId}/ai/new`,
    },
    {
      id: "edit",
      icon: Wand2,
      image: "/ai-tools/video/posters/edit.jpg",
      video: "/ai-tools/video/Editing_Discord_server_proposal_208790af.mp4",
      title: t("editTitle"),
      body: t("editBody"),
      badge: blueprints[0] ? undefined : t("noDrafts"),
      href: blueprints[0] ? `/dashboard/${params.guildId}/ai/${blueprints[0].id}` : undefined,
    },
    {
      id: "creative-studio",
      icon: ImageIcon,
      image: "/ai-tools/video/posters/graphics.jpg",
      video: "/ai-tools/video/Digital_stylus_creating_server_a…_858b5de0.mp4",
      title: t("creativeTitle"),
      body: t("creativeBody"),
      badge: undefined,
      href: `/dashboard/${params.guildId}/ai/creative`,
    },
    {
      id: "restyle-server",
      icon: Sparkles,
      image: "/ai-tools/video/posters/restyle.jpg",
      video: "/ai-tools/video/Discord_server_reorganization_be…_85fcf518.mp4",
      title: t("restyleTitle"),
      body: t("restyleBody"),
      badge: undefined,
      href: `/dashboard/${params.guildId}/ai/restyle`,
    },
    {
      id: "module-workshop",
      icon: Blocks,
      image: "/ai-tools/workshop.jpg",
      title: t("workshopTitle"),
      body: t("workshopBody"),
      badge: t("comingSoon"),
    },
  ];

  return (
    <div className="space-y-5">
      <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {tools.map((tool) => {
          const content = (
            <Card className="group flex h-full flex-col overflow-hidden p-0 transition-colors group-hover:border-wire-strong motion-reduce:transition-none sm:p-0">
              <div className="relative aspect-[16/8] overflow-hidden">
                {tool.video ? (
                  <ToolVideoPreview src={tool.video} poster={tool.image} />
                ) : (
                  <Image
                    src={tool.image}
                    alt=""
                    fill
                    priority={tool.id === "create"}
                    sizes="(min-width: 1536px) 28vw, (min-width: 768px) 46vw, 100vw"
                    className="object-cover transition-[filter] duration-[180ms] group-hover:brightness-110 motion-reduce:transition-none"
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void-900/50 to-transparent"
                  aria-hidden="true"
                />
                <span className="pointer-events-none absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-inner border border-white/[0.08] bg-void-900/75 backdrop-blur-sm">
                  <tool.icon className="h-4 w-4 text-spark-300" aria-hidden="true" />
                </span>
                {tool.badge ? (
                  <Badge
                    variant="soon"
                    className="pointer-events-none absolute right-4 top-4 bg-void-900/75 backdrop-blur-sm"
                  >
                    {tool.badge}
                  </Badge>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <h3 className="text-[18px] font-medium leading-snug text-white">
                  {tool.title}
                </h3>
                <p className="mt-2 flex-1 text-[14px] leading-relaxed text-chalk-400">{tool.body}</p>
                {tool.href ? (
                  <span className="mt-5 inline-flex items-center gap-1 text-[13px] font-medium text-spark-200">
                    {t("openTool")}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
                  </span>
                ) : null}
              </div>
            </Card>
          );

          return tool.href ? (
            <Link key={tool.id} href={tool.href} className="group rounded-card focus-ring">
              {content}
            </Link>
          ) : (
            <div key={tool.id} id={tool.id} aria-disabled="true">
              {content}
            </div>
          );
        })}
      </section>

      <section id="recent-drafts" className="space-y-4">
        <div className="border-b border-wire pb-3">
          <h3 className="text-[15px] font-medium text-chalk">{t("recentDrafts")}</h3>
        </div>
        {blueprints.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-wire py-5">
            <p className="text-[13px] text-chalk-400">{t("noDraftsBody")}</p>
            <Link
              href={`/dashboard/${params.guildId}/ai/new`}
              className="inline-flex items-center gap-1 text-[13px] text-chalk-400 transition-colors hover:text-white motion-reduce:transition-none"
            >
              <span className="link-rule py-1">{t("createTitle")}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {blueprints.map((blueprint) => (
              <li key={blueprint.id}>
                <Link
                  href={`/dashboard/${params.guildId}/ai/${blueprint.id}`}
                  className="group flex items-center justify-between gap-3 px-2 py-4 transition-colors hover:bg-white/[0.02] motion-reduce:transition-none"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-white">{blueprint.title}</p>
                    <p className="mt-1 text-[12px] text-chalk-500">
                      {t("updated")} {formatDateTime(blueprint.updated_at)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-chalk-500 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-spark-300 motion-reduce:transition-none" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
