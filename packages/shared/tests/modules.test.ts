import { describe, expect, it } from "vitest";
import {
  buildModerationLogPayload,
  buildModerationWarningDm,
  buildModuleWelcomeMessage,
  buildWelcomePayload,
  formatModerationTimeout,
} from "../src/bot-i18n.js";
import {
  MODULE_DEFINITIONS,
  MODULE_KEYS,
  MODERATION_MAX_WORDS,
  defaultModuleConfig,
  detectModerationViolation,
  isAllowedModerationDomain,
  isModuleKey,
  neutralizeBroadMentions,
  parseHexColor,
  parseModuleConfig,
  renderModuleMessage,
  validateModuleForEnable,
  type ModerationModuleConfig,
} from "../src/modules.js";

describe("module registry", () => {
  it("recognizes every module key and rejects unknown ones", () => {
    for (const key of MODULE_KEYS) expect(isModuleKey(key)).toBe(true);
    expect(isModuleKey("unknown")).toBe(false);
    expect(isModuleKey("")).toBe(false);
  });

  it("marks welcome and moderation as available in this phase", () => {
    expect(MODULE_DEFINITIONS.welcome.available).toBe(true);
    expect(MODULE_DEFINITIONS.moderation.available).toBe(true);
    expect(MODULE_DEFINITIONS.tickets.available).toBe(false);
    expect(MODULE_DEFINITIONS.reaction_roles.available).toBe(false);
    expect(MODULE_DEFINITIONS.levels.available).toBe(false);
  });

  it("normalizes a welcome config and fills defaults", () => {
    const empty = parseModuleConfig("welcome", {});
    expect(empty).toMatchObject({
      channelId: "",
      message: "",
      format: "text",
      title: "",
      color: "#8b5cf6",
      imageUrl: "",
      thumbnailUrl: "",
      footer: "",
      buttonSayHi: false,
      reactions: [],
      roleIds: [],
      dmEnabled: false,
      dmMessage: "",
      delaySeconds: 0,
      ignoreNewAccountsDays: 0,
      waveMergeThreshold: 0,
      autoDelete: "off",
      leave: { enabled: false, channelId: "", message: "" },
      boost: { enabled: false, channelId: "", message: "" },
    });
    expect(
      parseModuleConfig("welcome", { channelId: " 123456789012345678 ", message: "  Ahoj  " }),
    ).toMatchObject({
      channelId: "123456789012345678",
      message: "Ahoj",
      format: "text",
    });
  });

  it("keeps legacy welcome configs readable", () => {
    const legacy = parseModuleConfig("welcome", {
      channelId: "123456789012345678",
      message: "Staré uvítání {user}",
    });
    expect(legacy.format).toBe("text");
    expect(legacy.message).toBe("Staré uvítání {user}");
    expect(legacy.leave.enabled).toBe(false);
  });

  it("accepts rich welcome settings and normalizes colour letters", () => {
    const parsed = parseModuleConfig("welcome", {
      channelId: "123456789012345678",
      format: "panel",
      title: "Vítej na {server}",
      color: "#AABBCC",
      imageUrl: "https://example.com/banner.png",
      thumbnailUrl: "",
      footer: "Gathos",
      buttonSayHi: true,
      reactions: ["👋", "🎉"],
      roleIds: ["123456789012345678"],
      dmEnabled: true,
      dmMessage: "Ahoj {username}",
      delaySeconds: 60,
      ignoreNewAccountsDays: 7,
      waveMergeThreshold: 10,
      autoDelete: "24h",
      leave: { enabled: true, channelId: "", message: "{username} odešel" },
      boost: { enabled: true, channelId: "223456789012345678", message: "Díky!" },
    });
    expect(parsed).toMatchObject({
      format: "panel",
      color: "#aabbcc",
      buttonSayHi: true,
      reactions: ["👋", "🎉"],
      roleIds: ["123456789012345678"],
      delaySeconds: 60,
      ignoreNewAccountsDays: 7,
      waveMergeThreshold: 10,
      autoDelete: "24h",
      leave: { enabled: true, channelId: "", message: "{username} odešel" },
      boost: { enabled: true, channelId: "223456789012345678", message: "Díky!" },
    });
  });

  it("rejects invalid channel IDs and overly long messages", () => {
    expect(() => parseModuleConfig("welcome", { channelId: "abc" })).toThrow();
    expect(() => parseModuleConfig("welcome", { channelId: "12" })).toThrow();
    expect(() => parseModuleConfig("welcome", { message: "x".repeat(1001) })).toThrow();
  });

  it("rejects unsafe URLs, invalid colours, too many reactions or roles and unknown options", () => {
    expect(() => parseModuleConfig("welcome", { imageUrl: "http://example.com/a.png" })).toThrow();
    expect(() => parseModuleConfig("welcome", { imageUrl: "javascript:alert(1)" })).toThrow();
    expect(() => parseModuleConfig("welcome", { color: "purple" })).toThrow();
    expect(() => parseModuleConfig("welcome", { reactions: ["1", "2", "3", "4", "5", "6"] })).toThrow();
    expect(() =>
      parseModuleConfig("welcome", { roleIds: Array.from({ length: 11 }, (_, i) => `${i + 1}`.padStart(18, "1")) }),
    ).toThrow();
    expect(() => parseModuleConfig("welcome", { roleIds: ["not-a-role"] })).toThrow();
    expect(() => parseModuleConfig("welcome", { delaySeconds: 30 })).toThrow();
    expect(() => parseModuleConfig("welcome", { autoDelete: "2h" })).toThrow();
    expect(() => parseModuleConfig("welcome", { format: "image" })).toThrow();
  });

  it("requires a channel before welcome can be enabled", () => {
    expect(validateModuleForEnable("welcome", defaultModuleConfig("welcome"))).toBe("channel_required");
    expect(
      validateModuleForEnable("welcome", {
        ...defaultModuleConfig("welcome"),
        channelId: "123456789012345678",
      }),
    ).toBeNull();
    expect(validateModuleForEnable("tickets", {})).toBe("module_unavailable");
  });
});

