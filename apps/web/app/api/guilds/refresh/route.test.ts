import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  requireApiUser: vi.fn(async () => ({
    user: { id: "user-1" },
    discordAccessToken: "token-1",
  })),
  syncUserGuilds: vi.fn(async () => 3),
  getManagedGuilds: vi.fn(async () => [
    { id: "guild-1", bot_present: true },
    { id: "guild-2", bot_present: false },
    { id: "guild-3", bot_present: false },
  ]),
  checkBotPresence: vi.fn(async (guildId: string) => {
    if (guildId === "guild-1") return true;
    if (guildId === "guild-2") return false;
    return null;
  }),
  updates: [] as Array<{
    table: string;
    values: Record<string, unknown>;
    column: string;
    value: string;
  }>,
  assertSameOrigin: vi.fn(),
}));

vi.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: ResponseInit) => ({
      json: async () => body,
      status: init?.status ?? 200,
    }),
  },
}));
vi.mock("@/lib/auth/session", () => ({ requireApiUser: mocks.requireApiUser }));
vi.mock("@/lib/discord", () => ({
  checkBotPresence: mocks.checkBotPresence,
  syncUserGuilds: mocks.syncUserGuilds,
}));
vi.mock("@/lib/guilds", () => ({ getManagedGuilds: mocks.getManagedGuilds }));
vi.mock("@/lib/http", () => ({
  assertSameOrigin: mocks.assertSameOrigin,
  errorResponse: vi.fn((error: unknown) => ({
    json: async () => ({ error: String(error) }),
    status: 500,
  })),
}));
vi.mock("@/lib/supabase/service", () => ({
  getServiceClient: () => ({
    from: (table: string) => ({
      update: (values: Record<string, unknown>) => ({
        eq: async (column: string, value: string) => {
          mocks.updates.push({ table, values, column, value });
          return { error: null };
        },
      }),
    }),
  }),
}));

function request() {
  return new Request("http://localhost/api/guilds/refresh", { method: "POST" });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updates.length = 0;
});

describe("refresh guilds", () => {
  it("syncs guilds and rechecks bot presence for every managed server", async () => {
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, count: 3 });
    expect(mocks.assertSameOrigin).toHaveBeenCalledWith(expect.any(Request));
    expect(mocks.syncUserGuilds).toHaveBeenCalledWith("user-1", "token-1");
    expect(mocks.getManagedGuilds).toHaveBeenCalledWith("user-1");
    expect(mocks.checkBotPresence).toHaveBeenCalledTimes(3);
    expect(
      mocks.checkBotPresence.mock.calls.map(([guildId]) => guildId).sort(),
    ).toEqual(["guild-1", "guild-2", "guild-3"]);

    expect(mocks.updates).toHaveLength(2);
    expect(
      mocks.updates.map((update) => [update.value, update.values.bot_present]),
    ).toEqual(
      expect.arrayContaining([
        ["guild-1", true],
        ["guild-2", false],
      ]),
    );

    const checkedAt = mocks.updates[0]?.values.bot_present_checked_at;
    expect(typeof checkedAt).toBe("string");
    expect(
      mocks.updates.every(
        (update) =>
          update.table === "guilds" &&
          update.column === "id" &&
          update.values.bot_present_checked_at === checkedAt,
      ),
    ).toBe(true);
  });
});
