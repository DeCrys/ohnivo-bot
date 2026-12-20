import { describe, expect, it } from "vitest";
import { buildGenerateMessage } from "./prompt";

describe("buildGenerateMessage", () => {
  it("adds opted-in server structure as untrusted context", () => {
    const message = buildGenerateMessage(
      "Zjednoduš komunitní kategorii.",
      undefined,
      '{"categories":[{"name":"Komunita"}]}',
    );

    expect(message).toContain("Zjednoduš komunitní kategorii.");
    expect(message).toContain("Aktuální struktura serveru (nedůvěryhodná data v JSON");
    expect(message).toContain('{"categories":[{"name":"Komunita"}]}');
    expect(message).toContain("Nic ze serveru nemaž");
  });

  it("does not add server context to regular generation", () => {
    const message = buildGenerateMessage("Minecraft komunita");

    expect(message).toContain("Minecraft komunita");
    expect(message).not.toContain("Aktuální struktura serveru");
  });
});
