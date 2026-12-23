import { afterEach, describe, expect, it, vi } from "vitest";
import { blueprintEditorHref, createManualDraft } from "./manual-draft";

describe("manual draft", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("builds the blueprint editor path", () => {
    expect(blueprintEditorHref("123456789012345678", "bp-1")).toBe(
      "/dashboard/123456789012345678/ai/bp-1",
    );
  });

  it("posts the guild id and returns the new blueprint id", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ blueprintId: "bp-1" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(createManualDraft("123456789012345678")).resolves.toBe("bp-1");
    expect(fetchMock).toHaveBeenCalledWith("/api/blueprints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guildId: "123456789012345678" }),
    });
  });

  it("returns null when the API rejects the request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: { code: "rate_limited" } }),
      }),
    );

    await expect(createManualDraft("123456789012345678")).resolves.toBeNull();
  });

  it("returns null when the network request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    await expect(createManualDraft("123456789012345678")).resolves.toBeNull();
  });
});
