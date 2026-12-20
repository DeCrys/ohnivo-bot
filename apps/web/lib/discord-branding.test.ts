import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "./errors";
import { updateDiscordGuildImage } from "./discord-branding";

vi.mock("./env", () => ({ env: { DISCORD_BOT_TOKEN: "test-token" } }));

describe("updateDiscordGuildImage", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => vi.restoreAllMocks());

  it("updates the guild icon using the bot token", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), init });
      return new Response(
        JSON.stringify(init?.method === "PATCH" ? { icon: "updated-icon-hash" } : { features: [] }),
        { status: 200 },
      );
    };

    const updatedIcon = await updateDiscordGuildImage({
      guildId: "123456789",
      assetType: "icon",
      image: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      fetchImpl,
    });

    expect(updatedIcon).toBe("updated-icon-hash");
    expect(calls).toHaveLength(2);
    expect(new Headers(calls[0]?.init?.headers).get("Authorization")).toBe("Bot test-token");
    expect(calls[1]?.init?.method).toBe("PATCH");
    expect(JSON.parse(String(calls[1]?.init?.body))).toEqual({
      icon: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    });
  });

  it("does not attempt to apply banners to servers without the BANNER feature", async () => {
    let requestCount = 0;
    const fetchImpl: typeof fetch = async () => {
      requestCount += 1;
      return new Response(JSON.stringify({ features: [] }), { status: 200 });
    };

    await expect(
      updateDiscordGuildImage({
        guildId: "123456789",
        assetType: "banner",
        image: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: "discord_banner_unavailable" });
    expect(requestCount).toBe(1);
  });

  it("reports missing Discord permissions", async () => {
    let requestCount = 0;
    const fetchImpl: typeof fetch = async () => {
      requestCount += 1;
      if (requestCount === 1) {
        return new Response(JSON.stringify({ features: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({ code: 50013 }), { status: 403 });
    };

    await expect(
      updateDiscordGuildImage({
        guildId: "123456789",
        assetType: "icon",
        image: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: "discord_missing_permissions" });
    expect(new AppError("discord_missing_permissions").status).toBe(403);
  });
});
