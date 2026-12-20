import { z } from "zod";
import { env } from "./env";
import { AppError } from "./errors";

const DISCORD_API = "https://discord.com/api/v10";
const channelSchema = z.object({
  id: z.string(),
  name: z.string().max(100),
  type: z.number().int(),
  parent_id: z.string().nullable().optional(),
});
const roleSchema = z.object({
  name: z.string().max(100),
  managed: z.boolean().optional(),
});

export interface GuildStructureChannel {
  name: string;
  type: "text" | "voice" | "announcement" | "stage" | "forum" | "media";
}

export interface GuildStructureContext {
  categories: { name: string; channels: GuildStructureChannel[] }[];
  uncategorizedChannels: GuildStructureChannel[];
  roles: string[];
}

const CHANNEL_TYPES: Record<number, GuildStructureChannel["type"] | undefined> = {
  0: "text",
  2: "voice",
  5: "announcement",
  13: "stage",
  15: "forum",
  16: "media",
};

export function serializeGuildStructure(
  rawChannels: unknown,
  rawRoles: unknown,
): GuildStructureContext {
  const parsedChannels = z.array(channelSchema).safeParse(rawChannels);
  const parsedRoles = z.array(roleSchema).safeParse(rawRoles);
  if (!parsedChannels.success || !parsedRoles.success) {
    throw new AppError("unknown", "Discord returned an invalid guild structure");
  }

  const categoryChannels = parsedChannels.data.filter((channel) => channel.type === 4);
  const categories = categoryChannels.map((channel) => ({
    id: channel.id,
    name: channel.name,
    channels: [] as GuildStructureChannel[],
  }));
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const uncategorizedChannels: GuildStructureChannel[] = [];

  parsedChannels.data.forEach((channel) => {
    if (channel.type === 4) return;
    const type = CHANNEL_TYPES[channel.type];
    if (!type) return;
    const entry: GuildStructureChannel = { name: channel.name, type };
    const parent = channel.parent_id ? categoriesById.get(channel.parent_id) : undefined;
    if (parent) parent.channels.push(entry);
    else uncategorizedChannels.push(entry);
  });

  return {
    categories: categories.map(({ name, channels }) => ({ name, channels })),
    uncategorizedChannels,
    roles: parsedRoles.data
      .filter((role) => role.name !== "@everyone" && !role.managed)
      .map((role) => role.name),
  };
}

export async function fetchGuildStructure(guildId: string): Promise<GuildStructureContext> {
  if (!env.DISCORD_BOT_TOKEN) {
    throw new AppError("config_missing", "DISCORD_BOT_TOKEN is not configured");
  }

  const headers = { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` };
  const [channelsResponse, rolesResponse] = await Promise.all([
    fetch(`${DISCORD_API}/guilds/${guildId}/channels`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    }),
    fetch(`${DISCORD_API}/guilds/${guildId}/roles`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    }),
  ]);

  if (
    channelsResponse.status === 403 ||
    channelsResponse.status === 404 ||
    rolesResponse.status === 403 ||
    rolesResponse.status === 404
  ) {
    throw new AppError("bot_missing", "The bot cannot read this server's structure");
  }
  if (!channelsResponse.ok || !rolesResponse.ok) {
    throw new AppError("unknown", "Could not read the server structure from Discord");
  }

  const [channels, roles]: [unknown, unknown] = await Promise.all([
    channelsResponse.json(),
    rolesResponse.json(),
  ]);
  return serializeGuildStructure(channels, roles);
}