describe("module message rendering", () => {
  it("replaces known variables and leaves unknown braces intact", () => {
    const rendered = renderModuleMessage("Ahoj {user}, vítej na {server}! ({memberCount}) {unknown}", {
      user: "<@42>",
      server: "Minecraft SMP",
      memberCount: 120,
    });
    expect(rendered).toBe("Ahoj <@42>, vítej na Minecraft SMP! (120) {unknown}");
  });

  it("breaks broad mentions in templates and server names", () => {
    expect(neutralizeBroadMentions("ping @everyone and @here")).toBe("ping @\u200beveryone and @\u200bhere");
    const rendered = renderModuleMessage("Hi @everyone, welcome to {server}", {
      user: "<@42>",
      server: "Team @here",
      memberCount: 3,
    });
    expect(rendered).toBe("Hi @\u200beveryone, welcome to Team @\u200bhere");
  });

  it("keeps user mentions intact inside templates and replaces usernames", () => {
    const rendered = renderModuleMessage("{user} @everyone {username}", {
      user: "<@42>",
      username: "Honza @here",
      server: "Server",
      memberCount: 1,
    });
    expect(rendered).toBe("<@42> @\u200beveryone Honza @\u200bhere");
  });
});

describe("module welcome messages", () => {
  it("uses localized default templates when no custom message is set", () => {
    const cs = buildModuleWelcomeMessage("cs", {
      userId: "42",
      serverName: "Komunita",
      memberCount: 10,
    });
    const en = buildModuleWelcomeMessage("en", {
      userId: "42",
      serverName: "Community",
      memberCount: 10,
    });
    expect(cs).toContain("<@42>");
    expect(cs).toContain("Komunita");
    expect(en).toContain("<@42>");
    expect(en).toContain("Community");
    expect(en).not.toContain("Vítej");
  });

  it("prefers a custom template and falls back to Czech for unknown locales", () => {
    const custom = buildModuleWelcomeMessage("de", {
      userId: "42",
      serverName: "Server",
      memberCount: 10,
      customTemplate: "Ahoj {user}!",
    });
    expect(custom).toBe("Ahoj <@42>!");
    const fallback = buildModuleWelcomeMessage("de", {
      userId: "42",
      serverName: "Server",
      memberCount: 10,
    });
    expect(fallback).toContain("Vítej");
  });
});

