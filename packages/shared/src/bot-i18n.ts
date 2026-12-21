import {
  neutralizeBroadMentions,
  parseHexColor,
  renderModuleMessage,
  type ModerationRule,
  type WelcomeMessageFormat,
  type WelcomeModuleConfig,
} from "./modules.js";
import type { ServerBlueprint } from "./blueprint.js";

export type BotLocale = "cs" | "en";

export interface WelcomeTemplateParams {
  serverName: string;
  ownerDiscordId?: string | null;
  rules: string[];
  blueprint: ServerBlueprint;
}

const templates: Record<BotLocale, (params: WelcomeTemplateParams) => string> = {
  cs: ({ serverName, ownerDiscordId, rules }) => {
    const mention = ownerDiscordId ? `<@${ownerDiscordId}>` : "zakladatel";
    const lines = [
      `Vítej na **${serverName}**! ✨`,
      "",
      `${mention} právě rozjel nový server s Gathosem. Tady je startovní struktura.`,
      "Projdi si kanály, představ se a rozjeď to.",
    ];
    if (rules.length > 0) {
      lines.push("", "**Pravidla, ať to tu drží pohromadě:**");
      rules.forEach((rule, index) => lines.push(`${index + 1}. ${rule}`));
    }
    lines.push("", "_Tento server postavil Gathos. Popiš, co chceš změnit, a připravíme úpravu._");
    return lines.join("\n");
  },
  en: ({ serverName, ownerDiscordId, rules }) => {
    const mention = ownerDiscordId ? `<@${ownerDiscordId}>` : "the founder";
    const lines = [
      `Welcome to **${serverName}**! ✨`,
      "",
      `${mention} just launched a new server with Gathos. Here is your starting structure.`,
      "Take a look around, introduce yourself and get things going.",
    ];
    if (rules.length > 0) {
      lines.push("", "**House rules:**");
      rules.forEach((rule, index) => lines.push(`${index + 1}. ${rule}`));
    }
    lines.push("", "_This server was built by Gathos. Describe what to change and we will adjust it._");
    return lines.join("\n");
  },
};

export function buildWelcomeMessage(
  locale: string | null | undefined,
  params: WelcomeTemplateParams,
): string {
  const normalized: BotLocale = locale === "en" ? "en" : "cs";
  const custom = params.blueprint.welcome.message.trim();
  if (custom) {
    const rulesBlock =
      params.rules.length > 0
        ? `\n\n**${normalized === "en" ? "House rules" : "Pravidla"}:**\n${params.rules
            .map((rule, index) => `${index + 1}. ${rule}`)
            .join("\n")}`
        : "";
    return `${custom.slice(0, 1800)}${rulesBlock}`.slice(0, 2000);
  }
  return templates[normalized](params).slice(0, 2000);
}

export type WelcomeMessageKind = "join" | "leave" | "boost" | "dm";

const moduleWelcomeTemplates: Record<
  BotLocale,
  Record<WelcomeMessageKind, string>
> = {
  cs: {
    join: "Vítej na serveru **{server}**, {user}! 👋 Mrkni na pravidla a představ se ostatním.",
    leave: "**{username}** opustil server. Ať se daří!",
    boost: "Díky za boost, {user}! 🚀 Server **{server}** je díky tobě ještě lepší.",
    dm: "Ahoj {username}! 👋 Vítej na serveru **{server}**. Mrkni na pravidla a představ se ostatním.",
  },
  en: {
    join: "Welcome to **{server}**, {user}! 👋 Take a look at the rules and say hi.",
    leave: "**{username}** left the server. Take care!",
    boost: "Thanks for boosting, {user}! 🚀 **{server}** is even better thanks to you.",
    dm: "Hi {username}! 👋 Welcome to **{server}**. Take a look at the rules and say hi.",
  },
};

/** Labels the bot renders on module components, localized by guild locale. */
export const moduleButtonLabels: Record<BotLocale, { sayHi: string }> = {
  cs: { sayHi: "Řekni ahoj" },
  en: { sayHi: "Say hi" },
};

export function normalizeBotLocale(locale: string | null | undefined): BotLocale {
  return locale === "en" ? "en" : "cs";
}

export interface WelcomePayloadParams {
  /** Discord mention, e.g. `<@123>`; wave summaries may join several mentions. */
  mention: string;
  username: string;
  serverName: string;
  memberCount: number;
}

export interface ModuleEmbedPayload {
  title?: string;
  description?: string;
  color?: number;
  image?: { url: string };
  thumbnail?: { url: string };
  footer?: { text: string };
  author?: { name: string };
  fields?: { name: string; value: string; inline?: boolean }[];
}

export interface ModuleMessagePayload {
  content: string;
  embeds: ModuleEmbedPayload[];
}

