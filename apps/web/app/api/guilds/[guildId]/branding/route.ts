import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_IMAGE_BASE64_LENGTH } from "@/lib/ai/image-types";
import { requireApiUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { updateDiscordGuildImage } from "@/lib/discord-branding";
import { AppError } from "@/lib/errors";
import { getServiceClient } from "@/lib/supabase/service";
import { assertGuildAccess } from "@/lib/guild-access";
import { assertSameOrigin, errorResponse, parseJson } from "@/lib/http";

export const dynamic = "force-dynamic";

const imagePrefix = "data:image/jpeg;base64,";
const bodySchema = z.object({
  assetType: z.enum(["icon", "banner"]),
  image: z
    .string()
    .max(MAX_IMAGE_BASE64_LENGTH + imagePrefix.length)
    .regex(/^data:image\/(?:jpeg|png|gif);base64,[A-Za-z0-9+/]+={0,2}$/),
});

export async function POST(request: Request, { params }: { params: { guildId: string } }) {
  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    const body = await parseJson(request, (value) => bodySchema.parse(value));
    await assertGuildAccess(session.user.id, params.guildId);

    const updatedIcon = await updateDiscordGuildImage({
      guildId: params.guildId,
      assetType: body.assetType,
      image: body.image,
    });
    if (body.assetType === "icon" && updatedIcon) {
      const { error: guildUpdateError } = await getServiceClient()
        .from("guilds")
        .update({ icon: updatedIcon, updated_at: new Date().toISOString() })
        .eq("id", params.guildId);
      if (guildUpdateError) {
        throw new AppError("unknown", `Guild icon cache update failed: ${guildUpdateError.message}`);
      }
    }
    await logAudit({
      actorUserId: session.user.id,
      action: "guild.branding.apply",
      guildId: params.guildId,
      meta: { assetType: body.assetType },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
