export const MAX_IMAGE_BASE64_LENGTH = 15_000_000;

export type CreativeAssetType = "icon" | "banner";

export interface GeneratedImage {
  dataUrl: string;
  width: number;
  height: number;
  model: string;
}
