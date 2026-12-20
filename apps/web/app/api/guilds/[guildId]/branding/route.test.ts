import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  requireApiUser: vi.fn(async () => ({ user: { id: "user-1" } })),
  assertGuildAccess: vi.fn(async () => ({ guild: { id: "123456789" } })),
  updateDiscordGuildImage: vi.fn(async () => "updated-icon-hash"),
  logAudit: vi.fn(async () => {}),
  guildUpdate: vi.fn((_values: unknown) => ({ error: null })),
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
vi.mock("@/lib/guild-access", () => ({ assertGuildAccess: mocks.assertGuildAccess }));
vi.mock("@/lib/discord-branding", () => ({
  updateDiscordGuildImage: mocks.updateDiscordGuildImage,
}));
vi.mock("@/lib/audit", () => ({ logAudit: mocks.logAudit }));
vi.mock("@/lib/supabase/service", () => ({
  getServiceClient: () => ({
    from: () => ({
      update: (values: unknown) => {
        mocks.guildUpdate(values);
        return { eq: async () => ({ error: null }) };
      },
    }),
  }),
}));

function request(image = "data:image/jpeg;base64,/9j/4AAQSkZJRg==") {
  return new Request("http://localhost/api/guilds/123456789/branding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ assetType: "icon", image }),
  });
}

beforeEach(() => vi.clearAllMocks());

describe("apply generated guild branding", () => {
  it("updates the authorized guild and records the action", async () => {
    const response = await POST(request(), { params: { guildId: "123456789" } });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(mocks.assertGuildAccess).toHaveBeenCalledWith("user-1", "123456789");
    expect(mocks.updateDiscordGuildImage).toHaveBeenCalledWith({
      guildId: "123456789",
      assetType: "icon",
      image: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    });
    expect(mocks.guildUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ icon: "updated-icon-hash" }),
    );
    expect(mocks.logAudit).toHaveBeenCalledWith({
      actorUserId: "user-1",
      action: "guild.branding.apply",
      guildId: "123456789",
      meta: { assetType: "icon" },
    });
  });

  it("accepts uploaded PNG images", async () => {
    const response = await POST(
      request("data:image/png;base64,aGVsbG8="),
      { params: { guildId: "123456789" } },
    );

    expect(response.status).toBe(200);
    expect(mocks.updateDiscordGuildImage).toHaveBeenCalledWith({
      guildId: "123456789",
      assetType: "icon",
      image: "data:image/png;base64,aGVsbG8=",
    });
  });

  it("rejects unsupported image data URLs", async () => {
    const response = await POST(
      request("data:image/webp;base64,aGVsbG8="),
      { params: { guildId: "123456789" } },
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "invalid_input" } });
    expect(mocks.updateDiscordGuildImage).not.toHaveBeenCalled();
  });
});
