import { NextResponse } from "next/server";
import { z } from "zod";
import { CREDIT_COSTS } from "@ohnivo/shared";
import { requireApiUser } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { getCreditBalance, grantCredits, spendCredits } from "@/lib/credits";
import { AppError } from "@/lib/errors";
import { assertGuildAccess } from "@/lib/guild-access";
import { assertSameOrigin, errorResponse, parseJson } from "@/lib/http";
import { generateImage } from "@/lib/ai/image-generator";
import type { CreativeAssetType } from "@/lib/ai/image-types";
import { sanitizePrompt } from "@/lib/ai/sanitize";
import { assertAiRateLimit, recordAiUsage } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const bodySchema = z.object({
  guildId: z.string().min(5).max(25),
  prompt: z.string().min(3).max(1200),
  assetType: z.enum(["icon", "banner"]),
});

function costFor(assetType: CreativeAssetType): number {
  return assetType === "icon" ? CREDIT_COSTS.imageIcon : CREDIT_COSTS.imageBanner;
}

export async function POST(request: Request) {
  let userId: string | null = null;
  let charged: { guildId: string; assetType: CreativeAssetType; cost: number } | null = null;

  try {
    assertSameOrigin(request);
    const session = await requireApiUser();
    userId = session.user.id;

    const body = await parseJson(request, (value) => bodySchema.parse(value));
    const prompt = sanitizePrompt(body.prompt);
    const access = await assertGuildAccess(session.user.id, body.guildId);
    const cost = costFor(body.assetType);

    await assertAiRateLimit(session.user.id);
    const balance = await getCreditBalance(session.user.id);
    if (balance < cost) {
      throw new AppError("insufficient_credits", "Not enough credits");
    }

    const balanceAfterSpend = await spendCredits(session.user.id, cost, "image", {
      guildId: access.guild.id,
      assetType: body.assetType,
    });
    charged = { guildId: access.guild.id, assetType: body.assetType, cost };

    const image = await generateImage({
      prompt,
      assetType: body.assetType,
    });

    await recordAiUsage({
      userId: session.user.id,
      action: "image",
      model: image.model,
      ok: true,
    });
    await logAudit({
      actorUserId: session.user.id,
      action: "image.generate",
      guildId: access.guild.id,
      meta: { assetType: body.assetType, cost },
    });

    return NextResponse.json({
      image: image.dataUrl,
      width: image.width,
      height: image.height,
      cost,
      balance: balanceAfterSpend,
    });
  } catch (error) {
    if (charged && userId) {
      try {
        await grantCredits(userId, charged.cost, "refund", {
          reason: "image_generation_failed",
          guildId: charged.guildId,
          assetType: charged.assetType,
        });
      } catch (refundError) {
        console.error("[credits] image generation refund failed", refundError);
      }
    }
    if (userId) {
      await recordAiUsage({
        userId,
        action: "image",
        ok: false,
        errorCode: error instanceof AppError ? error.code : "unknown",
      });
    }
    return errorResponse(error);
  }
}
