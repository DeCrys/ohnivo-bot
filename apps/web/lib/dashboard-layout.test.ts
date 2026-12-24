import { describe, expect, it } from "vitest";
import {
  guildIdFromDashboardPath,
  isFullPageDashboardRoute,
  isWideDashboardRoute,
} from "./dashboard-layout";

describe("isFullPageDashboardRoute", () => {
  it("uses the full page for content-heavy guild subpages", () => {
    expect(isFullPageDashboardRoute("/dashboard/123456789012345678/modules/welcome")).toBe(true);
    expect(isFullPageDashboardRoute("/dashboard/123456789012345678/modules/welcome/")).toBe(true);
  });

  it("keeps the guild sidebar for regular dashboard pages", () => {
    expect(isFullPageDashboardRoute("/dashboard/123456789012345678")).toBe(false);
    expect(isFullPageDashboardRoute("/dashboard/123456789012345678/modules")).toBe(false);
    expect(isFullPageDashboardRoute("/dashboard/123456789012345678/modules/")).toBe(false);
    expect(isFullPageDashboardRoute("/dashboard/servers")).toBe(false);
    expect(isFullPageDashboardRoute("/dashboard/billing")).toBe(false);
  });
});

describe("guildIdFromDashboardPath", () => {
  it("reads the guild id from guild-scoped dashboard routes", () => {
    expect(guildIdFromDashboardPath("/dashboard/123456789012345678")).toBe("123456789012345678");
    expect(guildIdFromDashboardPath("/dashboard/123456789012345678/ai")).toBe("123456789012345678");
    expect(guildIdFromDashboardPath("/dashboard/123456789012345678/")).toBe("123456789012345678");
  });

  it("ignores non-guild dashboard roots", () => {
    expect(guildIdFromDashboardPath("/dashboard")).toBeNull();
    expect(guildIdFromDashboardPath("/dashboard/servers")).toBeNull();
    expect(guildIdFromDashboardPath("/dashboard/billing")).toBeNull();
    expect(guildIdFromDashboardPath("/dashboard/admin")).toBeNull();
    expect(guildIdFromDashboardPath("/dashboard/new/123456789012345678")).toBeNull();
  });
});

describe("isWideDashboardRoute", () => {
  it("gives guild-scoped routes the full page width", () => {
    expect(isWideDashboardRoute("/dashboard/123456789012345678")).toBe(true);
    expect(isWideDashboardRoute("/dashboard/123456789012345678/ai")).toBe(true);
    expect(isWideDashboardRoute("/dashboard/123456789012345678/modules")).toBe(true);
    expect(isWideDashboardRoute("/dashboard/servers")).toBe(false);
    expect(isWideDashboardRoute("/dashboard/billing")).toBe(false);
  });
});