export function buildModuleWelcomeMessage(
  locale: string | null | undefined,
  params: { userId: string; serverName: string; memberCount: number; customTemplate?: string | null },
): string {
  const normalized = normalizeBotLocale(locale);
  const custom = params.customTemplate?.trim();
  const template = custom || moduleWelcomeTemplates[normalized].join;
  return renderModuleMessage(template, {
    user: `<@${params.userId}>`,
    username: "",
    server: params.serverName,
    memberCount: params.memberCount,
  }).slice(0, 2000);
}

function buildEmbedPayload(
  format: Exclude<WelcomeMessageFormat, "text">,
  config: WelcomeModuleConfig,
  values: { mention: string; username: string; serverName: string; memberCount: number },
  renderedTemplate: string,
): ModuleEmbedPayload {
  const embed: ModuleEmbedPayload = {
    description: renderedTemplate,
    color: parseHexColor(config.color),
  };
  if (config.title) {
    embed.title = renderModuleMessage(config.title, {
      user: values.mention,
      username: values.username,
      server: values.serverName,
      memberCount: values.memberCount,
    }).slice(0, 256);
  }
  if (config.imageUrl) embed.image = { url: config.imageUrl };
  if (format === "panel") {
    embed.author = {
      name: renderModuleMessage("{server}", {
        user: values.mention,
        username: values.username,
        server: values.serverName,
        memberCount: values.memberCount,
      }).slice(0, 256),
    };
    if (config.thumbnailUrl) embed.thumbnail = { url: config.thumbnailUrl };
    if (config.footer) {
      embed.footer = {
        text: renderModuleMessage(config.footer, {
          user: values.mention,
          username: values.username,
          server: values.serverName,
          memberCount: values.memberCount,
        }).slice(0, 2048),
      };
    }
  }
  return embed;
}

/**
 * Builds the exact Discord payload for a welcome, leave, boost or DM message.
 * Used by the bot runtime and by the dashboard preview + test DM so all three
 * stay in sync.
 */
export function buildWelcomePayload(
  locale: string | null | undefined,
  config: WelcomeModuleConfig,
  params: WelcomePayloadParams,
  kind: WelcomeMessageKind,
): ModuleMessagePayload {
  const normalized = normalizeBotLocale(locale);
  const defaults = moduleWelcomeTemplates[normalized];
  const values = {
    mention: params.mention,
    username: params.username,
    serverName: params.serverName,
    memberCount: params.memberCount,
  };
  const baseValues = {
    user: values.mention,
    username: values.username,
    server: values.serverName,
    memberCount: values.memberCount,
  };

  if (kind === "dm") {
    const template = config.dmMessage.trim() || defaults.dm;
    return {
      content: renderModuleMessage(template, baseValues).slice(0, 2000),
      embeds: [],
    };
  }

  if (kind === "leave" || kind === "boost") {
    const section = kind === "leave" ? config.leave : config.boost;
    const template = section.message.trim() || defaults[kind];
    return {
      content: renderModuleMessage(template, baseValues).slice(0, 2000),
      embeds: [],
    };
  }

  const template = config.message.trim() || defaults.join;
  const rendered = renderModuleMessage(template, baseValues).slice(0, 4000);
  if (config.format === "text") {
    return { content: rendered.slice(0, 2000), embeds: [] };
  }
  return {
    content: "",
    embeds: [buildEmbedPayload(config.format, config, values, rendered)],
  };
}

/* -------------------------------------------------------------------------
 * Moderation messages: actions in the log channel and the optional DM notice.
 * ---------------------------------------------------------------------- */
export const moderationRuleLabels: Record<BotLocale, Record<ModerationRule, string>> = {
  cs: {
    badWords: "Zakázané slovo",
    links: "Odkaz",
    invites: "Pozvánka na Discord",
    spam: "Spam",
    caps: "Text psaný velkými písmeny",
    mentions: "Příliš mnoho zmínek",
  },
  en: {
    badWords: "Banned word",
    links: "Link",
    invites: "Discord invite",
    spam: "Spam",
    caps: "ALL CAPS message",
    mentions: "Too many mentions",
  },
};

export function formatModerationTimeout(locale: string | null | undefined, seconds: number): string {
  const normalized = normalizeBotLocale(locale);
  if (normalized === "en") {
    if (seconds === 60) return "1 minute";
    if (seconds < 3600) return `${seconds / 60} minutes`;
    if (seconds === 3600) return "1 hour";
    return `${seconds / 3600} hours`;
  }
  if (seconds === 60) return "1 minuta";
  if (seconds < 3600) {
    const minutes = seconds / 60;
    return minutes >= 5 ? `${minutes} minut` : `${minutes} minuty`;
  }
  if (seconds === 3600) return "1 hodina";
  return `${seconds / 3600} hodin`;
}

