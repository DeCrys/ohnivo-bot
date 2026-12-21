import {
  buildModerationLogPayload,
  buildModerationWarningDm,
  buildWelcomePayload,
  detectModerationViolation,
  moduleButtonLabels,
  normalizeBotLocale,
  parseModuleConfig,
  type ModerationModuleConfig,
  type ModuleMessagePayload,
  type WelcomeModuleConfig,
} from "@ohnivo/shared";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionFlagsBits,
  type Guild,
  type GuildMember,
  type Interaction,
  type Message,
  type PartialGuildMember,
} from "discord.js";
import { logger } from "./logger.js";
import { supabase } from "./supabase.js";

/** Dashboard saves are picked up within this window without a bot restart. */
const MODULE_CACHE_TTL_MS = 15_000;
const SAY_HI_BUTTON_PATTERN = /^gathos:welcome:hi:(\d+)$/;
const WAVE_DEBOUNCE_MS = 4_000;
const WAVE_WINDOW_MS = 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;

interface CachedModules {
  expiresAt: number;
  enabled: Map<string, unknown>;
}

const moduleCache = new Map<string, CachedModules>();

async function loadEnabledModuleConfigs(guildId: string): Promise<Map<string, unknown>> {
  const cached = moduleCache.get(guildId);
  if (cached && cached.expiresAt > Date.now()) return cached.enabled;

  const { data, error } = await supabase
    .from("guild_modules")
    .select("module_key, config")
    .eq("guild_id", guildId)
    .eq("enabled", true);
  if (error) {
    logger.warn(`Could not load enabled modules (${guildId})`, error.message);
    return cached?.enabled ?? new Map();
  }

  const enabled = new Map<string, unknown>();
  for (const row of data ?? []) {
    if (typeof row.module_key === "string") enabled.set(row.module_key, row.config);
  }
  moduleCache.set(guildId, { expiresAt: Date.now() + MODULE_CACHE_TTL_MS, enabled });
  return enabled;
}

async function loadWelcomeConfig(guildId: string): Promise<WelcomeModuleConfig | null> {
  const enabled = await loadEnabledModuleConfigs(guildId);
  if (!enabled.has("welcome")) return null;
  try {
    return parseModuleConfig("welcome", enabled.get("welcome"));
  } catch (error) {
    logger.warn(`Invalid welcome module config (${guildId})`, error);
    return null;
  }
}

async function loadModerationConfig(guildId: string): Promise<ModerationModuleConfig | null> {
  const enabled = await loadEnabledModuleConfigs(guildId);
  if (!enabled.has("moderation")) return null;
  try {
    return parseModuleConfig("moderation", enabled.get("moderation"));
  } catch (error) {
    logger.warn(`Invalid moderation module config (${guildId})`, error);
    return null;
  }
}

async function loadGuildLocale(guildId: string, fallbackLocale: string): Promise<"cs" | "en"> {
  const { data, error } = await supabase
    .from("guilds")
    .select("locale")
    .eq("id", guildId)
    .maybeSingle();
  if (error) {
    logger.warn(`Could not load guild locale (${guildId})`, error.message);
  } else if (data?.locale === "cs" || data?.locale === "en") {
    return data.locale;
  }
  return normalizeBotLocale(fallbackLocale.toLowerCase().startsWith("en") ? "en" : "cs");
}

interface SendableChannel {
  send: (options: {
    content?: string;
    embeds?: EmbedBuilder[];
    components?: ActionRowBuilder<ButtonBuilder>[];
    allowedMentions?: { parse: never[]; users?: string[] };
  }) => Promise<SentMessage>;
}

interface SentMessage {
  delete: () => Promise<unknown>;
  react: (emoji: string) => Promise<unknown>;
}

async function resolveTextChannel(guild: Guild, channelId: string): Promise<SendableChannel | null> {
  if (!channelId) return null;
  const channel = await guild.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isTextBased() || !("send" in channel)) return null;
  return channel as unknown as SendableChannel;
}

