import { z } from "zod";
import { env } from "./env";

const DISCORD_API = "https://discord.com/api/v10";
const SUMMARY_TTL_MS = 10 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;
const MAX_CACHE_ENTRIES = 300;
const FETCH_CONCURRENCY = 4;

const guildSchema = z.object({
  id: z.string().min(1),
  banner: z.string().min(1).nullable().optional(),
  approximate_member_count: z.number().int().nonnegative().nullable().optional(),
});

const channelSchema = z.object({
  id: z.string(),
  type: z.number().int(),
});

const roleSchema = z.object({
  id: z.string(),
});

export interface GuildDiscordSummary {
  banner: string | null;
  members: number | null;
  channels: number | null;
  roles: number | null;
}

interface DiscordResult {
  ok: boolean;
  data: unknown;
}

interface SummaryCacheState {
  entries: Map<string, { value: GuildDiscordSummary | null; expiresAt: number }>;
  inflight: Map<string, Promise<GuildDiscordSummary | null>>;
}

function cacheState(): SummaryCacheState {
  const store = globalThis as typeof globalThis & {
    __gathosGuildSummaryCache?: SummaryCacheState;
  };
  if (!store.__gathosGuildSummaryCache) {
    store.__gathosGuildSummaryCache = {
      entries: new Map(),
      inflight: new Map(),
    };
  }
  return store.__gathosGuildSummaryCache;
}

/**
 * Turns Discord REST payloads into the numbers shown on a server card.
 * Channels skip categories (type 4); roles skip @everyone (id === guild id).
 */
export function serializeGuildSummary(
  rawGuild: unknown,
  rawChannels: unknown,
  rawRoles: unknown,
): GuildDiscordSummary | null {
  const guild = guildSchema.safeParse(rawGuild);
  if (!guild.success) return null;

  const channels = z.array(channelSchema).safeParse(rawChannels);
  const roles = z.array(roleSchema).safeParse(rawRoles);

  return {
    banner: guild.data.banner ?? null,
    members: guild.data.approximate_member_count ?? null,
    channels: channels.success
      ? channels.data.filter((channel) => channel.type !== 4).length
      : null,
    roles: roles.success
      ? roles.data.filter((role) => role.id !== guild.data.id).length
      : null,
  };
}

async function discordBotGet(path: string, token: string): Promise<DiscordResult> {
  try {
    const response = await fetch(`${DISCORD_API}${path}`, {
      headers: { Authorization: `Bot ${token}` },
      cache: "no-store",
    });
    if (!response.ok) {
      if (response.status >= 500) {
        console.warn("[discord] guild summary request failed", { status: response.status });
      }
      return { ok: false, data: undefined };
    }
    const data: unknown = await response.json().catch(() => undefined);
    return { ok: true, data };
  } catch (error) {
    console.warn("[discord] guild summary request failed", error);
    return { ok: false, data: undefined };
  }
}

async function fetchGuildSummary(
  guildId: string,
  token: string,
): Promise<GuildDiscordSummary | null> {
  const guild = await discordBotGet(`/guilds/${guildId}?with_counts=true`, token);
  if (!guild.ok) return null;

  const [channels, roles] = await Promise.all([
    discordBotGet(`/guilds/${guildId}/channels`, token),
    discordBotGet(`/guilds/${guildId}/roles`, token),
  ]);

  return serializeGuildSummary(
    guild.data,
    channels.ok ? channels.data : undefined,
    roles.ok ? roles.data : undefined,
  );
}

/**
 * Cached Discord summary for one server (10 min on success, 60 s on failure).
 * Returns null when the bot is not on the server, the token is missing or
 * Discord cannot be reached. Nothing here is persisted in Supabase.
 */
export async function getGuildDiscordSummary(
  guildId: string,
): Promise<GuildDiscordSummary | null> {
  const token = env.DISCORD_BOT_TOKEN;
  if (!token) return null;

  const cache = cacheState();
  const now = Date.now();
  const cached = cache.entries.get(guildId);
  if (cached && cached.expiresAt > now) {
    cache.entries.delete(guildId);
    cache.entries.set(guildId, cached);
    return cached.value;
  }

  const pending = cache.inflight.get(guildId);
  if (pending) return pending;

  const request = (async () => {
    let summary: GuildDiscordSummary | null = null;
    try {
      summary = await fetchGuildSummary(guildId, token);
    } catch (error) {
      console.warn("[discord] guild summary failed", error);
    }

    const expiresAt = Date.now() + (summary ? SUMMARY_TTL_MS : FAILURE_TTL_MS);
    cache.entries.delete(guildId);
    cache.entries.set(guildId, { value: summary, expiresAt });
    while (cache.entries.size > MAX_CACHE_ENTRIES) {
      const oldest = cache.entries.keys().next().value;
      if (oldest === undefined) break;
      cache.entries.delete(oldest);
    }
    return summary;
  })().finally(() => {
    cache.inflight.delete(guildId);
  });

  cache.inflight.set(guildId, request);
  return request;
}

/** Fetches summaries for the list with bounded concurrency to respect Discord rate limits. */
export async function getGuildDiscordSummaries(
  guildIds: string[],
): Promise<Record<string, GuildDiscordSummary | null>> {
  const unique = [...new Set(guildIds)];
  const result: Record<string, GuildDiscordSummary | null> = {};
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < unique.length) {
      const id = unique[cursor];
      cursor += 1;
      result[id] = await getGuildDiscordSummary(id);
    }
  }

  const workers = Math.min(FETCH_CONCURRENCY, unique.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return result;
}