const moderationLogCopy: Record<
  BotLocale,
  {
    title: string;
    description: string;
    user: string;
    channel: string;
    reason: string;
    message: string;
    actions: string;
    empty: string;
    deleted: string;
    timeout: string;
    notified: string;
    dm: (serverName: string, reason: string, timeout: string | null) => string;
  }
> = {
  cs: {
    title: "🛡️ Moderace zasáhla",
    description: "Gathos smazal zprávu podle pravidel serveru.",
    user: "Uživatel",
    channel: "Kanál",
    reason: "Důvod",
    message: "Zpráva",
    actions: "Akce",
    empty: "—",
    deleted: "Smazáno",
    timeout: "Timeout",
    notified: "Upozornění do DM",
    dm: (serverName, reason, timeout) =>
      `Ahoj! Na serveru **${serverName}** byla tvoje zpráva smazána. Důvod: ${reason}.${
        timeout ? ` Dostal/a jsi timeout na ${timeout}.` : ""
      } Mrkni na pravidla serveru, ať to funguje bez zásahů.`,
  },
  en: {
    title: "🛡️ Moderation action",
    description: "Gathos removed a message under the server rules.",
    user: "User",
    channel: "Channel",
    reason: "Reason",
    message: "Message",
    actions: "Actions",
    empty: "—",
    deleted: "Deleted",
    timeout: "Timeout",
    notified: "DM notice",
    dm: (serverName, reason, timeout) =>
      `Hi! Your message on **${serverName}** was removed. Reason: ${reason}.${
        timeout ? ` You received a timeout for ${timeout}.` : ""
      } Check the server rules to keep things smooth.`,
  },
};

export interface ModerationLogParams {
  rule: ModerationRule;
  match?: string;
  userId: string;
  username: string;
  channelId: string;
  content: string;
  deleted: boolean;
  timedOut: boolean;
  timeoutSeconds: number;
  notified: boolean;
}

export function buildModerationLogPayload(
  locale: string | null | undefined,
  params: ModerationLogParams,
): ModuleMessagePayload {
  const normalized = normalizeBotLocale(locale);
  const copy = moderationLogCopy[normalized];
  const reasonLabel = moderationRuleLabels[normalized][params.rule];
  const match = params.match?.replace(/`/g, "'").slice(0, 100);
  const content = params.content.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 500);
  const actions: string[] = [];
  if (params.deleted) actions.push(copy.deleted);
  if (params.timedOut && params.timeoutSeconds > 0) {
    actions.push(`${copy.timeout}: ${formatModerationTimeout(normalized, params.timeoutSeconds)}`);
  }
  if (params.notified) actions.push(copy.notified);

  return {
    content: "",
    embeds: [
      {
        title: copy.title,
        description: copy.description,
        color: 0xf59e0b,
        fields: [
          {
            name: copy.user,
            value: `<@${params.userId}> (@${params.username.slice(0, 32)})`,
          },
          { name: copy.channel, value: `<#${params.channelId}>` },
          {
            name: copy.reason,
            value: match ? `${reasonLabel}: \`${match}\`` : reasonLabel,
          },
          { name: copy.message, value: content || copy.empty },
          { name: copy.actions, value: actions.join(" • ") || copy.empty },
        ],
      },
    ],
  };
}

export function buildModerationWarningDm(
  locale: string | null | undefined,
  params: { serverName: string; rule: ModerationRule; timeoutSeconds?: number },
): string {
  const normalized = normalizeBotLocale(locale);
  const copy = moderationLogCopy[normalized];
  const timeout =
    params.timeoutSeconds && params.timeoutSeconds > 0
      ? formatModerationTimeout(normalized, params.timeoutSeconds)
      : null;
  return copy
    .dm(
      neutralizeBroadMentions(params.serverName.replace(/\s+/g, " ").trim().slice(0, 100)),
      moderationRuleLabels[normalized][params.rule],
      timeout,
    )
    .slice(0, 2000);
}

export const botMessages = {
  cs: {
    applyStarted: "Stavím tvůj server…",
    applyCompleted: "Server je hotový. ✨",
    applyFailed: "Něco se pokazilo, vrácení změn dokončeno.",
    missingPermissions:
      "Bot nemá dostatečná oprávnění. Dej mu prosím Manage Channels, Manage Roles a Send Messages.",
    guildMissing: "Server už neexistuje nebo mě z něj někdo vyhodil.",
  },
  en: {
    applyStarted: "Building your server…",
    applyCompleted: "Your server is ready. ✨",
    applyFailed: "Something went wrong, rollback finished.",
    missingPermissions:
      "The bot is missing permissions. Please grant Manage Channels, Manage Roles and Send Messages.",
    guildMissing: "The server no longer exists or the bot was removed.",
  },
} as const;
