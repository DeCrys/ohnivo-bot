"use client";

import Image from "next/image";
import Link from "next/link";
import type { ChangeEvent } from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Download, LoaderCircle, Sparkles, Upload } from "lucide-react";
import { CREDIT_COSTS } from "@ohnivo/shared";
import { Alert, Badge, Card } from "@/components/ui/primitives";
import { Button, buttonClasses } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/field";

type AssetType = "icon" | "banner";
type AssetMode = "upload" | "generate";

const ASSET_TYPES = ["icon", "banner"] as const;
const MAX_UPLOAD_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/gif"]);

interface AssetImage {
  dataUrl: string;
  mimeType: string;
  source: AssetMode;
  width?: number;
  height?: number;
}

interface ReadyGraphicsProps {
  guildId: string;
  initialBalance: number;
}

function costFor(assetType: AssetType): number {
  return assetType === "icon" ? CREDIT_COSTS.imageIcon : CREDIT_COSTS.imageBanner;
}

function extensionFor(mimeType: string): string {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/gif") return "gif";
  return "jpg";
}

export function ReadyGraphics({
  guildId,
  initialBalance,
}: ReadyGraphicsProps) {
  const t = useTranslations("ai.creative");
  const te = useTranslations("ai.errors");
  const [balance, setBalance] = useState(initialBalance);
  const [modes, setModes] = useState<Record<AssetType, AssetMode>>({
    icon: "upload",
    banner: "upload",
  });
  const [prompts, setPrompts] = useState<Record<AssetType, string>>({
    icon: "",
    banner: "",
  });
  const [images, setImages] = useState<Partial<Record<AssetType, AssetImage>>>({});
  const [applied, setApplied] = useState<Partial<Record<AssetType, boolean>>>({});
  const [assetErrors, setAssetErrors] = useState<Partial<Record<AssetType, string>>>({});
  const [bannerUnavailable, setBannerUnavailable] = useState(false);
  const [confirmingApply, setConfirmingApply] = useState<AssetType | null>(null);
  const [generating, setGenerating] = useState<AssetType | null>(null);
  const [uploading, setUploading] = useState<AssetType | null>(null);
  const [applying, setApplying] = useState<AssetType | null>(null);

  function setAssetError(assetType: AssetType, message?: string) {
    setAssetErrors((current) => ({ ...current, [assetType]: message }));
  }

  function setAssetImage(assetType: AssetType, image: AssetImage) {
    setImages((current) => ({ ...current, [assetType]: image }));
    setApplied((current) => ({ ...current, [assetType]: false }));
    setAssetError(assetType);
    setConfirmingApply(null);
  }

  function handleUpload(assetType: AssetType, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setAssetError(assetType, t("uploadUnsupported"));
      return;
    }
    if (file.size > MAX_UPLOAD_FILE_BYTES) {
      setAssetError(assetType, t("uploadTooLarge"));
      return;
    }

    const reader = new FileReader();
    setUploading(assetType);
    reader.onerror = () => {
      setAssetError(assetType, t("uploadReadFailed"));
      setUploading(null);
    };
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setAssetError(assetType, t("uploadReadFailed"));
        setUploading(null);
        return;
      }
      setAssetImage(assetType, {
        dataUrl: reader.result,
        mimeType: file.type,
        source: "upload",
      });
      setUploading(null);
    };
    try {
      reader.readAsDataURL(file);
    } catch {
      setAssetError(assetType, t("uploadReadFailed"));
      setUploading(null);
    }
  }

  function localizedError(code: string): string {
    try {
      return te(code);
    } catch {
      return te("unknown");
    }
  }

  async function generate(assetType: AssetType) {
    const prompt = prompts[assetType].trim();
    const cost = costFor(assetType);
    if (generating || prompt.length < 3 || balance < cost) return;

    setGenerating(assetType);
    setAssetError(assetType);
    setConfirmingApply(null);
    try {
      const response = await fetch("/api/ai/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guildId, prompt, assetType }),
      });
      const data = (await response.json()) as {
        image?: string;
        width?: number;
        height?: number;
        balance?: number;
        error?: { code?: string };
      };

      if (!response.ok || !data.image || !data.width || !data.height) {
        setAssetError(assetType, localizedError(data.error?.code ?? "unknown"));
        return;
      }

      const generatedImage: AssetImage = {
        dataUrl: data.image,
        mimeType: "image/jpeg",
        source: "generate",
        width: data.width,
        height: data.height,
      };
      setAssetImage(assetType, generatedImage);
      setBalance(data.balance ?? Math.max(0, balance - cost));
      await applyToDiscord(assetType, generatedImage);
    } catch {
      setAssetError(assetType, localizedError("unknown"));
    } finally {
      setGenerating(null);
    }
  }

  async function applyToDiscord(assetType: AssetType, imageOverride?: AssetImage) {
    const image = imageOverride ?? images[assetType];
    if (!image || applying) return;

    setApplying(assetType);
    setAssetError(assetType);
    try {
      const response = await fetch(`/api/guilds/${guildId}/branding`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetType, image: image.dataUrl }),
      });
      const data = (await response.json()) as { error?: { code?: string } };
      if (!response.ok) {
        const errorCode = data.error?.code ?? "unknown";
        if (assetType === "banner" && errorCode === "discord_banner_unavailable") {
          setBannerUnavailable(true);
          setConfirmingApply(null);
        }
        setAssetError(assetType, localizedError(errorCode));
        return;
      }

      if (assetType === "banner") setBannerUnavailable(false);
      setApplied((current) => ({ ...current, [assetType]: true }));
      setConfirmingApply(null);
    } catch {
      setAssetError(assetType, localizedError("unknown"));
    } finally {
      setApplying(null);
    }
  }

  return (
    <Card className="space-y-5">
      <div>
        <h3 className="text-[16px] font-medium text-white">{t("bundleTitle")}</h3>
        <p className="mt-1 text-xs leading-relaxed text-chalk-400">{t("bundleDescription")}</p>
        <p className="mt-2 text-xs text-chalk-500">{t("balance", { balance })}</p>
      </div>

      <Alert variant="info">{t("bannerEligibility")}</Alert>

      <div className="grid gap-4 lg:grid-cols-2">
        {ASSET_TYPES.map((assetType) => {
          const cost = costFor(assetType);
          const image = images[assetType];
          const isGenerating = generating === assetType;
          const isUploading = uploading === assetType;
          const isApplying = applying === assetType;
          const canApply = assetType !== "banner" || !bannerUnavailable;
          const controlsDisabled =
            generating !== null || uploading !== null || applying !== null;

          return (
            <section key={assetType} className="inner-row space-y-4 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-medium text-white">{t(assetType)}</h4>
                  <p className="mt-1 text-xs text-chalk-500">{t("cost", { cost })}</p>
                </div>
                {image ? (
                  <Badge variant={image.source === "upload" ? "default" : "success"}>
                    {t(image.source === "upload" ? "sourceUpload" : "sourceGenerated")}
                  </Badge>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label
                  htmlFor={`ready-graphics-file-${assetType}`}
                  aria-disabled={controlsDisabled}
                  onClick={() => {
                    if (controlsDisabled) return;
                    setModes((current) => ({ ...current, [assetType]: "upload" }));
                    setAssetError(assetType);
                  }}
                  className={`focus-within:focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-3 text-center text-xs font-medium transition-colors duration-[180ms] motion-reduce:transition-none ${
                    modes[assetType] === "upload"
                      ? "border-spark-300/50 bg-spark-500/[0.08] text-chalk"
                      : "border-wire bg-white/[0.02] text-chalk-400 hover:border-wire-strong hover:text-chalk"
                  } ${controlsDisabled ? "pointer-events-none opacity-60" : "cursor-pointer"}`}
                >
                  {isUploading ? (
                    <LoaderCircle
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {t(image?.source === "upload" ? "replaceImage" : "uploadMode")}
                  <input
                    id={`ready-graphics-file-${assetType}`}
                    type="file"
                    accept="image/jpeg,image/png,image/gif"
                    className="sr-only"
                    disabled={controlsDisabled}
                    onChange={(event) => handleUpload(assetType, event)}
                  />
                </label>
                <button
                  type="button"
                  aria-pressed={modes[assetType] === "generate"}
                  disabled={controlsDisabled}
                  onClick={() => {
                    setModes((current) => ({ ...current, [assetType]: "generate" }));
                    setAssetError(assetType);
                  }}
                  className={`focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-3 text-center text-xs font-medium transition-colors duration-[180ms] motion-reduce:transition-none ${
                    modes[assetType] === "generate"
                      ? "border-spark-300/50 bg-spark-500/[0.08] text-chalk"
                      : "border-wire bg-white/[0.02] text-chalk-400 hover:border-wire-strong hover:text-chalk"
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("generateMode")}
                </button>
              </div>

              {modes[assetType] === "upload" ? (
                <p className="text-xs leading-relaxed text-chalk-500">{t("uploadHint")}</p>
              ) : (
                <div className="space-y-3">
                  <div>
                    <Label htmlFor={`ready-graphics-prompt-${assetType}`}>{t("promptLabel")}</Label>
                    <Textarea
                      id={`ready-graphics-prompt-${assetType}`}
                      value={prompts[assetType]}
                      onChange={(event) =>
                        setPrompts((current) => ({
                          ...current,
                          [assetType]: event.target.value,
                        }))
                      }
                      rows={3}
                      maxLength={1200}
                      disabled={generating !== null}
                    />
                  </div>
                  {balance < cost ? (
                    <Alert variant="warning">
                      <span>{t("needCredits", { cost })} </span>
                      <Link
                        href="/dashboard/billing"
                        className="font-medium text-spark-200 hover:text-white"
                      >
                        {t("topUp")}
                      </Link>
                    </Alert>
                  ) : null}
                  <Button
                    onClick={() => void generate(assetType)}
                    disabled={
                      generating !== null ||
                      prompts[assetType].trim().length < 3 ||
                      balance < cost
                    }
                    size="md"
                  >
                    {isGenerating ? (
                      <LoaderCircle
                        className="h-4 w-4 animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                    ) : (
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    )}
                    {isGenerating
                      ? t("generating")
                      : t("generateAsset", { cost })}
                  </Button>
                </div>
              )}

              {assetErrors[assetType] ? (
                <Alert variant="danger">{assetErrors[assetType]}</Alert>
              ) : null}

              {image ? (
                <div className="space-y-3">
                  {isApplying && confirmingApply !== assetType ? (
                    <Alert variant="info">{t("applying")}</Alert>
                  ) : null}
                  {image.width && image.height ? (
                    <p className="text-xs text-chalk-500">
                      {t("dimensions", { width: image.width, height: image.height })}
                    </p>
                  ) : null}
                  <div
                    className={`relative overflow-hidden rounded-inner border border-wire bg-black/20 ${
                      assetType === "icon" ? "aspect-square" : "aspect-[7/4]"
                    }`}
                  >
                    <Image
                      src={image.dataUrl}
                      alt={t(assetType === "icon" ? "iconAlt" : "bannerAlt")}
                      fill
                      sizes="(min-width: 1024px) 40vw, 100vw"
                      unoptimized
                      className="object-contain"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={image.dataUrl}
                      download={`ohnivo-server-${assetType}.${extensionFor(image.mimeType)}`}
                      className={buttonClasses("secondary", "sm")}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {t("download")}
                    </a>
                    {canApply && !applied[assetType] && confirmingApply !== assetType ? (
                      <Button
                        onClick={() => {
                          setConfirmingApply(assetType);
                          setAssetError(assetType);
                        }}
                        disabled={applying !== null}
                        size="sm"
                      >
                        <Upload className="h-4 w-4" aria-hidden="true" />
                        {t("apply")}
                      </Button>
                    ) : null}
                  </div>
                  {canApply && confirmingApply === assetType ? (
                    <Alert variant="warning">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span>{t("applyConfirm", { asset: t(assetType) })}</span>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirmingApply(null)}
                            disabled={applying !== null}
                          >
                            {t("cancelApply")}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => void applyToDiscord(assetType)}
                            disabled={applying !== null}
                          >
                            {isApplying ? (
                              <LoaderCircle
                                className="h-4 w-4 animate-spin motion-reduce:animate-none"
                                aria-hidden="true"
                              />
                            ) : null}
                            {isApplying ? t("applying") : t("confirmApply")}
                          </Button>
                        </div>
                      </div>
                    </Alert>
                  ) : null}
                  {applied[assetType] ? (
                    <Alert variant="success">{t("applied", { asset: t(assetType) })}</Alert>
                  ) : null}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </Card>
  );
}