describe("module welcome payloads", () => {
  const baseConfig = parseModuleConfig("welcome", { channelId: "123456789012345678" });
  const sample = {
    mention: "<@42>",
    username: "Novák_42",
    serverName: "Komunita",
    memberCount: 120,
  };

  it("parses hex colours with a safe fallback", () => {
    expect(parseHexColor("#8b5cf6")).toBe(0x8b5cf6);
    expect(parseHexColor("#000000")).toBe(0);
    expect(parseHexColor("nope")).toBe(0x8b5cf6);
  });

  it("builds a plain text join message with every variable", () => {
    const payload = buildWelcomePayload(
      "en",
      { ...baseConfig, message: "Hi {user} ({username}) on {server} #{memberCount}" },
      sample,
      "join",
    );
    expect(payload).toEqual({
      content: "Hi <@42> (Novák_42) on Komunita #120",
      embeds: [],
    });
  });

  it("builds a classic embed with title, description, colour and image", () => {
    const payload = buildWelcomePayload(
      "cs",
      {
        ...baseConfig,
        format: "embed",
        message: "Vítej na {server}!",
        title: "Ahoj {username}",
        color: "#ff5500",
        imageUrl: "https://example.com/banner.png",
        thumbnailUrl: "https://example.com/thumb.png",
        footer: "patička",
      },
      sample,
      "join",
    );
    expect(payload.content).toBe("");
    expect(payload.embeds).toEqual([
      {
        title: "Ahoj Novák_42",
        description: "Vítej na Komunita!",
        color: 0xff5500,
        image: { url: "https://example.com/banner.png" },
      },
    ]);
  });

  it("builds a panel with author, thumbnail and footer", () => {
    const payload = buildWelcomePayload(
      "cs",
      {
        ...baseConfig,
        format: "panel",
        message: "Vítej!",
        title: "Nový člen",
        thumbnailUrl: "https://example.com/thumb.png",
        footer: "Gathos • {memberCount}",
      },
      sample,
      "join",
    );
    expect(payload.embeds).toEqual([
      {
        title: "Nový člen",
        description: "Vítej!",
        color: 0x8b5cf6,
        author: { name: "Komunita" },
        thumbnail: { url: "https://example.com/thumb.png" },
        footer: { text: "Gathos • 120" },
      },
    ]);
  });

  it("uses localized defaults for leave, boost and DM messages", () => {
    const leave = buildWelcomePayload("cs", { ...baseConfig, leave: { ...baseConfig.leave, enabled: true } }, sample, "leave");
    expect(leave.content).toContain("Novák_42");
    expect(leave.content).toContain("opustil");

    const boost = buildWelcomePayload("en", { ...baseConfig, boost: { ...baseConfig.boost, enabled: true } }, sample, "boost");
    expect(boost.content).toContain("<@42>");
    expect(boost.content).toContain("Thanks for boosting");

    const dm = buildWelcomePayload("en", { ...baseConfig, dmEnabled: true }, sample, "dm");
    expect(dm.content).toContain("Hi Novák_42");
    expect(dm.content).toContain("**Komunita**");
    expect(dm.embeds).toEqual([]);
  });

  it("prefers custom leave, boost and DM templates", () => {
    const config = {
      ...baseConfig,
      dmMessage: "DM {username}",
      leave: { ...baseConfig.leave, message: "Bye {username}" },
      boost: { ...baseConfig.boost, message: "Boost {user}" },
    };
    expect(buildWelcomePayload("cs", config, sample, "leave").content).toBe("Bye Novák_42");
    expect(buildWelcomePayload("cs", config, sample, "boost").content).toBe("Boost <@42>");
    expect(buildWelcomePayload("cs", config, sample, "dm").content).toBe("DM Novák_42");
  });
});

