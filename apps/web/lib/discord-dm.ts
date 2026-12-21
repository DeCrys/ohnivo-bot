import { env } from "./env";
import { AppError } from "./errors";

const DISCORD_API = "https://discord.com/api/v10";

export interface DiscordDmPayload {
  content?: string;
  embeds?: unknown[];
  allowed_mentions?: { parse: string[]; users?: string[] };
}

/**
 * Sends a direct message through the bot token. Opens (or reuses) the DM
 * channel first, then posts the payload. Closed DMs surface as `dm_failed`.
 */
export async function sendDiscordDm(recipientId: string, payload: DiscordDmPayload): Promise<void> {
  if (!env.DISCORD_BOT_TOKEN) {
    throw new AppError("config_missing", "DISCORD_BOT_TOKEN is not configured");
  }
  const headers = {
    Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
    "Content-Type": "application/json",
  };
  const channelResponse = await fetch(`${DISCORD_API}/users/@me/channels`, {
    method: "POST",
    headers,
    body: JSON.stringify({ recipient_id: recipientId }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!channelResponse.ok) {
    if (channelResponse.status === 403 || channelResponse.status === 404) {
      throw new AppError("dm_failed", "Could not open a direct message with this user", {
        reason: "dm_failed",
      });
    }
    throw new AppError(
      "dm_failed",
      `Discord DM channel request failed (${channelResponse.status})`,
      { reason: "dm_failed" },
    );
  }
  const channel = (await channelResponse.json().catch(() => null)) as { id?: string } | null;
  if (!channel?.id || !/^\d{5,25}$/.test(channel.id)) {
    throw new AppError("unknown", "Discord returned an invalid DM channel");
  }

  const response = await fetch(`${DISCORD_API}/channels/${channel.id}/messages`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new AppError("dm_failed", `Discord DM request failed (${response.status})`, {
      reason: "dm_failed",
    });
  }
}
