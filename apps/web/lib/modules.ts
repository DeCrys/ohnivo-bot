import {
  MODULE_KEYS,
  defaultModuleConfig,
  isModuleKey,
  parseModuleConfig,
  type ModuleConfig,
  type ModuleKey,
} from "@ohnivo/shared";
import { AppError } from "./errors";
import { getServiceClient } from "./supabase/service";

export interface GuildModuleState<K extends ModuleKey = ModuleKey> {
  enabled: boolean;
  config: ModuleConfig<K>;
}

export type GuildModulesSnapshot = { [K in ModuleKey]: GuildModuleState<K> };

export interface GuildModulesResult {
  ready: boolean;
  modules: GuildModulesSnapshot;
}

export interface GuildModuleResult<K extends ModuleKey = ModuleKey> extends GuildModuleState<K> {
  ready: boolean;
}

interface DatabaseErrorLike {
  code?: string;
  message?: string;
}

/**
 * `guild_modules` is added by migration 0009. Until that migration runs in
 * Supabase, queries fail with PGRST205 (schema cache) or 42P01 (Postgres).
 */
export function isMissingModulesTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { code, message } = error as DatabaseErrorLike;
  if (code === "PGRST205" || code === "42P01") return true;
  return /could not find the table.*guild_modules|relation .*guild_modules.*does not exist/i.test(
    message ?? "",
  );
}

function logMissingModulesTable(): void {
  console.error(
    "[modules] guild_modules table is missing; apply supabase/migrations/0009_guild_modules.sql",
  );
}

function normalizeConfig<K extends ModuleKey>(key: K, raw: unknown): ModuleConfig<K> {
  try {
    return parseModuleConfig(key, raw);
  } catch {
    return defaultModuleConfig(key);
  }
}

/** Loads all modules for a guild, filling defaults for rows that do not exist yet. */
export async function loadGuildModules(guildId: string): Promise<GuildModulesResult> {
  const { data, error } = await getServiceClient()
    .from("guild_modules")
    .select("module_key, enabled, config")
    .eq("guild_id", guildId);

  const snapshot = {} as Record<ModuleKey, GuildModuleState>;
  for (const key of MODULE_KEYS) {
    snapshot[key] = { enabled: false, config: defaultModuleConfig(key) };
  }
  if (error) {
    if (isMissingModulesTableError(error)) {
      logMissingModulesTable();
      return { ready: false, modules: snapshot as GuildModulesSnapshot };
    }
    throw new AppError("unknown", `Modules could not be loaded: ${error.message}`);
  }
  for (const row of data ?? []) {
    const key = typeof row.module_key === "string" ? row.module_key : "";
    if (!isModuleKey(key)) continue;
    snapshot[key] = {
      enabled: Boolean(row.enabled),
      config: normalizeConfig(key, row.config),
    };
  }
  return { ready: true, modules: snapshot as GuildModulesSnapshot };
}

export async function loadGuildModule<K extends ModuleKey>(
  guildId: string,
  key: K,
): Promise<GuildModuleResult<K>> {
  const { data, error } = await getServiceClient()
    .from("guild_modules")
    .select("enabled, config")
    .eq("guild_id", guildId)
    .eq("module_key", key)
    .maybeSingle();
  if (error) {
    if (isMissingModulesTableError(error)) {
      logMissingModulesTable();
      return { ready: false, enabled: false, config: defaultModuleConfig(key) };
    }
    throw new AppError("unknown", `Module could not be loaded: ${error.message}`);
  }
  return {
    ready: true,
    enabled: Boolean(data?.enabled),
    config: normalizeConfig(key, data?.config),
  };
}