function toEmbedBuilders(payload: ModuleMessagePayload): EmbedBuilder[] {
  return payload.embeds.map((embed) => {
    const builder = new EmbedBuilder();
    if (embed.title) builder.setTitle(embed.title);
    if (embed.description) builder.setDescription(embed.description);
    if (typeof embed.color === "number") builder.setColor(embed.color);
    if (embed.image?.url) builder.setImage(embed.image.url);
    if (embed.thumbnail?.url) builder.setThumbnail(embed.thumbnail.url);
    if (embed.footer?.text) builder.setFooter({ text: embed.footer.text });
    if (embed.author?.name) builder.setAuthor({ name: embed.author.name });
    if (embed.fields?.length) builder.addFields(embed.fields);
    return builder;
  });
}

function buildSayHiRow(guildId: string, locale: "cs" | "en"): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`gathos:welcome:hi:${guildId}`)
      .setLabel(moduleButtonLabels[locale].sayHi)
      .setEmoji("👋")
      .setStyle(ButtonStyle.Secondary),
  );
}

/* -------------------------------------------------------------------------
 * Auto-delete tracking. Welcome message IDs live in memory for the current
 * bot process; old messages from before a restart are left alone.
 * ---------------------------------------------------------------------- */
const trackedWelcomeMessages = new Map<string, Set<SentMessage>>();

function autoDeleteDelayMs(mode: WelcomeModuleConfig["autoDelete"]): number | null {
  if (mode === "1h") return 60 * 60 * 1000;
  if (mode === "24h") return 24 * 60 * 60 * 1000;
  if (mode === "7d") return 7 * DAY_MS;
  return null;
}

async function deleteTrackedWelcomeMessages(guildId: string): Promise<void> {
  const tracked = trackedWelcomeMessages.get(guildId);
  if (!tracked) return;
  trackedWelcomeMessages.delete(guildId);
  for (const message of tracked) {
    await message.delete().catch(() => undefined);
  }
}

function trackWelcomeMessage(
  guildId: string,
  message: SentMessage,
  mode: WelcomeModuleConfig["autoDelete"],
): void {
  if (mode === "off") return;
  let tracked = trackedWelcomeMessages.get(guildId);
  if (!tracked) {
    tracked = new Set();
    trackedWelcomeMessages.set(guildId, tracked);
  }
  tracked.add(message);
  const delay = autoDeleteDelayMs(mode);
  if (delay === null) return;
  const timer = setTimeout(() => {
    const set = trackedWelcomeMessages.get(guildId);
    set?.delete(message);
    if (set && set.size === 0) trackedWelcomeMessages.delete(guildId);
    void message.delete().catch(() => undefined);
  }, delay);
  timer.unref?.();
}

/* -------------------------------------------------------------------------
 * Join flow: roles, DM, delay, new-account filter and wave merging.
 * ---------------------------------------------------------------------- */
interface JoinWave {
  timestamps: number[];
  queued: GuildMember[];
  flushTimer: NodeJS.Timeout | null;
}

const joinWaves = new Map<string, JoinWave>();

function getJoinWave(guildId: string): JoinWave {
  let wave = joinWaves.get(guildId);
  if (!wave) {
    wave = { timestamps: [], queued: [], flushTimer: null };
    joinWaves.set(guildId, wave);
  }
  return wave;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref?.();
  });
}

async function fetchStillMember(guild: Guild, memberId: string): Promise<GuildMember | null> {
  return guild.members.fetch(memberId).catch(() => null);
}

