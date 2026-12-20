import { describe, expect, it } from "vitest";
import { generateCloudflareImage } from "./cloudflare-image";

describe("Cloudflare Workers AI image generation", () => {
  it("requests a 512px server icon and returns the generated JPEG", async () => {
    let requestUrl = "";
    let requestInit: RequestInit | undefined;
    const fetchImpl: typeof fetch = async (input, init) => {
      requestUrl = String(input);
      requestInit = init;
      return Response.json({
        success: true,
        result: { image: "/9j/4AAQSkZJRg==" },
        errors: [],
      });
    };

    const result = await generateCloudflareImage({
      prompt: "A glowing phoenix",
      assetType: "icon",
      accountId: "a".repeat(32),
      apiToken: "test-token",
      fetchImpl,
    });

    expect(requestUrl).toBe(
      `https://api.cloudflare.com/client/v4/accounts/${"a".repeat(32)}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`,
    );
    expect(new Headers(requestInit?.headers).get("Authorization")).toBe("Bearer test-token");
    const form = requestInit?.body as FormData;
    expect(form.get("width")).toBe("512");
    expect(form.get("height")).toBe("512");
    expect(form.get("prompt")).toContain("Create a Discord server icon");
    expect(form.get("prompt")).toContain("Create a Discord server icon as a polished");
    expect(form.get("prompt")).toContain("richly illustrated piece of artwork");
    expect(form.get("prompt")).toContain("rather than a generic flat logo");
    expect(form.get("prompt")).toContain("A glowing phoenix");
    expect(result).toEqual({
      dataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      width: 512,
      height: 512,
      model: "@cf/black-forest-labs/flux-2-klein-4b",
    });
  });

  it("requests a wide canvas for a server banner", async () => {
    let requestInit: RequestInit | undefined;
    const fetchImpl: typeof fetch = async (_input, init) => {
      requestInit = init;
      return Response.json({ success: true, result: { image: "/9j/4AAQSkZJRg==" } });
    };

    await generateCloudflareImage({
      prompt: "A calm forest",
      assetType: "banner",
      accountId: "a".repeat(32),
      apiToken: "test-token",
      fetchImpl,
    });

    const form = requestInit?.body as FormData;
    expect(form.get("width")).toBe("1344");
    expect(form.get("height")).toBe("768");
  });

  it("rejects unsuccessful or malformed model responses", async () => {
    const fetchImpl: typeof fetch = async () =>
      Response.json({ success: false, errors: [{ code: 1000 }] });

    await expect(
      generateCloudflareImage({
        prompt: "A prompt",
        assetType: "icon",
        accountId: "a".repeat(32),
        apiToken: "test-token",
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: "image_generation_failed" });
  });
});