describe("moderation module config", () => {
  it("normalizes defaults and keeps rules off until configured", () => {
    const empty = parseModuleConfig("moderation", {});
    expect(empty).toMatchObject({
      logChannelId: "",
      badWordsEnabled: false,
      badWords: [],
      linksEnabled: false,
      allowDomains: [],
      invitesEnabled: false,
      spamEnabled: false,
      spamMaxMessages: 5,
      spamWindowSeconds: 10,
      capsEnabled: false,
      capsPercent: 70,
      capsMinLength: 10,
      mentionsEnabled: false,
      maxMentions: 5,
      timeoutSeconds: 0,
      notifyUser: false,
      exemptRoleIds: [],
      exemptChannelIds: [],
    });
  });

  it("normalizes rich moderation settings, domains and duplicate entries", () => {
    const parsed = parseModuleConfig("moderation", {
      logChannelId: " 123456789012345678 ",
      badWordsEnabled: true,
      badWords: ["  Kokot ", "kokot", "Piča", "piča"],
      linksEnabled: true,
      allowDomains: ["WWW.YouTube.com", "youtube.com", "github.com."],
      invitesEnabled: true,
      spamEnabled: true,
      spamMaxMessages: 10,
      spamWindowSeconds: 30,
      capsEnabled: true,
      capsPercent: 90,
      capsMinLength: 20,
      mentionsEnabled: true,
      maxMentions: 2,
      timeoutSeconds: 3600,
      notifyUser: true,
      exemptRoleIds: ["123456789012345678", "123456789012345678"],
      exemptChannelIds: ["223456789012345678"],
    });
    expect(parsed).toMatchObject({
      logChannelId: "123456789012345678",
      badWords: ["Kokot", "Piča"],
      allowDomains: ["youtube.com", "github.com"],
      spamMaxMessages: 10,
      spamWindowSeconds: 30,
      capsPercent: 90,
      capsMinLength: 20,
      maxMentions: 2,
      timeoutSeconds: 3600,
      notifyUser: true,
      exemptRoleIds: ["123456789012345678"],
      exemptChannelIds: ["223456789012345678"],
    });
  });

  it("rejects invalid moderation values", () => {
    expect(() => parseModuleConfig("moderation", { logChannelId: "nope" })).toThrow();
    expect(() => parseModuleConfig("moderation", { badWords: ["a".repeat(65)] })).toThrow();
    expect(() =>
      parseModuleConfig("moderation", {
        badWords: Array.from({ length: MODERATION_MAX_WORDS + 1 }, (_, i) => `word${i}`),
      }),
    ).toThrow();
    expect(() => parseModuleConfig("moderation", { allowDomains: ["https://youtube.com"] })).toThrow();
    expect(() => parseModuleConfig("moderation", { spamMaxMessages: 7 })).toThrow();
    expect(() => parseModuleConfig("moderation", { timeoutSeconds: 120 })).toThrow();
    expect(() => parseModuleConfig("moderation", { exemptRoleIds: ["not-a-role"] })).toThrow();
    expect(() =>
      parseModuleConfig("moderation", {
        exemptChannelIds: Array.from({ length: 21 }, (_, i) => `${i + 1}`.padStart(18, "1")),
      }),
    ).toThrow();
  });

  it("requires at least one rule and words when the word filter is on", () => {
    expect(validateModuleForEnable("moderation", defaultModuleConfig("moderation"))).toBe(
      "rule_required",
    );
    expect(
      validateModuleForEnable("moderation", {
        ...defaultModuleConfig("moderation"),
        badWordsEnabled: true,
      }),
    ).toBe("bad_words_required");
    expect(
      validateModuleForEnable("moderation", {
        ...defaultModuleConfig("moderation"),
        badWordsEnabled: true,
        badWords: ["spam"],
      }),
    ).toBeNull();
    expect(
      validateModuleForEnable("moderation", {
        ...defaultModuleConfig("moderation"),
        linksEnabled: true,
      }),
    ).toBeNull();
  });
});