async function sendJoinWelcome(
  guild: Guild,
  config: WelcomeModuleConfig,
  members: GuildMember[],
  locale: "cs" | "en",
): Promise<void> {
  if (members.length === 0) return;
  const channel = await resolveTextChannel(guild, config.channelId);
  if (!channel) {
    logger.warn(`Welcome channel ${config.channelId} is unavailable (${guild.id})`);
    return;
  }

  const payload = buildWelcomePayload(
    locale,
    config,
    {
      mention: members.map((member) => `<@${member.id}>`).join(" "),
      username: members.map((member) => member.user.username).join(", "),
      serverName: guild.name,
      memberCount: guild.memberCount,
    },
    "join",
  );

  if (config.autoDelete === "on_new") {
    await deleteTrackedWelcomeMessages(guild.id);
  }

  let message: SentMessage;
  try {
    message = await channel.send({
      content: payload.content || undefined,
      embeds: toEmbedBuilders(payload),
      components: config.buttonSayHi ? [buildSayHiRow(guild.id, locale)] : undefined,
      allowedMentions: { users: members.map((member) => member.id), parse: [] },
    });
  } catch (error) {
    logger.warn(`Could not send welcome message (${guild.id})`, error);
    return;
  }

  for (const emoji of config.reactions) {
    await message.react(emoji).catch((error: unknown) => {
      logger.warn(`Could not add welcome reaction "${emoji}" (${guild.id})`, error);
    });
  }

  trackWelcomeMessage(guild.id, message, config.autoDelete);
}

async function handleMemberJoin(member: GuildMember): Promise<void> {
  if (member.user.bot) return;
  const config = await loadWelcomeConfig(member.guild.id);
  if (!config) return;

  if (config.roleIds.length > 0) {
    await member.roles.add(config.roleIds).catch((error: unknown) => {
      logger.warn(`Could not add join roles (${member.guild.id}/${member.id})`, error);
    });
  }

  const accountAge = Date.now() - member.user.createdTimestamp;
  if (config.ignoreNewAccountsDays > 0 && accountAge < config.ignoreNewAccountsDays * DAY_MS) {
    return;
  }

  const locale = await loadGuildLocale(member.guild.id, member.guild.preferredLocale);

  if (config.dmEnabled) {
    const dmPayload = buildWelcomePayload(
      locale,
      config,
      {
        mention: `<@${member.id}>`,
        username: member.user.username,
        serverName: member.guild.name,
        memberCount: member.guild.memberCount,
      },
      "dm",
    );
    await member
      .send({
        content: dmPayload.content || undefined,
        embeds: toEmbedBuilders(dmPayload),
        allowedMentions: { users: [member.id], parse: [] },
      })
      .catch((error: unknown) => {
        logger.warn(`Could not send welcome DM (${member.guild.id}/${member.id})`, error);
      });
  }

  let current: GuildMember = member;
  if (config.delaySeconds > 0) {
    await wait(config.delaySeconds * 1000);
    const fresh = await fetchStillMember(member.guild, member.id);
    if (!fresh) return;
    current = fresh;
  }

  const wave = getJoinWave(member.guild.id);
  const now = Date.now();
  wave.timestamps = wave.timestamps.filter((timestamp) => now - timestamp < WAVE_WINDOW_MS);
  wave.timestamps.push(now);

  if (config.waveMergeThreshold > 0 && wave.timestamps.length >= config.waveMergeThreshold) {
    wave.queued.push(current);
    if (wave.flushTimer) clearTimeout(wave.flushTimer);
    wave.flushTimer = setTimeout(() => {
      wave.flushTimer = null;
      wave.timestamps = [];
      const queued = wave.queued.splice(0);
      if (queued.length === 0) return;
      const guild = queued[0]!.guild;
      const membersToWelcome = queued;
      void (async () => {
        const present = (
          await Promise.all(membersToWelcome.map((item) => fetchStillMember(guild, item.id)))
        ).filter((item): item is GuildMember => item !== null);
        if (present.length > 0) {
          await sendJoinWelcome(guild, config, present, locale);
        }
      })().catch((error: unknown) => {
        logger.error(`Welcome wave failed (${guild.id})`, error);
      });
    }, WAVE_DEBOUNCE_MS);
    wave.flushTimer.unref?.();
    return;
  }

  await sendJoinWelcome(member.guild, config, [current], locale);
}

