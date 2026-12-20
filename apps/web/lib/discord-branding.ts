import { z } from "zod";
import { AppError } from "./errors";
import { env } from "./env";

const DISCORD_API = "https://discord.com/api/v10";
const guildSchema = z.object({
  features: z.array(z.string()),
  icon: z.string().nullable().optional(),
});
const updatedGuildSchema = z.object({ icon: z.string().nullable() });
const discordErrorSchema = z.object({ code: z.number().optional() });

export type GuildImageAssetType = "icon" | "banner";

interface UpdateGuildImageInput {
  guildId: string;
  assetType: GuildImageAssetType;
  image: string;
  fetchImpl?: typeof fetch;
}

async function throwDiscordError(
  response: Response,
  assetType: GuildImageAssetType,
): Promise<never> {
  const body: unknown = await response.json().catch(() => undefined);
  const parsed = discordErrorSchema.safeParse(body);
  const code = parsed.success ? parsed.data.code : undefined;

  console.error("[discord] guild image update failed", {
    status: response.status,
    code,
    assetType,
  });

  if (code === 50013) {
    throw new AppError("discord_missing_permissions");
  }
  if (code === 50001 || response.status === 404 || response.status === 403) {
    throw new AppError("bot_missing");
  }
  if (assetType === "banner" && response.status === 400) {
    throw new AppError("discord_banner_unavailable");
  }
  throw new AppError("discord_apply_failed");
}

export async function updateDiscordGuildImage({
  guildId,
  assetType,
  image,
  fetchImpl = fetch,
}: UpdateGuildImageInput): Promise<string | null> {
  const token = env.DISCORD_BOT_TOKEN;
  if (!token) throw new AppError("config_missing", "DISCORD_BOT_TOKEN is not configured");

  const url = `${DISCORD_API}/guilds/${encodeURIComponent(guildId)}`;
  let guildResponse: Response;
  try {
    guildResponse = await fetchImpl(url, {
      headers: { Authorization: `Bot ${token}` },
      cache: "no-store",
    });
  } catch (error) {
    console.error(
      "[discord] guild lookup failed",
      error instanceof Error ? error.message : "Unknown request error",
    );
    throw new AppError("discord_apply_failed");
  }
  if (!guildResponse.ok) await throwDiscordError(guildResponse, assetType);

  const guildPayload: unknown = await guildResponse.json().catch(() => undefined);
  const guild = guildSchema.safeParse(guildPayload);
  if (!guild.success) throw new AppError("discord_apply_failed");
  if (assetType === "banner" && !guild.data.features.includes("BANNER")) {
    throw new AppError("discord_banner_unavailable");
  }

  let updateResponse: Response;
  try {
    updateResponse = await fetchImpl(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(assetType === "icon" ? { icon: image } : { banner: image }),
    });
  } catch (error) {
    console.error(
      "[discord] guild image update request failed",
      error instanceof Error ? error.message : "Unknown request error",
    );
    throw new AppError("discord_apply_failed");
  }
  if (!updateResponse.ok) await throwDiscordError(updateResponse, assetType);

  if (assetType !== "icon") return null;

  const updatedGuildPayload: unknown = await updateResponse.json().catch(() => undefined);
  const updatedGuild = updatedGuildSchema.safeParse(updatedGuildPayload);
  if (!updatedGuild.success || !updatedGuild.data.icon) {
    throw new AppError("discord_apply_failed");
  }
  return updatedGuild.data.icon;
}