describe("moderation detection", () => {
  const base = parseModuleConfig("moderation", {});

  it("matches banned words across case, diacritics and word boundaries", () => {
    const config: ModerationModuleConfig = { ...base, badWordsEnabled: true, badWords: ["kokot", "piča"] };
    expect(detectModerationViolation("Ty KOKOT!", config)).toEqual({
      rule: "badWords",
      match: "kokot",
    });
    expect(detectModerationViolation("Pica jedna", config)?.rule).toBe("badWords");
    expect(detectModerationViolation("Picaso je malíř", config)).toBeNull();
    expect(detectModerationViolation("Kokoti všude", config)).toBeNull();
  });

  it("blocks links outside the allowed domains and subdomains", () => {
    const config: ModerationModuleConfig = {
      ...base,
      linksEnabled: true,
      allowDomains: ["youtube.com", "github.com"],
    };
    expect(isAllowedModerationDomain("m.youtube.com", config.allowDomains)).toBe(true);
    expect(isAllowedModerationDomain("youtube.com.evil.cz", config.allowDomains)).toBe(false);
    expect(detectModerationViolation("Mrkni https://youtu.be/abc", config)).toEqual({
      rule: "links",
      match: "youtu.be",
    });
    expect(detectModerationViolation("Mrkni www.youtube.com/watch?v=1", config)).toBeNull();
    expect(detectModerationViolation("Mrkni https://gist.github.com/x", config)).toBeNull();
  });

  it("blocks Discord invites and keeps them separate from general links", () => {
    const invitesOnly: ModerationModuleConfig = { ...base, invitesEnabled: true };
    expect(detectModerationViolation("Přidej se https://discord.gg/abc", invitesOnly)?.rule).toBe(
      "invites",
    );
    expect(detectModerationViolation("discord.com/invite/xyz", invitesOnly)?.rule).toBe("invites");
    expect(detectModerationViolation("https://example.com", invitesOnly)).toBeNull();
  });

  it("counts mentions, user pings, role pings and @everyone", () => {
    const config: ModerationModuleConfig = { ...base, mentionsEnabled: true, maxMentions: 2 };
    expect(detectModerationViolation("<@1> <@2> ahoj", config)).toBeNull();
    expect(detectModerationViolation("<@1> <@2> <@&3> ahoj", config)?.rule).toBe("mentions");
    expect(detectModerationViolation("<@1> <@2> @everyone", config)?.rule).toBe("mentions");
  });

  it("detects caps floods only over the minimum length and percent", () => {
    const config: ModerationModuleConfig = {
      ...base,
      capsEnabled: true,
      capsPercent: 70,
      capsMinLength: 10,
    };
    expect(detectModerationViolation("AHOJ", config)).toBeNull();
    expect(detectModerationViolation("AHOJ JAK SE MÁŠ", config)?.rule).toBe("caps");
    expect(detectModerationViolation("Ahoj jak se máš dnes", config)).toBeNull();
  });

  it("detects spam from message history within the time window", () => {
    const config: ModerationModuleConfig = {
      ...base,
      spamEnabled: true,
      spamMaxMessages: 3,
      spamWindowSeconds: 10,
    };
    const now = 100_000;
    expect(
      detectModerationViolation("ahoj", config, {
        history: [now - 9_000, now - 5_000, now - 1_000],
        now,
      })?.rule,
    ).toBe("spam");
    expect(
      detectModerationViolation("ahoj", config, {
        history: [now - 11_000, now - 5_000, now - 1_000],
        now,
      }),
    ).toBeNull();
    expect(detectModerationViolation("ahoj", config)).toBeNull();
  });
});

describe("moderation log and warning messages", () => {
  it("formats timeouts per locale", () => {
    expect(formatModerationTimeout("cs", 60)).toBe("1 minuta");
    expect(formatModerationTimeout("cs", 300)).toBe("5 minut");
    expect(formatModerationTimeout("cs", 3600)).toBe("1 hodina");
    expect(formatModerationTimeout("en", 600)).toBe("10 minutes");
    expect(formatModerationTimeout("en", 86400)).toBe("24 hours");
  });

  it("builds a localized log embed with data fields", () => {
    const payload = buildModerationLogPayload("cs", {
      rule: "links",
      match: "example.com",
      userId: "42",
      username: "Novák_42",
      channelId: "99",
      content: "Koukni https://example.com",
      deleted: true,
      timedOut: true,
      timeoutSeconds: 600,
      notified: true,
    });
    expect(payload.content).toBe("");
    expect(payload.embeds[0]).toMatchObject({
      title: "🛡️ Moderace zasáhla",
      fields: [
        { name: "Uživatel", value: "<@42> (@Novák_42)" },
        { name: "Kanál", value: "<#99>" },
        { name: "Důvod", value: "Odkaz: `example.com`" },
        { name: "Zpráva", value: "Koukni https://example.com" },
        { name: "Akce", value: "Smazáno • Timeout: 10 minut • Upozornění do DM" },
      ],
    });
  });

  it("builds an English warning DM with timeout and neutralizes broad mentions", () => {
    const dm = buildModerationWarningDm("en", {
      serverName: "Team @everyone",
      rule: "caps",
      timeoutSeconds: 300,
    });
    expect(dm).toContain("Team @\u200beveryone");
    expect(dm).toContain("ALL CAPS message");
    expect(dm).toContain("timeout for 5 minutes");
  });
});
