import { describe, expect, it } from "vitest";
import {
  collectLastBuildDates,
  latestPresenceCheck,
  normalizeServerName,
  serverMatchesQuery,
} from "./server-list";

describe("server search", () => {
  it("ignores case and diacritics", () => {
    expect(normalizeServerName("Škola Kouzel")).toBe("skola kouzel");
    expect(serverMatchesQuery("Škola Kouzel", "skol")).toBe(true);
    expect(serverMatchesQuery("Škola Kouzel", "KOUZEL")).toBe(true);
    expect(serverMatchesQuery("Škola Kouzel", "  ")).toBe(true);
    expect(serverMatchesQuery("Škola Kouzel", "hrad")).toBe(false);
  });
});

describe("latestPresenceCheck", () => {
  it("returns the newest valid timestamp", () => {
    expect(
      latestPresenceCheck([
        null,
        "2026-12-21T10:00:00.000Z",
        "invalid",
        "2026-12-22T09:30:00.000Z",
      ]),
    ).toBe("2026-12-22T09:30:00.000Z");
    expect(latestPresenceCheck([null, undefined])).toBeNull();
  });
});

describe("collectLastBuildDates", () => {
  it("keeps the first build per guild and falls back to updated_at", () => {
    expect(
      collectLastBuildDates([
        { guild_id: "1", finished_at: "2026-12-22T08:00:00.000Z", updated_at: "2026-12-22T08:01:00.000Z" },
        { guild_id: "1", finished_at: "2026-12-20T08:00:00.000Z", updated_at: "2026-12-20T08:01:00.000Z" },
        { guild_id: "2", finished_at: null, updated_at: "2026-12-19T12:00:00.000Z" },
        { guild_id: "3", finished_at: null, updated_at: null },
      ]),
    ).toEqual({
      "1": "2026-12-22T08:00:00.000Z",
      "2": "2026-12-19T12:00:00.000Z",
    });
  });
});
