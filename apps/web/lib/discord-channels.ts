import { z } from "zod";
import { env } from "./env";
import { AppError } from "./errors";

const DISCORD_API = "https://discord.com/api/v10";

const channelSchema = z.object({
  id: z.string().regex(/^\d{5,25}$/),
  name: z.string().max(100),
  type: z.number().int(),
  position: z.number().int().optional(),
});

export interface GuildTextChannel {
  id: string;
  name: string;
}

/** Text and announcement channels, ordered as they appear in Discord. */
export function serializeTextChannels(raw: unknown): GuildTextChannel[] {
  const parsed = z.array(channelSchema).safeParse(raw);
  if (!parsed.success) {
    throw new AppError("unknown", "Discord returned an invalid guild channel list");
  }
  return parsed.data
    .filter((channel) => channel.type === 0 || channel.type === 5)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((channel) => ({ id: channel.id, name: channel.name }));
}

export async function fetchGuildTextChannels(guildId: string): Promise<GuildTextChannel[]> {
  if (!env.DISCORD_BOT_TOKEN) {
    throw new AppError("config_missing", "DISCORD_BOT_TOKEN is not configured");
  }
  const response = await fetch(`${DISCORD_API}/guilds/${guildId}/channels`, {
    headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 403 || response.status === 404) {
    throw new AppError("bot_missing", "The bot cannot read this server's channels");
  }
  if (!response.ok) {
    throw new AppError("unknown", "Could not read the server channels from Discord");
  }
  const channels: unknown = await response.json();
  return serializeTextChannels(channels);
}
