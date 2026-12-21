import { describe, expect, it } from "vitest";
import { serializeTextChannels } from "./discord-channels";

describe("serializeTextChannels", () => {
  it("keeps text and announcement channels in Discord order", () => {
    const result = serializeTextChannels([
      { id: "222222222222222222", name: "oznameni", type: 5, position: 2 },
      { id: "111111111111111111", name: "obecne", type: 0, position: 1 },
      { id: "333333333333333333", name: "Hlas", type: 2, position: 0 },
      { id: "444444444444444444", name: "Kategorie", type: 4, position: 0 },
    ]);
    expect(result).toEqual([
      { id: "111111111111111111", name: "obecne" },
      { id: "222222222222222222", name: "oznameni" },
    ]);
  });

  it("rejects malformed payloads", () => {
    expect(() => serializeTextChannels({ nope: true })).toThrow();
    expect(() => serializeTextChannels([{ id: "abc", name: "x", type: 0 }])).toThrow();
  });
});
