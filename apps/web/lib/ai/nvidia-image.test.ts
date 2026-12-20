import { describe, expect, it } from "vitest";
import { generateNvidiaImage } from "./nvidia-image";

describe("NVIDIA image generation", () => {
  it("requests a square server icon and returns the generated JPEG", async () => {
    let requestUrl = "";
    let requestInit: RequestInit | undefined;
    const fetchImpl: typeof fetch = async (input, init) => {
      requestUrl = String(input);
      requestInit = init;
      return new Response(
        JSON.stringify({
          artifacts: [{ base64: "/9j/4AAQSkZJRg==", finishReason: "SUCCESS" }],
        }),
        { status: 200 },
      );
    };

    const result = await generateNvidiaImage({
      prompt: "A glowing phoenix",
      assetType: "icon",
      apiKey: "test-key",
      fetchImpl,
    });

    expect(requestUrl).toBe(
      "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.2-klein-4b",
    );
    expect(new Headers(requestInit?.headers).get("Authorization")).toBe("Bearer test-key");
    const body = JSON.parse(String(requestInit?.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      image: null,
      width: 512,
      height: 512,
      cfg_scale: 1,
      samples: 1,
      steps: 4,
    });
    expect(body).not.toHaveProperty("mode");
    expect(body.prompt).toContain("Create a Discord server icon");
    expect(body.prompt).toContain("Create a Discord server icon as a polished");
    expect(body.prompt).toContain("richly illustrated piece of artwork");
    expect(body.prompt).toContain("rather than a generic flat logo");
    expect(body.prompt).toContain("A glowing phoenix");
    expect(result).toEqual({
      dataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      width: 512,
      height: 512,
      model: "black-forest-labs/flux.2-klein-4b",
    });
  });

  it("uses a wide canvas for a server banner", async () => {
    let requestInit: RequestInit | undefined;
    const fetchImpl: typeof fetch = async (_input, init) => {
      requestInit = init;
      return new Response(
        JSON.stringify({
          artifacts: [{ base64: "/9j/4AAQSkZJRg==", finishReason: "SUCCESS" }],
        }),
        { status: 200 },
      );
    };

    await generateNvidiaImage({
      prompt: "A calm forest",
      assetType: "banner",
      apiKey: "test-key",
      fetchImpl,
    });

    const body = JSON.parse(String(requestInit?.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      width: 1344,
      height: 768,
    });
    expect(body.prompt).toContain("Create a wide landscape Discord server banner");
  });

  it("rejects images blocked by the model's content filter", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          artifacts: [{ base64: "", finishReason: "CONTENT_FILTERED" }],
        }),
        { status: 200 },
      );

    await expect(
      generateNvidiaImage({
        prompt: "A prompt",
        assetType: "icon",
        apiKey: "test-key",
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: "image_generation_failed" });
  });

  it("reports NVIDIA request validation failures", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          detail: [{ loc: ["body", "steps"], type: "less_than_equal" }],
        }),
        { status: 422 },
      );

    await expect(
      generateNvidiaImage({
        prompt: "A prompt",
        assetType: "icon",
        apiKey: "test-key",
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: "image_generation_failed" });
  });

  it("reports a request timeout separately", async () => {
    const fetchImpl: typeof fetch = async () => {
      const error = new Error("The operation was aborted");
      error.name = "TimeoutError";
      throw error;
    };

    await expect(
      generateNvidiaImage({
        prompt: "A prompt",
        assetType: "icon",
        apiKey: "test-key",
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: "ai_timeout" });
  });
});
