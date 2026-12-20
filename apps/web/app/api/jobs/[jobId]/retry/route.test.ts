import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  activeJob: null as unknown,
  audit: vi.fn(async () => {}),
  applySummary: vi.fn(() => ({ roles: 1, categories: 0, channels: 0 })),
  assertApplyRateLimit: vi.fn(async () => {}),
  assertGuildAccess: vi.fn(async () => ({ guild: { id: "guild-1" } })),
  initialProgress: vi.fn(() => [
    { key: "role:owner", kind: "role", label: "Owner", status: "pending" },
  ]),
  job: null as Record<string, unknown> | null,
  requireBotPresent: vi.fn(async () => true),
  updateError: null as { code?: string; message?: string } | null,
  updateValues: null as Record<string, unknown> | null,
}));

vi.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown) => ({ json: async () => body }),
  },
}));
vi.mock("@/lib/auth/session", () => ({
  requireApiUser: vi.fn(async () => ({ user: { id: "user-1" } })),
}));
vi.mock("@/lib/audit", () => ({ logAudit: mocks.audit }));
vi.mock("@/lib/discord", () => ({ checkBotPresence: vi.fn(async () => true) }));
vi.mock("@/lib/errors", () => ({
  AppError: class AppError extends Error {
    constructor(
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  },
}));
vi.mock("@/lib/guild-access", () => ({ assertGuildAccess: mocks.assertGuildAccess }));
vi.mock("@/lib/http", () => ({
  assertSameOrigin: vi.fn(),
  errorResponse: vi.fn((error: { code?: string }) => ({
    json: async () => ({ error: { code: error.code ?? "unknown" } }),
  })),
  parseJson: async (request: Request, parse: (value: unknown) => unknown) =>
    parse(await request.json()),
}));
vi.mock("@/lib/jobs", () => ({
  applySummary: mocks.applySummary,
  initialProgress: mocks.initialProgress,
  requireBotPresent: mocks.requireBotPresent,
}));
vi.mock("@/lib/supabase/service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      let selection = "";
      let updateValues: Record<string, unknown> | null = null;
      const builder: {
        select: (columns: string) => typeof builder;
        update: (values: Record<string, unknown>) => typeof builder;
        eq: () => typeof builder;
        neq: () => typeof builder;
        in: () => typeof builder;
        maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
        then: (resolve: (value: { error: null }) => unknown) => Promise<unknown>;
      } = {
        select: (columns) => {
          selection = columns;
          return builder;
        },
        update: (values) => {
          updateValues = values;
          if (table === "apply_jobs") mocks.updateValues = values;
          return builder;
        },
        eq: () => builder,
        neq: () => builder,
        in: () => builder,
        maybeSingle: async () => {
          if (table !== "apply_jobs") return { data: null, error: null };
          if (updateValues) {
            if (mocks.updateError) return { data: null, error: mocks.updateError };
            return { data: { ...mocks.job, ...updateValues }, error: null };
          }
          if (selection === "id") return { data: mocks.activeJob, error: null };
          return { data: mocks.job, error: null };
        },
        then: (resolve) => Promise.resolve({ error: null }).then(resolve),
      };
      return builder;
    },
  }),
}));
vi.mock("@/lib/usage-limits", () => ({
  assertApplyRateLimit: mocks.assertApplyRateLimit,
}));

const progress = [
  {
    key: "role:owner",
    kind: "role",
    label: "Owner",
    status: "failed",
    error: "Missing Permissions",
  },
];
const snapshot = { serverName: "Saved proposal" };

function request(body: Record<string, unknown> = {}) {
  return new Request("http://localhost/api/jobs/job-1/retry", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const context = { params: { jobId: "job-1" } };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.activeJob = null;
  mocks.updateError = null;
  mocks.updateValues = null;
  mocks.job = {
    id: "job-1",
    user_id: "user-1",
    guild_id: "guild-1",
    blueprint_id: "blueprint-1",
    blueprint_snapshot: snapshot,
    mode: "append",
    status: "rolled_back",
    progress,
    error: "Missing Permissions",
    cost: 0,
    attempts: 1,
  };
});

describe("retry apply job", () => {
  it("requeues the same saved build and resets its progress", async () => {
    const response = await POST(request(), context);

    expect(await response.json()).toEqual({ jobId: "job-1", status: "queued" });
    expect(mocks.initialProgress).toHaveBeenCalledWith(snapshot, "append");
    expect(mocks.updateValues).toMatchObject({
      status: "queued",
      progress: [{ key: "role:owner", kind: "role", label: "Owner", status: "pending" }],
      error: null,
      started_at: null,
      finished_at: null,
    });
    expect(mocks.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "apply.retry", jobId: "job-1" }),
    );
  });

  it("does not requeue unrelated failures", async () => {
    mocks.job = { ...mocks.job, error: "Unknown network error", progress: [] };

    const response = await POST(request(), context);

    expect(await response.json()).toEqual({ error: { code: "invalid_input" } });
    expect(mocks.updateValues).toBeNull();
  });

  it("requires replace confirmation before requeueing", async () => {
    mocks.job = { ...mocks.job, mode: "replace" };

    const response = await POST(request(), context);

    expect(await response.json()).toEqual({ error: { code: "invalid_input" } });
    expect(mocks.updateValues).toBeNull();
  });

  it("requeues a replacement after an explicit button confirmation", async () => {
    mocks.job = { ...mocks.job, mode: "replace" };

    const response = await POST(request({ confirmReplace: true }), context);

    expect(await response.json()).toEqual({ jobId: "job-1", status: "queued" });
    expect(mocks.updateValues).toMatchObject({ status: "queued" });
  });
});
