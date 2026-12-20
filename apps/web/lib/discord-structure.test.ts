import { describe, expect, it } from "vitest";
import { serializeGuildStructure } from "./discord-structure";

describe("serializeGuildStructure", () => {
  it("groups supported channels by category and excludes Discord identifiers", () => {
    const result = serializeGuildStructure(
      [
        { id: "category-id", name: "Komunita", type: 4 },
        { id: "text-id", name: "obecny-chat", type: 0, parent_id: "category-id" },
        { id: "voice-id", name: "Hlas", type: 2, parent_id: "category-id" },
        { id: "uncategorized-id", name: "pravidla", type: 0 },
        { id: "thread-id", name: "staré téma", type: 11 },
      ],
      [
        { name: "@everyone" },
        { name: "Moderátor" },
        { name: "Bot role", managed: true },
      ],
    );

    expect(result).toEqual({
      categories: [
        {
          name: "Komunita",
          channels: [
            { name: "obecny-chat", type: "text" },
            { name: "Hlas", type: "voice" },
          ],
        },
      ],
      uncategorizedChannels: [{ name: "pravidla", type: "text" }],
      roles: ["Moderátor"],
    });
    expect(JSON.stringify(result)).not.toContain("category-id");
    expect(JSON.stringify(result)).not.toContain("text-id");
  });

  it("rejects malformed Discord structure rather than sending partial context", () => {
    expect(() => serializeGuildStructure([{ name: "channel", type: 0 }], [])).toThrow(
      "Discord returned an invalid guild structure",
    );
  });
});
