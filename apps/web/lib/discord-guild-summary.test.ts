import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./env", () => ({ env: { DISCORD_BOT_TOKEN: "test-token" } }));
vi.mock("./supabase/service", () => ({ getServiceClient: vi.fn() }));

import { getGuildDiscordSummary, serializeGuildSummary } from "./discord-guild-summary";
import { guildBannerUrl } from "./discord";

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("serializeGuildSummary", () => {
  it("maps Discord payloads to card stats", () => {
    expect(
      serializeGuildSummary(
        { id: "111", banner: "banner_hash", approximate_member_count: 1234 },
        [
          { id: "a", type: 0 },
          { id: "b", type: 4 },
          { id: "c", type: 2 },
          { id: "d", type: 15 },
        ],
        [{ id: "111" }, { id: "222" }, { id: "333" }],
      ),
    ).toEqual({
      banner: "banner_hash",
      members: 1234,
      channels: 3,
      roles: 2,
    });
  });

  it("keeps unavailable counts as null instead of inventing numbers", () => {
    expect(serializeGuildSummary({ id: "111" }, undefined, undefined)).toEqual({
      banner: null,
      members: null,
      channels: null,
      roles: null,
    });
    expect(serializeGuildSummary({ nope: true }, [], [])).toBeNull();
  });
});

describe("guildBannerUrl", () => {
  it("builds the Discord CDN URL and handles missing or animated banners", () => {
    expect(guildBannerUrl("111", "abc", 512)).toBe(
      "https://cdn.discordapp.com/banners/111/abc.png?size=512",
    );
    expect(guildBannerUrl("111", "a_abc", 512)).toBe(
      "https://cdn.discordapp.com/banners/111/a_abc.gif?size=512",
    );
    expect(guildBannerUrl("111", null)).toBeNull();
  });
});

describe("getGuildDiscordSummary", () => {
  it("questions Discord with counts and bot auth, then caches the result", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/guilds/900000000000000001?with_counts=true")) {
        return jsonResponse({
          id: "900000000000000001",
          banner: "banner_hash",
          approximate_member_count: 42,
        });
      }
      if (url.endsWith("/channels")) {
        return jsonResponse([{ id: "c1", type: 0 }]);
      }
      if (url.endsWith("/roles")) {
        return jsonResponse([{ id: "900000000000000001" }, { id: "r1" }]);
      }
      return jsonResponse({}, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const first = await getGuildDiscordSummary("900000000000000001");
    const second = await getGuildDiscordSummary("900000000000000001");

    expect(first).toEqual({ banner: "banner_hash", members: 42, channels: 1, roles: 1 });
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({
      Authorization: "Bot test-token",
    });
  });

  it("returns null when the bot is not on the server", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ message: "Missing Access" }, 403));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getGuildDiscordSummary("900000000000000002")).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
