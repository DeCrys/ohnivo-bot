import { describe, expect, it } from "vitest";
import { normalizeBlueprint } from "@ohnivo/shared";
import { createGeminiProvider } from "./gemini";

describe("Gemini blueprint provider", () => {
  it("requests JSON output from the configured fast model and reports token usage", async () => {
    let requestUrl = "";
    let requestInit: RequestInit | undefined;
    const fetchImpl: typeof fetch = async (input, init) => {
      requestUrl = String(input);
      requestInit = init;
      return Response.json({
        candidates: [{ content: { parts: [{ text: '{"serverName":"Test"}' }] } }],
        usageMetadata: { promptTokenCount: 123, candidatesTokenCount: 45 },
      });
    };

    const provider = createGeminiProvider({
      apiKey: "test-key",
      model: "gemini-3.5-flash-lite",
      fetchImpl,
    });
    const result = await provider.generate({ prompt: "A gaming community" });

    expect(requestUrl).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    expect(new Headers(requestInit?.headers).get("x-goog-api-key")).toBe("test-key");
    const body = JSON.parse(String(requestInit?.body)) as {
      systemInstruction: { parts: { text: string }[] };
      contents: { role: string; parts: { text: string }[] }[];
      generationConfig: Record<string, unknown>;
    };
    expect(body.systemInstruction.parts[0].text).toContain("Discord");
    expect(body.contents[0].parts[0].text).toContain("A gaming community");
    expect(body.generationConfig).toMatchObject({
      temperature: 0.5,
      maxOutputTokens: 8000,
      responseMimeType: "application/json",
    });
    expect(result).toEqual({
      text: '{"serverName":"Test"}',
      model: "gemini-3.5-flash-lite",
      inputTokens: 123,
      outputTokens: 45,
    });
  });

  it("uses the same provider for blueprint refinement", async () => {
    let requestBody = "";
    const fetchImpl: typeof fetch = async (_input, init) => {
      requestBody = String(init?.body);
      return Response.json({ candidates: [{ content: { parts: [{ text: "{}" }] } }] });
    };
    const provider = createGeminiProvider({
      apiKey: "test-key",
      model: "gemini-3.5-flash-lite",
      fetchImpl,
    });

    await provider.refine({
      blueprint: normalizeBlueprint({
        serverName: "Test",
        categories: [{ name: "General", channels: [{ name: "chat", type: "text" }] }],
        roles: [{ name: "Member", permissions: ["ViewChannel"] }],
        welcome: { channel: "chat", message: "Welcome" },
        rules: [],
      }).blueprint,
      instruction: "Add a welcome channel",
    });

    expect(requestBody).toContain("Add a welcome channel");
  });

  it("maps provider rate limits to the app rate-limit error", async () => {
    const provider = createGeminiProvider({
      apiKey: "test-key",
      model: "gemini-3.5-flash-lite",
      fetchImpl: async () => new Response("{}", { status: 429 }),
    });

    await expect(provider.generate({ prompt: "A gaming community" })).rejects.toMatchObject({
      code: "rate_limited",
    });
  });

  it("retries once when Gemini is temporarily unavailable", async () => {
    let requestCount = 0;
    const provider = createGeminiProvider({
      apiKey: "test-key",
      model: "gemini-3.5-flash-lite",
      fetchImpl: async () => {
        requestCount += 1;
        if (requestCount === 1) return new Response("{}", { status: 503 });
        return Response.json({
          candidates: [{ content: { parts: [{ text: '{"serverName":"Test"}' }] } }],
        });
      },
    });

    await expect(provider.generate({ prompt: "A gaming community" })).resolves.toMatchObject({
      model: "gemini-3.5-flash-lite",
      text: '{"serverName":"Test"}',
    });
    expect(requestCount).toBe(2);
  });

  it("rejects empty or malformed model responses", async () => {
    const provider = createGeminiProvider({
      apiKey: "test-key",
      model: "gemini-3.5-flash-lite",
      fetchImpl: async () => Response.json({ candidates: [{ content: { parts: [] } }] }),
    });

    await expect(provider.generate({ prompt: "A gaming community" })).rejects.toMatchObject({
      code: "ai_failed",
    });
  });
});
