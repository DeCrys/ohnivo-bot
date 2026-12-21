import { z } from "zod";
import { LIMITS } from "./limits.js";

/**
 * Guild modules are free, toggleable Discord add-ons. The registry is the
 * single source of truth shared by the web dashboard, API routes and the bot.
 * Configs are validated here before they ever reach Supabase or Discord.
 */
export const MODULE_KEYS = ["welcome", "moderation", "tickets", "reaction_roles", "levels"] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

const CHANNEL_ID_PATTERN = /^(\d{5,25})?$/;
const SNOWFLAKE_PATTERN = /^\d{5,25}$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;
const CONTROL_CHARS_TEST = /[\u0000-\u001f\u007f]/;
const BROAD_MENTION = /@(everyone|here)/gi;

const channelIdSchema = z
  .string()
  .trim()
  .max(25)
  .regex(CHANNEL_ID_PATTERN)
  .default("");

function isOptionalHttpsUrl(value: string): boolean {
  if (value === "") return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

const httpsUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isOptionalHttpsUrl, { message: "URL must use https" })
  .default("");

const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_PATTERN)
  .transform((value) => value.toLowerCase())
  .default("#8b5cf6");

const reactionSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
    message: "Emoji contains control characters",
  });

export const WELCOME_MESSAGE_FORMATS = ["text", "embed", "panel"] as const;
export type WelcomeMessageFormat = (typeof WELCOME_MESSAGE_FORMATS)[number];

export const WELCOME_DELAY_SECONDS = [0, 10, 60, 300] as const;
export const WELCOME_IGNORE_NEW_ACCOUNT_DAYS = [0, 1, 7] as const;
export const WELCOME_WAVE_MERGE_THRESHOLDS = [0, 5, 10, 20] as const;
export const WELCOME_AUTO_DELETE_MODES = ["off", "on_new", "1h", "24h", "7d"] as const;
export type WelcomeAutoDeleteMode = (typeof WELCOME_AUTO_DELETE_MODES)[number];

export const leaveBoostConfigSchema = z.object({
  enabled: z.boolean().default(false),
  channelId: channelIdSchema,
  message: z.string().trim().max(LIMITS.maxModuleMessageLength).default(""),
});
export type WelcomeLeaveBoostConfig = z.infer<typeof leaveBoostConfigSchema>;

const DEFAULT_LEAVE: WelcomeLeaveBoostConfig = { enabled: false, channelId: "", message: "" };

export const welcomeModuleConfigSchema = z.object({
  channelId: channelIdSchema,
  /** `text` = plain message, `embed` = classic embed, `panel` = card with thumbnail/footer/button. */
  format: z.enum(WELCOME_MESSAGE_FORMATS).default("text"),
  /** Plain content for `text`, description for `embed` and `panel`. */
  message: z.string().trim().max(LIMITS.maxModuleMessageLength).default(""),
  title: z.string().trim().max(256).default(""),
  color: hexColorSchema,
  imageUrl: httpsUrlSchema,
  thumbnailUrl: httpsUrlSchema,
  footer: z.string().trim().max(2048).default(""),
  buttonSayHi: z.boolean().default(false),
  reactions: z.array(reactionSchema).max(5).default([]),
  roleIds: z
    .array(z.string().trim().regex(SNOWFLAKE_PATTERN))
    .max(10)
    .default([]),
  dmEnabled: z.boolean().default(false),
  dmMessage: z.string().trim().max(LIMITS.maxModuleMessageLength).default(""),
  delaySeconds: z.union([z.literal(0), z.literal(10), z.literal(60), z.literal(300)]).default(0),
  ignoreNewAccountsDays: z.union([z.literal(0), z.literal(1), z.literal(7)]).default(0),
  waveMergeThreshold: z.union([z.literal(0), z.literal(5), z.literal(10), z.literal(20)]).default(0),
  autoDelete: z.enum(WELCOME_AUTO_DELETE_MODES).default("off"),
  leave: leaveBoostConfigSchema.default(DEFAULT_LEAVE),
  boost: leaveBoostConfigSchema.default(DEFAULT_LEAVE),
});
export type WelcomeModuleConfig = z.infer<typeof welcomeModuleConfigSchema>;