export async function handleGuildMemberAdd(member: GuildMember): Promise<void> {
  try {
    await handleMemberJoin(member);
  } catch (error) {
    logger.error(`Module handler failed on member join (${member.guild.id})`, error);
  }
}

async function sendSimpleModuleMessage(
  guild: Guild,
  channelId: string,
  payload: ModuleMessagePayload,
): Promise<void> {
  const channel = await resolveTextChannel(guild, channelId);
  if (!channel) {
    logger.warn(`Module channel ${channelId} is unavailable (${guild.id})`);
    return;
  }
  try {
    await channel.send({
      content: payload.content || undefined,
      embeds: toEmbedBuilders(payload),
      allowedMentions: { users: [], parse: [] },
    });
  } catch (error) {
    logger.warn(`Could not send module message (${guild.id})`, error);
  }
}

export async function handleGuildMemberRemove(
  member: GuildMember | PartialGuildMember,
): Promise<void> {
  try {
    if (member.user?.bot) return;
    const config = await loadWelcomeConfig(member.guild.id);
    if (!config?.leave.enabled) return;
    const channelId = config.leave.channelId || config.channelId;
    if (!channelId) return;
    const locale = await loadGuildLocale(member.guild.id, member.guild.preferredLocale);
    const payload = buildWelcomePayload(
      locale,
      config,
      {
        mention: `<@${member.id}>`,
        username: member.user?.username ?? member.id,
        serverName: member.guild.name,
        memberCount: member.guild.memberCount,
      },
      "leave",
    );
    await sendSimpleModuleMessage(member.guild, channelId, payload);
  } catch (error) {
    logger.error(`Module handler failed on member leave (${member.guild.id})`, error);
  }
}

export async function handleGuildMemberUpdate(
  oldMember: GuildMember | PartialGuildMember,
  newMember: GuildMember | PartialGuildMember,
): Promise<void> {
  try {
    const wasBoosting = Boolean(oldMember.premiumSinceTimestamp);
    const isBoosting = Boolean(newMember.premiumSinceTimestamp);
    if (wasBoosting || !isBoosting) return;
    if (newMember.user?.bot) return;
    const config = await loadWelcomeConfig(newMember.guild.id);
    if (!config?.boost.enabled) return;
    const channelId = config.boost.channelId || config.channelId;
    if (!channelId) return;
    const locale = await loadGuildLocale(newMember.guild.id, newMember.guild.preferredLocale);
    const payload = buildWelcomePayload(
      locale,
      config,
      {
        mention: `<@${newMember.id}>`,
        username: newMember.user?.username ?? newMember.id,
        serverName: newMember.guild.name,
        memberCount: newMember.guild.memberCount,
      },
      "boost",
    );
    await sendSimpleModuleMessage(newMember.guild, channelId, payload);
  } catch (error) {
    logger.error(`Module handler failed on member update (${newMember.guild.id})`, error);
  }
}

/* -------------------------------------------------------------------------
 * Moderation runtime: content checks, exemptions, timeout, DM and log.
 * Per-member message timestamps live in memory for the current bot process.
 * ---------------------------------------------------------------------- */
const MODERATION_HISTORY_WINDOW_MS = 60_000;
const moderationHistory = new Map<string, number[]>();

const moderationHistoryPruner = setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of moderationHistory) {
    if (!timestamps.some((timestamp) => now - timestamp < MODERATION_HISTORY_WINDOW_MS)) {
      moderationHistory.delete(key);
    }
  }
}, MODERATION_HISTORY_WINDOW_MS);
moderationHistoryPruner.unref?.();

