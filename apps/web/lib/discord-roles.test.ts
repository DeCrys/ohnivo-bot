import { describe, expect, it } from "vitest";
import { serializeGuildRoles } from "./discord-roles";

const GUILD_ID = "999999999999999999";

describe("serializeGuildRoles", () => {
  it("drops @everyone and managed roles and keeps the highest role first", () => {
    const result = serializeGuildRoles(
      [
        { id: GUILD_ID, name: "@everyone", position: 0, color: 0 },
        { id: "111111111111111111", name: "Člen", position: 1, color: 0 },
        { id: "222222222222222222", name: "Moderátor", position: 5, color: 16711680 },
        { id: "333333333333333333", name: "Gathos", position: 9, managed: true, color: 0 },
        { id: "444444444444444444", name: "Nováček", position: 2 },
      ],
      GUILD_ID,
    );
    expect(result).toEqual([
      { id: "222222222222222222", name: "Moderátor", color: 16711680 },
      { id: "444444444444444444", name: "Nováček", color: 0 },
      { id: "111111111111111111", name: "Člen", color: 0 },
    ]);
  });

  it("rejects malformed payloads", () => {
    expect(() => serializeGuildRoles({ nope: true }, GUILD_ID)).toThrow();
    expect(() => serializeGuildRoles([{ id: "abc", name: "Role" }], GUILD_ID)).toThrow();
  });
});
