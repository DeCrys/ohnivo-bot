import { z } from "zod";
import { env } from "./env";
import { AppError } from "./errors";

const DISCORD_API = "https://discord.com/api/v10";

const roleSchema = z.object({
  id: z.string().regex(/^\d{5,25}$/),
  name: z.string().max(100),
  position: z.number().int().optional(),
  managed: z.boolean().optional(),
  color: z.number().int().optional(),
});

export interface GuildRole {
  id: string;
  name: string;
  color: number;
}

/**
 * Assignable guild roles, highest first. The @everyone role (id equals guild)
 * and managed integration/bot roles cannot be handed out on join.
 */
export function serializeGuildRoles(raw: unknown, guildId: string): GuildRole[] {
  const parsed = z.array(roleSchema).safeParse(raw);
  if (!parsed.success) {
    throw new AppError("unknown", "Discord returned an invalid guild role list");
  }
  return parsed.data
    .filter((role) => role.id !== guildId && !role.managed)
    .sort((a, b) => (b.position ?? 0) - (a.position ?? 0))
    .slice(0, 100)
    .map((role) => ({ id: role.id, name: role.name, color: role.color ?? 0 }));
}

export async function fetchGuildRoles(guildId: string): Promise<GuildRole[]> {
  if (!env.DISCORD_BOT_TOKEN) {
    throw new AppError("config_missing", "DISCORD_BOT_TOKEN is not configured");
  }
  const response = await fetch(`${DISCORD_API}/guilds/${guildId}/roles`, {
    headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 403 || response.status === 404) {
    throw new AppError("bot_missing", "The bot cannot read this server's roles");
  }
  if (!response.ok) {
    throw new AppError("unknown", "Could not read the server roles from Discord");
  }
  const roles: unknown = await response.json();
  return serializeGuildRoles(roles, guildId);
}
