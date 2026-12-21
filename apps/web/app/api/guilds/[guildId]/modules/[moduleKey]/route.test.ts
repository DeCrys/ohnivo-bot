import { beforeEach, describe, expect, it, vi } from "vitest";
import { PUT } from "./route";

const mocks = vi.hoisted(() => ({
  requireApiUser: vi.fn(async () => ({ user: { id: "user-1" } })),
  assertGuildAccess: vi.fn(async () => ({ guild: { id: "123456789" } })),
  logAudit: vi.fn(async () => {}),
  upsert: vi.fn(
    async (_values: unknown, _options: unknown): Promise<{ error: { code?: string; message?: string } | null }> => ({
      error: null,
    }),
  ),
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
vi.mock("@/lib/guild-access", () => ({
  assertGuildAccess: mocks.assertGuildAccess,
  isValidGuildId: (id: string) => /^\d{5,25}$/.test(id),
}));
vi.mock("@/lib/audit", () => ({ logAudit: mocks.logAudit }));
vi.mock("@/lib/supabase/service", () => ({
  getServiceClient: () => ({
    from: () => ({
      upsert: (values: unknown, options: unknown) => mocks.upsert(values, options),
    }),
  }),
}));

function request(body: unknown) {
  return new Request("http://localhost/api/guilds/123456789/modules/welcome", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const params = (moduleKey: string) => ({ params: { guildId: "123456789", moduleKey } });

beforeEach(() => vi.clearAllMocks());

describe("update guild module", () => {
  it("saves a valid welcome config and records the change", async () => {
    const response = await PUT(
      request({
        enabled: true,
        config: { channelId: "123456789012345678", message: " Ahoj {user}! " },
      }),
      params("welcome"),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      enabled: true,
      config: { channelId: "123456789012345678", message: "Ahoj {user}!" },
    });
    expect(mocks.assertGuildAccess).toHaveBeenCalledWith("user-1", "123456789");
    expect(mocks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        guild_id: "123456789",
        module_key: "welcome",
        enabled: true,
        config: expect.objectContaining({
          channelId: "123456789012345678",
          message: "Ahoj {user}!",
          format: "text",
          leave: { enabled: false, channelId: "", message: "" },
        }),
        updated_by: "user-1",
      }),
      { onConflict: "guild_id,module_key" },
    );
    expect(mocks.logAudit).toHaveBeenCalledWith({
      actorUserId: "user-1",
      action: "guild.module.update",
      guildId: "123456789",
      meta: { moduleKey: "welcome", enabled: true },
    });
  });

  it("allows saving a disabled module without a channel", async () => {
    const response = await PUT(
      request({ enabled: false, config: { channelId: "", message: "" } }),
      params("welcome"),
    );
    expect(response.status).toBe(200);
    expect(mocks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: false }),
      { onConflict: "guild_id,module_key" },
    );
  });

  it("refuses to enable welcome without a channel", async () => {
    const response = await PUT(
      request({ enabled: true, config: { channelId: "", message: "Ahoj" } }),
      params("welcome"),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "invalid_input", detail: { reason: "channel_required" } },
    });
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it("saves a valid moderation config and refuses to enable without a rule", async () => {
    const response = await PUT(
      request({
        enabled: true,
        config: {
          logChannelId: "123456789012345678",
          badWordsEnabled: true,
          badWords: [" spam ", "SPAM"],
          timeoutSeconds: 600,
          notifyUser: true,
        },
      }),
      params("moderation"),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      enabled: true,
      config: {
        logChannelId: "123456789012345678",
        badWords: ["spam"],
        timeoutSeconds: 600,
        notifyUser: true,
        capsEnabled: false,
      },
    });
    expect(mocks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ module_key: "moderation", enabled: true }),
      { onConflict: "guild_id,module_key" },
    );

    const withoutRule = await PUT(
      request({ enabled: true, config: { logChannelId: "123456789012345678" } }),
      params("moderation"),
    );
    expect(withoutRule.status).toBe(400);
    expect(await withoutRule.json()).toMatchObject({
      error: { code: "invalid_input", detail: { reason: "rule_required" } },
    });
  });

  it("rejects malformed channel ids", async () => {
    const response = await PUT(
      request({ enabled: true, config: { channelId: "not-a-channel", message: "" } }),
      params("welcome"),
    );
    expect(response.status).toBe(400);
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it("rejects modules that are not available yet", async () => {
    const response = await PUT(request({ enabled: true, config: {} }), params("tickets"));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "invalid_input", detail: { reason: "module_unavailable" } },
    });
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it("returns 404 for unknown module keys", async () => {
    const response = await PUT(request({ enabled: true }), params("nope"));
    expect(response.status).toBe(404);
    expect(mocks.assertGuildAccess).not.toHaveBeenCalled();
  });

  it("reports 503 when the guild_modules table has not been migrated yet", async () => {
    mocks.upsert.mockResolvedValueOnce({
      error: {
        code: "PGRST205",
        message: "Could not find the table 'public.guild_modules' in the schema cache",
      },
    });
    const response = await PUT(
      request({ enabled: true, config: { channelId: "123456789012345678", message: "" } }),
      params("welcome"),
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      error: { code: "module_not_ready", detail: { reason: "not_ready" } },
    });
    expect(mocks.logAudit).not.toHaveBeenCalled();
  });
});
