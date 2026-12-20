import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  requireApiUser: vi.fn(async () => ({ user: { id: "user-1" } })),
  assertGuildAccess: vi.fn(async () => ({ guild: { id: "guild-1" } })),
  generateImage: vi.fn(async () => ({
    dataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    width: 512,
    height: 512,
    model: "@cf/black-forest-labs/flux-2-klein-4b",
  })),
  getCreditBalance: vi.fn(async () => 100),
  spendCredits: vi.fn(async () => 40),
  grantCredits: vi.fn(async () => 100),
  assertAiRateLimit: vi.fn(async () => {}),
  recordAiUsage: vi.fn(async () => {}),
  logAudit: vi.fn(async () => {}),
}));

vi.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: ResponseInit) => ({
      json: async () => body,
      status: init?.status ?? 200,
    }),
  },
}));
vi.mock("@/lib/auth/session", () => ({
  requireApiUser: mocks.requireApiUser,
}));
vi.mock("@/lib/guild-access", () => ({
  assertGuildAccess: mocks.assertGuildAccess,
}));
vi.mock("@/lib/ai/image-generator", () => ({
  generateImage: mocks.generateImage,
}));
vi.mock("@/lib/credits", () => ({
  getCreditBalance: mocks.getCreditBalance,
  spendCredits: mocks.spendCredits,
  grantCredits: mocks.grantCredits,
}));
vi.mock("@/lib/rate-limit", () => ({
  assertAiRateLimit: mocks.assertAiRateLimit,
  recordAiUsage: mocks.recordAiUsage,
}));
vi.mock("@/lib/audit", () => ({
  logAudit: mocks.logAudit,
}));

function request(assetType: "icon" | "banner" = "icon") {
  return new Request("http://localhost/api/ai/image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      guildId: "123456789",
      prompt: "A glowing phoenix",
      assetType,
    }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCreditBalance.mockResolvedValue(100);
  mocks.spendCredits.mockResolvedValue(40);
  mocks.generateImage.mockResolvedValue({
    dataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    width: 512,
    height: 512,
    model: "@cf/black-forest-labs/flux-2-klein-4b",
  });
});

describe("generate creative image", () => {
  it("charges the icon cost and returns a preview", async () => {
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      image: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      width: 512,
      height: 512,
      cost: 60,
      balance: 40,
    });
    expect(mocks.spendCredits).toHaveBeenCalledWith("user-1", 60, "image", {
      guildId: "guild-1",
      assetType: "icon",
    });
    expect(mocks.generateImage).toHaveBeenCalledWith({
      prompt: "A glowing phoenix",
      assetType: "icon",
    });
  });

  it("does not charge or call the image provider when the balance is too low", async () => {
    mocks.getCreditBalance.mockResolvedValue(20);

    const response = await POST(request());

    expect(response.status).toBe(402);
    expect(await response.json()).toMatchObject({ error: { code: "insufficient_credits" } });
    expect(mocks.spendCredits).not.toHaveBeenCalled();
    expect(mocks.generateImage).not.toHaveBeenCalled();
  });

  it("refunds credits if image generation fails", async () => {
    mocks.generateImage.mockRejectedValue(new AppError("ai_failed"));

    const response = await POST(request("banner"));

    expect(response.status).toBe(502);
    expect(mocks.spendCredits).toHaveBeenCalledWith("user-1", 45, "image", {
      guildId: "guild-1",
      assetType: "banner",
    });
    expect(mocks.grantCredits).toHaveBeenCalledWith("user-1", 45, "refund", {
      reason: "image_generation_failed",
      guildId: "guild-1",
      assetType: "banner",
    });
  });
});
