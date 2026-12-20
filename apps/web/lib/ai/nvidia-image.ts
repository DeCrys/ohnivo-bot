import { z } from "zod";
import { AppError } from "../errors";
import {
  MAX_IMAGE_BASE64_LENGTH,
  type CreativeAssetType,
  type GeneratedImage,
} from "./image-types";

const NVIDIA_IMAGE_URL =
  "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.2-klein-4b";
const MODEL = "black-forest-labs/flux.2-klein-4b";
const REQUEST_TIMEOUT_MS = 110_000;

const responseSchema = z.object({
  artifacts: z.array(
    z.object({
      base64: z.string(),
      finishReason: z.enum(["SUCCESS", "ERROR", "CONTENT_FILTERED"]),
    }),
  ).min(1).max(1),
});

const validationErrorSchema = z.object({
  detail: z.array(
    z.object({
      loc: z.array(z.union([z.string(), z.number()])).optional(),
      msg: z.string().optional(),
      type: z.string().optional(),
    }),
  ).optional(),
});

interface GenerateNvidiaImageInput {
  prompt: string;
  assetType: CreativeAssetType;
  apiKey: string;
  fetchImpl?: typeof fetch;
}

function timeoutError(error: unknown): boolean {
  return error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
}

function buildImagePrompt(prompt: string, assetType: CreativeAssetType): string {
  const instructions =
    assetType === "icon"
      ? "Create a Discord server icon as a polished, richly illustrated piece of artwork in a square composition. Turn the concept into a memorable character, mascot, or illustrated emblem rather than a generic flat logo or basic geometric symbol. Use expressive shapes, layered textures, refined lighting and shading, and cohesive colors. Make the main subject large and crisp so it remains recognizable at small size and when circle-cropped; add a subtle atmospheric background that supports it. Avoid tiny details, plain white canvas, outer frames, and empty margins. Do not create a screenshot, website, interface, device mockup, collage, text, or letters."
      : "Create a wide landscape Discord server banner: full-bleed original artwork composed for a horizontal crop. Do not create a website, interface, or screenshot.";

  return `${instructions}\nIcon or banner concept: ${prompt}`;
}

export async function generateNvidiaImage({
  prompt,
  assetType,
  apiKey,
  fetchImpl = fetch,
}: GenerateNvidiaImageInput): Promise<GeneratedImage> {
  const width = assetType === "icon" ? 512 : 1344;
  const height = assetType === "icon" ? 512 : 768;

  let response: Response;
  try {
    response = await fetchImpl(NVIDIA_IMAGE_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({
        prompt: buildImagePrompt(prompt, assetType),
        image: null,
        width,
        height,
        cfg_scale: 1,
        samples: 1,
        steps: 4,
      }),
    });
  } catch (error) {
    if (timeoutError(error)) {
      throw new AppError("ai_timeout", "NVIDIA image request timed out");
    }
    console.error(
      "[ai-image] NVIDIA request failed",
      error instanceof Error ? error.message : "Unknown request error",
    );
    throw new AppError("ai_failed", "NVIDIA image request failed");
  }

  if (!response.ok) {
    if (response.status === 422) {
      const body: unknown = await response.json().catch(() => undefined);
      const parsed = validationErrorSchema.safeParse(body);
      const validation = parsed.success
        ? parsed.data.detail?.map((entry) => {
            const location = entry.loc?.join(".") ?? "unknown";
            return {
              location,
              type: entry.type ?? "unknown",
              ...(location.includes("prompt") || !entry.msg
                ? {}
                : { message: entry.msg.slice(0, 160) }),
            };
          })
        : undefined;
      console.error("[ai-image] NVIDIA validation failed", { status: response.status, validation });
    } else {
      console.error("[ai-image] NVIDIA request failed", response.status);
    }
    throw new AppError("image_generation_failed", "NVIDIA image request failed");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (timeoutError(error)) {
      throw new AppError("ai_timeout", "NVIDIA image response timed out");
    }
    throw new AppError("ai_failed", "NVIDIA returned an invalid image response");
  }

  const parsed = responseSchema.safeParse(payload);
  const artifact = parsed.success ? parsed.data.artifacts[0] : undefined;
  if (!artifact || artifact.finishReason !== "SUCCESS") {
    throw new AppError("image_generation_failed", "NVIDIA did not return a usable image");
  }
  if (
    artifact.base64.length === 0 ||
    artifact.base64.length > MAX_IMAGE_BASE64_LENGTH ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(artifact.base64)
  ) {
    throw new AppError("image_generation_failed", "NVIDIA returned invalid image data");
  }

  return {
    dataUrl: `data:image/jpeg;base64,${artifact.base64}`,
    width,
    height,
    model: MODEL,
  };
}
