export interface ServerCardData {
  id: string;
  name: string;
  iconUrl: string | null;
  bannerUrl: string | null;
  botPresent: boolean;
  /** Approximate member count from Discord; null when the bot cannot read it. */
  members: number | null;
  /** Server channels without categories; null when Discord data is unavailable. */
  channels: number | null;
  /** Roles without @everyone; null when Discord data is unavailable. */
  roles: number | null;
  lastBuildAt: string | null;
}

export interface LastBuildRow {
  guild_id?: unknown;
  finished_at?: unknown;
  updated_at?: unknown;
}

/** Case- and diacritics-insensitive key for live search over server names. */
export function normalizeServerName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

export function serverMatchesQuery(name: string, query: string): boolean {
  const needle = normalizeServerName(query.trim());
  if (!needle) return true;
  return normalizeServerName(name).includes(needle);
}

/** Most recent successful bot presence check across the listed servers. */
export function latestPresenceCheck(
  values: Array<string | null | undefined>,
): string | null {
  let latest: { value: string; time: number } | null = null;
  for (const value of values) {
    if (!value) continue;
    const time = Date.parse(value);
    if (Number.isNaN(time)) continue;
    if (!latest || time > latest.time) latest = { value, time };
  }
  return latest?.value ?? null;
}

/**
 * Picks the newest completed build per guild from rows already ordered by
 * finished_at descending.
 */
export function collectLastBuildDates(rows: LastBuildRow[]): Record<string, string> {
  const dates: Record<string, string> = {};
  for (const row of rows) {
    const guildId = typeof row.guild_id === "string" ? row.guild_id : "";
    if (!guildId || dates[guildId]) continue;
    const at = row.finished_at ?? row.updated_at;
    if (typeof at === "string" && at.length > 0) dates[guildId] = at;
  }
  return dates;
}