function isModerationExempt(
  message: Message,
  member: GuildMember,
  config: ModerationModuleConfig,
): boolean {
  if (message.guild?.ownerId === member.id) return true;
  if (
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageMessages)
  ) {
    return true;
  }
  if (config.exemptChannelIds.length > 0) {
    if (config.exemptChannelIds.includes(message.channelId)) return true;
    const parentId = message.channel.isThread() ? message.channel.parentId : null;
    if (parentId && config.exemptChannelIds.includes(parentId)) return true;
  }
  if (
    config.exemptRoleIds.length > 0 &&
    member.roles.cache.some((role) => config.exemptRoleIds.includes(role.id))
  ) {
    return true;
  }
  return false;
}

export async function handleMessageCreate(message: Message): Promise<void> {
  try {
    if (!message.guild || !message.member) return;
    if (message.author.bot || message.webhookId || message.system) return;
    const content = message.content;
    if (!content.trim()) return;

    const config = await loadModerationConfig(message.guild.id);
    if (!config) return;
    if (isModerationExempt(message, message.member, config)) return;

    const now = Date.now();
    const key = `${message.guild.id}:${message.author.id}`;
    const history = (moderationHistory.get(key) ?? []).filter(
      (timestamp) => now - timestamp < MODERATION_HISTORY_WINDOW_MS,
    );
    const violation = detectModerationViolation(content, config, { history, now });
    history.push(now);
    moderationHistory.set(key, history);
    if (!violation) return;

    const locale = await loadGuildLocale(message.guild.id, message.guild.preferredLocale);

    let deleted = false;
    try {
      await message.delete();
      deleted = true;
    } catch (error) {
      logger.warn(
        `Could not delete moderated message (${message.guild.id}/${message.channelId})`,
        error,
      );
    }

    let timedOut = false;
    if (config.timeoutSeconds > 0) {
      try {
        await message.member.timeout(
          config.timeoutSeconds * 1000,
          `Gathos moderation: ${violation.rule}`,
        );
        timedOut = true;
      } catch (error) {
        logger.warn(
          `Could not time out moderated member (${message.guild.id}/${message.author.id})`,
          error,
        );
      }
    }

    let notified = false;
    if (config.notifyUser) {
      const dm = buildModerationWarningDm(locale, {
        serverName: message.guild.name,
        rule: violation.rule,
        timeoutSeconds: timedOut ? config.timeoutSeconds : 0,
      });
      try {
        await message.member.send({
          content: dm,
          allowedMentions: { parse: [], users: [] },
        });
        notified = true;
      } catch (error) {
        logger.warn(
          `Could not DM moderated member (${message.guild.id}/${message.author.id})`,
          error,
        );
      }
    }

    if (config.logChannelId) {
      const channel = await resolveTextChannel(message.guild, config.logChannelId);
      if (!channel) {
        logger.warn(
          `Moderation log channel ${config.logChannelId} is unavailable (${message.guild.id})`,
        );
        return;
      }
      const payload = buildModerationLogPayload(locale, {
        rule: violation.rule,
        match: violation.match,
        userId: message.author.id,
        username: message.author.username,
        channelId: message.channelId,
        content,
        deleted,
        timedOut,
        timeoutSeconds: config.timeoutSeconds,
        notified,
      });
      try {
        await channel.send({
          content: payload.content || undefined,
          embeds: toEmbedBuilders(payload),
          allowedMentions: { parse: [], users: [] },
        });
      } catch (error) {
        logger.warn(`Could not send moderation log (${message.guild.id})`, error);
      }
    }
  } catch (error) {
    logger.error(`Module handler failed on message create (${message.guild?.id ?? "dm"})`, error);
  }
}

export async function handleModuleInteraction(interaction: Interaction): Promise<void> {
  if (!interaction.isButton()) return;
  if (!SAY_HI_BUTTON_PATTERN.test(interaction.customId)) return;
  try {
    await interaction.reply({
      content: `👋 <@${interaction.user.id}>`,
      allowedMentions: { users: [interaction.user.id], parse: [] },
    });
  } catch (error) {
    logger.warn(`Welcome say-hi button failed (${interaction.guildId ?? "dm"})`, error);
  }
}