export const MODERATION_TIMEOUT_SECONDS = [0, 60, 300, 600, 3600, 86400] as const;
export const MODERATION_SPAM_MAX_MESSAGES = [3, 5, 10] as const;
export const MODERATION_SPAM_WINDOW_SECONDS = [5, 10, 30, 60] as const;
export const MODERATION_CAPS_PERCENT = [50, 70, 90] as const;
export const MODERATION_CAPS_MIN_LENGTH = [6, 10, 20] as const;
export const MODERATION_MAX_MENTIONS = [2, 3, 5, 10] as const;
export const MODERATION_MAX_WORDS = 100;
export const MODERATION_MAX_DOMAINS = 50;
export const MODERATION_MAX_EXEMPT = 20;

const moderationWordSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .refine((value) => !CONTROL_CHARS_TEST.test(value), {
    message: "Banned word contains control characters",
  });

const moderationWordListSchema = z
  .array(moderationWordSchema)
  .max(MODERATION_MAX_WORDS)
  .transform((values) => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const value of values) {
      const key = value.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(value);
    }
    return result;
  })
  .default([]);

const moderationDomainSchema = z
  .string()
  .trim()
  .max(253)
  .toLowerCase()
  .transform((value) => value.replace(/^www\./, "").replace(/\.$/, ""))
  .pipe(
    z
      .string()
      .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/, {
        message: "Invalid domain",
      }),
  );

const moderationDomainListSchema = z
  .array(moderationDomainSchema)
  .max(MODERATION_MAX_DOMAINS)
  .transform((values) => Array.from(new Set(values)))
  .default([]);

const moderationSnowflakeListSchema = z
  .array(z.string().trim().regex(SNOWFLAKE_PATTERN))
  .max(MODERATION_MAX_EXEMPT)
  .transform((values) => Array.from(new Set(values)))
  .default([]);

export const moderationModuleConfigSchema = z.object({
  logChannelId: channelIdSchema,
  badWordsEnabled: z.boolean().default(false),
  badWords: moderationWordListSchema,
  linksEnabled: z.boolean().default(false),
  allowDomains: moderationDomainListSchema,
  invitesEnabled: z.boolean().default(false),
  spamEnabled: z.boolean().default(false),
  spamMaxMessages: z.union([z.literal(3), z.literal(5), z.literal(10)]).default(5),
  spamWindowSeconds: z
    .union([z.literal(5), z.literal(10), z.literal(30), z.literal(60)])
    .default(10),
  capsEnabled: z.boolean().default(false),
  capsPercent: z.union([z.literal(50), z.literal(70), z.literal(90)]).default(70),
  capsMinLength: z.union([z.literal(6), z.literal(10), z.literal(20)]).default(10),
  mentionsEnabled: z.boolean().default(false),
  maxMentions: z.union([z.literal(2), z.literal(3), z.literal(5), z.literal(10)]).default(5),
  timeoutSeconds: z
    .union([
      z.literal(0),
      z.literal(60),
      z.literal(300),
      z.literal(600),
      z.literal(3600),
      z.literal(86400),
    ])
    .default(0),
  notifyUser: z.boolean().default(false),
  exemptRoleIds: moderationSnowflakeListSchema,
  exemptChannelIds: moderationSnowflakeListSchema,
});
export type ModerationModuleConfig = z.infer<typeof moderationModuleConfigSchema>;

export type ModerationRule = "badWords" | "links" | "invites" | "spam" | "caps" | "mentions";

export interface ModerationViolation {
  rule: ModerationRule;
  /** The matched banned word, invite or link hostname (data, not UI copy). */
  match?: string;
}

export interface ModerationDetectionContext {
  /** Timestamps (ms) of this member's earlier messages. When omitted, spam is not checked. */
  history?: number[];
  now?: number;
}

const emptyModuleConfigSchema = z.object({});

export interface ModuleConfigMap {
  welcome: WelcomeModuleConfig;
  moderation: ModerationModuleConfig;
  tickets: Record<string, never>;
  reaction_roles: Record<string, never>;
  levels: Record<string, never>;
}

export type ModuleConfig<K extends ModuleKey> = ModuleConfigMap[K];

export interface ModuleDefinition<K extends ModuleKey> {
  key: K;
  /** Whether the module has a runtime and config form in the dashboard. */
  available: boolean;
  schema: z.ZodTypeAny;
  defaultConfig: ModuleConfig<K>;
}

const defaultWelcomeConfig: WelcomeModuleConfig = welcomeModuleConfigSchema.parse({});
const defaultModerationConfig: ModerationModuleConfig = moderationModuleConfigSchema.parse({});

