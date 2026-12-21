import { NextResponse } from "next/server";
import { z } from "zod";
import { buildWelcomePayload, parseModuleConfig } from "@ohnivo/shared";
import { requireApiUser } from "@/lib/auth/session";
import { sendDiscordDm } from "@/lib/discord-dm";
import { AppError } from "@/lib/errors";
import { assertGuildAccess, isValidGuildId } from "@/lib/guild-access";
import { assertSameOrigin, errorResponse, parseJson } from "@/lib/http";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  config: z.unknown().optional(),
});

/** Sends the current welcome draft as a test DM to the signed-in manager. */
export async function POST(
  request: Request,
  { params }: { params: { guildId: string } },
) {
  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    if (!isValidGuildId(params.guildId)) throw new AppError("forbidden", "Invalid guild id");
    const { guild } = await assertGuildAccess(session.user.id, params.guildId);

    const body = await parseJson(request, (value) => bodySchema.parse(value));
    const config = parseModuleConfig("welcome", body.config ?? {});
    const locale = session.user.locale === "en" ? "en" : "cs";
    const payload = buildWelcomePayload(
      locale,
      config,
      {
        mention: `<@${session.user.discord_id}>`,
        username: session.user.username,
        serverName: guild.name,
        memberCount: 128,
      },
      "join",
    );

    await sendDiscordDm(session.user.discord_id, {
      content: payload.content || undefined,
      embeds: payload.embeds,
      allowed_mentions: { parse: [], users: [session.user.discord_id] },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
