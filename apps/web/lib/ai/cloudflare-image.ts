import { z } from "zod";
import { AppError } from "../errors";
import {
  MAX_IMAGE_BASE64_LENGTH,
  type CreativeAssetType,
  type GeneratedImage,
} from "./image-types";

const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const REQUEST_TIMEOUT_MS = 110_000;

const responseSchema = z.object({
  success: z.boolean().optional(),
  result: z.object({ image: z.string() }).optional(),
  errors: z.array(z.unknown()).optional(),
});

interface GenerateCloudflareImageInput {
  prompt: string;
  assetType: CreativeAssetType;
  accountId: string;
  apiToken: string;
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

export async function generateCloudflareImage({
  prompt,
  assetType,
  accountId,
  apiToken,
  fetchImpl = fetch,
}: GenerateCloudflareImageInput): Promise<GeneratedImage> {
  const width = assetType === "icon" ? 512 : 1344;
  const height = assetType === "icon" ? 512 : 768;
  const form = new FormData();
  form.set("prompt", buildImagePrompt(prompt, assetType));
  form.set("width", String(width));
  form.set("height", String(height));

  let response: Response;
  try {
    response = await fetchImpl(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${apiToken}` },
        body: form,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      },
    );
  } catch (error) {
    if (timeoutError(error)) {
      throw new AppError("ai_timeout", "Cloudflare Workers AI image request timed out");
    }
    console.error(
      "[ai-image] Cloudflare request failed",
      error instanceof Error ? error.name : "Unknown request error",
    );
    throw new AppError("ai_failed", "Cloudflare Workers AI image request failed");
  }

  if (!response.ok) {
    console.error("[ai-image] Cloudflare request failed", response.status);
    throw new AppError("image_generation_failed", "Cloudflare Workers AI image request failed");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (timeoutError(error)) {
      throw new AppError("ai_timeout", "Cloudflare Workers AI image response timed out");
    }
    throw new AppError("ai_failed", "Cloudflare Workers AI returned an invalid image response");
  }

  const parsed = responseSchema.safeParse(payload);
  const image = parsed.success && parsed.data.success !== false ? parsed.data.result?.image : null;
  if (
    !image ||
    image.length === 0 ||
    image.length > MAX_IMAGE_BASE64_LENGTH ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(image)
  ) {
    throw new AppError("image_generation_failed", "Cloudflare Workers AI returned invalid image data");
  }

  return {
    dataUrl: `data:image/jpeg;base64,${image}`,
    width,
    height,
    model: MODEL,
  };
}