export const MODULE_DEFINITIONS: { [K in ModuleKey]: ModuleDefinition<K> } = {
  welcome: {
    key: "welcome",
    available: true,
    schema: welcomeModuleConfigSchema,
    defaultConfig: defaultWelcomeConfig,
  },
  moderation: {
    key: "moderation",
    available: true,
    schema: moderationModuleConfigSchema,
    defaultConfig: defaultModerationConfig,
  },
  tickets: {
    key: "tickets",
    available: false,
    schema: emptyModuleConfigSchema,
    defaultConfig: {},
  },
  reaction_roles: {
    key: "reaction_roles",
    available: false,
    schema: emptyModuleConfigSchema,
    defaultConfig: {},
  },
  levels: {
    key: "levels",
    available: false,
    schema: emptyModuleConfigSchema,
    defaultConfig: {},
  },
};

export function isModuleKey(value: string): value is ModuleKey {
  return (MODULE_KEYS as readonly string[]).includes(value);
}

export function defaultModuleConfig<K extends ModuleKey>(key: K): ModuleConfig<K> {
  return MODULE_DEFINITIONS[key].defaultConfig;
}

/** Parses and normalizes a stored or submitted module config. */
export function parseModuleConfig<K extends ModuleKey>(key: K, raw: unknown): ModuleConfig<K> {
  return MODULE_DEFINITIONS[key].schema.parse(raw ?? {}) as ModuleConfig<K>;
}

export type ModuleConfigIssue =
  | "module_unavailable"
  | "channel_required"
  | "rule_required"
  | "bad_words_required";

export function hasEnabledModerationRule(config: ModerationModuleConfig): boolean {
  return (
    config.badWordsEnabled ||
    config.linksEnabled ||
    config.invitesEnabled ||
    config.spamEnabled ||
    config.capsEnabled ||
    config.mentionsEnabled
  );
}

/** Returns a machine-readable reason when a module cannot be enabled yet. */
export function validateModuleForEnable<K extends ModuleKey>(
  key: K,
  config: ModuleConfig<K>,
): ModuleConfigIssue | null {
  if (!MODULE_DEFINITIONS[key].available) return "module_unavailable";
  if (key === "welcome") {
    const welcome = config as WelcomeModuleConfig;
    if (!welcome.channelId) return "channel_required";
  }
  if (key === "moderation") {
    const moderation = config as ModerationModuleConfig;
    if (!hasEnabledModerationRule(moderation)) return "rule_required";
    if (moderation.badWordsEnabled && moderation.badWords.length === 0) {
      return "bad_words_required";
    }
  }
  return null;
}

export interface ModuleMessageValues {
  /** Discord mention such as `<@123>`. */
  user: string;
  /** Discord username without the @ prefix. */
  username?: string;
  server: string;
  memberCount: number;
}

/**
 * Discord messages render mentions even inside plain text. Break @everyone and
 * @here so user-provided templates or server names can never ping the guild.
 */
export function neutralizeBroadMentions(value: string): string {
  return value.replace(BROAD_MENTION, "@\u200b$1");
}

function cleanServerName(value: string): string {
  return neutralizeBroadMentions(value.replace(CONTROL_CHARS, " ").replace(/\s+/g, " ").trim());
}

function cleanUsername(value: string): string {
  return neutralizeBroadMentions(
    value.replace(CONTROL_CHARS, " ").replace(/\s+/g, " ").trim().slice(0, 80),
  );
}

/**
 * Replaces the supported `{user}`, `{username}`, `{server}` and `{memberCount}`
 * variables in a module message template. Unknown braces are left untouched.
 */
export function renderModuleMessage(template: string, values: ModuleMessageValues): string {
  const safeTemplate = neutralizeBroadMentions(template.replace(CONTROL_CHARS, " "));
  const replacements: Record<string, string> = {
    "{user}": values.user,
    "{username}": cleanUsername(values.username ?? ""),
    "{server}": cleanServerName(values.server),
    "{memberCount}": String(values.memberCount),
  };
  return safeTemplate.replace(
    /\{(user|username|server|memberCount)\}/g,
    (match) => replacements[match] ?? match,
  );
}

/** Converts a validated `#rrggbb` colour into the integer Discord expects. */
export function parseHexColor(value: string): number {
  if (!HEX_COLOR_PATTERN.test(value)) return 0x8b5cf6;
  return Number.parseInt(value.slice(1), 16) & 0xffffff;
}

