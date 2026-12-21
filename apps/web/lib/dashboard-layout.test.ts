import { describe, expect, it } from "vitest";
import { isFullPageDashboardRoute } from "./dashboard-layout";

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
