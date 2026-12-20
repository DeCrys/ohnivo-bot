import { z } from "zod";
import { env } from "../env";
import { AppError } from "../errors";
import {
  buildGenerateMessage,
  buildRefineMessage,
  BLUEPRINT_SYSTEM_PROMPT,
} from "./prompt";
import type { AiProvider, AiTextResult, GenerateInput, RefineInput } from "./provider";

const REQUEST_TIMEOUT_MS = 45_000;
const SERVICE_UNAVAILABLE_RETRIES = 1;
const RETRY_DELAY_MS = 500;

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z.array(z.object({ text: z.string().optional() })).optional(),
          })
          .optional(),
      }),
    )
    .optional(),
  usageMetadata: z
    .object({
      promptTokenCount: z.number().optional(),
      candidatesTokenCount: z.number().optional(),
    })
    .optional(),
});

interface GeminiProviderOptions {
  apiKey?: string;
  model?: string;
  fetchImpl?: typeof fetch;
}

export function createGeminiProvider(options: GeminiProviderOptions = {}): AiProvider {
  const apiKey = options.apiKey ?? env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AppError("config_missing", "GEMINI_API_KEY is not configured");
  }
  const resolvedApiKey = apiKey;
  const model = options.model ?? env.GEMINI_MODEL;
  const fetchImpl = options.fetchImpl ?? fetch;

  async function complete(userMessage: string): Promise<AiTextResult> {
    let response: Response | undefined;
    for (let attempt = 0; attempt <= SERVICE_UNAVAILABLE_RETRIES; attempt += 1) {
      try {
        response = await fetchImpl(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": resolvedApiKey,
            },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: BLUEPRINT_SYSTEM_PROMPT }],
              },
              contents: [{ role: "user", parts: [{ text: userMessage }] }],
              generationConfig: {
                temperature: 0.5,
                maxOutputTokens: 8000,
                responseMimeType: "application/json",
              },
            }),
          },
        );
      } catch (error) {
        if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
          throw new AppError("ai_timeout", "Gemini request timed out");
        }
        console.error("[ai] Gemini request failed", error instanceof Error ? error.name : "Unknown");
        throw new AppError("ai_failed", "Gemini request failed");
      }

      if (response.status !== 503 || attempt === SERVICE_UNAVAILABLE_RETRIES) break;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }

    if (!response) throw new AppError("ai_failed", "Gemini returned no response");
    if (!response.ok) {
      console.error("[ai] Gemini request failed", response.status);
      if (response.status === 429) {
        throw new AppError("rate_limited", "Gemini rate limit exceeded");
      }
      throw new AppError("ai_failed", "Gemini API request failed");
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
        throw new AppError("ai_timeout", "Gemini response timed out");
      }
      throw new AppError("ai_failed", "Gemini returned an invalid response");
    }

    const parsed = responseSchema.safeParse(payload);
    const text = parsed.success
      ? parsed.data.candidates?.[0]?.content?.parts
          ?.map((part) => part.text ?? "")
          .join("")
          .trim()
      : undefined;
    if (!parsed.success || !text) {
      throw new AppError("ai_failed", "Gemini returned an empty or invalid response");
    }

    return {
      text,
      model,
      inputTokens: parsed.data.usageMetadata?.promptTokenCount,
      outputTokens: parsed.data.usageMetadata?.candidatesTokenCount,
    };
  }

  return {
    name: `gemini:${model}`,
    generate: (input: GenerateInput) =>
      complete(buildGenerateMessage(input.prompt, input.retryError, input.serverContext)),
    refine: (input: RefineInput) =>
      complete(buildRefineMessage(input.blueprint, input.instruction, input.retryError)),
  };
}