export function containsControlChars(value: string): boolean {
  return CONTROL_CHARS_TEST.test(value);
}

/* -------------------------------------------------------------------------
 * Moderation detection. Pure functions shared by the bot runtime and the
 * dashboard test preview so both always agree on what counts as a violation.
 * ---------------------------------------------------------------------- */
const ZERO_WIDTH_CHARS = /[\u200b-\u200d\u2060\ufeff]/g;
const COMBINING_MARKS = /[\u0300-\u036f]/g;
const INVITE_PATTERN =
  /(?<![\w.-])(?:(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|(?:[a-z0-9-]+\.)?discord(?:app)?\.com\/invite|discord\.me|dsc\.gg)\/[a-z0-9-]+)/i;
const URL_PATTERN = /(?<![\w@.-])(?:https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi;
const MENTION_PATTERN = /<@!?\d+>|<@&\d+>|@(?:everyone|here)\b/gi;
const LETTER_PATTERN = /\p{L}/gu;
const UPPERCASE_LETTER_PATTERN = /\p{Lu}/gu;

/** Folds case, diacritics, zero-width characters and repeated whitespace. */
export function normalizeModerationText(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .replace(ZERO_WIDTH_CHARS, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findBannedWord(content: string, words: string[]): string | null {
  const haystack = ` ${normalizeModerationText(content)} `;
  if (!haystack.trim()) return null;
  for (const word of words) {
    const needle = normalizeModerationText(word);
    if (!needle) continue;
    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}(?=$|[^\\p{L}\\p{N}])`,
      "u",
    );
    if (pattern.test(haystack)) return word;
  }
  return null;
}

function extractHostname(raw: string): string | null {
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    return new URL(candidate).hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  } catch {
    return null;
  }
}

export function isAllowedModerationDomain(host: string, allowedDomains: string[]): boolean {
  const normalizedHost = host.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  return allowedDomains.some((domain) => {
    const normalizedDomain = domain.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
    return normalizedHost === normalizedDomain || normalizedHost.endsWith(`.${normalizedDomain}`);
  });
}

function findBlockedLink(content: string, allowDomains: string[]): { match: string } | null {
  URL_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = URL_PATTERN.exec(content)) !== null) {
    const raw = match[0].replace(/[),.;!?]+$/, "");
    const host = extractHostname(raw);
    if (!host) return { match: raw.slice(0, 100) };
    if (!isAllowedModerationDomain(host, allowDomains)) return { match: host };
  }
  return null;
}

function countMentions(content: string): number {
  return content.match(MENTION_PATTERN)?.length ?? 0;
}

function isCapsFlood(content: string, percent: number, minLetters: number): boolean {
  const letters = content.match(LETTER_PATTERN)?.length ?? 0;
  if (letters < minLetters) return false;
  const upper = content.match(UPPERCASE_LETTER_PATTERN)?.length ?? 0;
  return (upper / letters) * 100 >= percent;
}

/**
 * Returns the first moderation rule a message breaks, or null when it passes.
 * The order runs from the most explicit rule to the most contextual one.
 */
export function detectModerationViolation(
  content: string,
  config: ModerationModuleConfig,
  context?: ModerationDetectionContext,
): ModerationViolation | null {
  if (config.badWordsEnabled) {
    const word = findBannedWord(content, config.badWords);
    if (word) return { rule: "badWords", match: word };
  }

  if (config.invitesEnabled) {
    const invite = INVITE_PATTERN.exec(content);
    if (invite) return { rule: "invites", match: invite[0].slice(0, 100) };
  }

  if (config.linksEnabled) {
    const link = findBlockedLink(content, config.allowDomains);
    if (link) return { rule: "links", match: link.match };
  }

  if (config.mentionsEnabled && countMentions(content) > config.maxMentions) {
    return { rule: "mentions" };
  }

  if (config.capsEnabled && isCapsFlood(content, config.capsPercent, config.capsMinLength)) {
    return { rule: "caps" };
  }

  if (config.spamEnabled && context?.history) {
    const now = context.now ?? Date.now();
    const windowMs = config.spamWindowSeconds * 1000;
    const recent = context.history.filter(
      (timestamp) => timestamp <= now && now - timestamp < windowMs,
    ).length;
    if (recent + 1 > config.spamMaxMessages) return { rule: "spam" };
  }

  return null;
}
