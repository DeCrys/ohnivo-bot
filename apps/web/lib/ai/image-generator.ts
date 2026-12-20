import { env, requireEnv } from "../env";
import { generateCloudflareImage } from "./cloudflare-image";
import type { CreativeAssetType } from "./image-types";
import { getNvidiaApiKey } from "./nvidia-key";
import { generateNvidiaImage } from "./nvidia-image";

interface GenerateImageInput {
  prompt: string;
  assetType: CreativeAssetType;
}

export async function generateImage(input: GenerateImageInput) {
  const useCloudflare =
    env.IMAGE_PROVIDER === "cloudflare" ||
    (env.IMAGE_PROVIDER === "auto" && Boolean(env.CLOUDFLARE_API_TOKEN));

  if (useCloudflare) {
    return generateCloudflareImage({
      ...input,
      accountId: requireEnv("CLOUDFLARE_ACCOUNT_ID"),
      apiToken: requireEnv("CLOUDFLARE_API_TOKEN"),
    });
  }

  return generateNvidiaImage({ ...input, apiKey: getNvidiaApiKey() });
}
