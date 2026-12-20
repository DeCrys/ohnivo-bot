"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Download, Image as ImageIcon, LoaderCircle, Sparkles, Upload } from "lucide-react";
import { CREDIT_COSTS } from "@ohnivo/shared";
import { Button, buttonClasses } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/field";
import { Alert, Card } from "@/components/ui/primitives";

type AssetType = "icon" | "banner";

interface GeneratedImage {
  image: string;
  width: number;
  height: number;
}

interface CreativeStudioProps {
  guildId: string;
  initialBalance: number;
}

export function CreativeStudio({ guildId, initialBalance }: CreativeStudioProps) {
  const t = useTranslations("ai.creative");
  const te = useTranslations("ai.errors");
  const [assetType, setAssetType] = useState<AssetType>("icon");
  const [prompt, setPrompt] = useState("");
  const [balance, setBalance] = useState(initialBalance);
  const [generated, setGenerated] = useState<GeneratedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [confirmingApply, setConfirmingApply] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [pending, setPending] = useState(false);

  const cost = assetType === "icon" ? CREDIT_COSTS.imageIcon : CREDIT_COSTS.imageBanner;
  const disabled = pending || applying || prompt.trim().length < 3 || balance < cost;

  async function generate() {
    setPending(true);
    setError(null);
    setApplyError(null);
    setConfirmingApply(false);
    setApplied(false);
    setGenerated(null);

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
        cost?: number;
        balance?: number;
        error?: { code?: string };
      };

      if (!response.ok || !data.image || !data.width || !data.height) {
        const code = data.error?.code ?? "unknown";
        try {
          setError(te(code));
        } catch {
          setError(te("unknown"));
        }
        return;
      }

      setGenerated({ image: data.image, width: data.width, height: data.height });
      setBalance(data.balance ?? Math.max(0, balance - cost));
    } catch {
      setError(te("unknown"));
    } finally {
      setPending(false);
    }
  }

  async function applyToDiscord() {
    if (!generated || applying || applied) return;
    setApplying(true);
    setApplyError(null);

    try {
      const response = await fetch(`/api/guilds/${guildId}/branding`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetType, image: generated.image }),
      });
      const data = (await response.json()) as { error?: { code?: string } };
      if (!response.ok) {
        const code = data.error?.code ?? "unknown";
        try {
          setApplyError(te(code));
        } catch {
          setApplyError(te("unknown"));
        }
        return;
      }

      setApplied(true);
      setConfirmingApply(false);
    } catch {
      setApplyError(te("unknown"));
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="space-y-5">
        <fieldset>
          <legend className="mb-3 text-[13px] text-chalk-400">{t("assetType")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["icon", "banner"] as const).map((type) => {
              const selected = assetType === type;
              const itemCost = type === "icon" ? CREDIT_COSTS.imageIcon : CREDIT_COSTS.imageBanner;
              return (
                <label
                  key={type}
                  className={`focus-within:focus-ring flex min-h-16 cursor-pointer items-center justify-between gap-3 rounded-inner border px-4 py-3 transition-colors duration-[180ms] motion-reduce:transition-none ${
                    selected
                      ? "border-spark-300/50 bg-spark-500/[0.06]"
                      : "border-wire bg-white/[0.02] hover:border-wire-strong"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="creative-asset-type"
                      value={type}
                      checked={selected}
                      onChange={() => {
                        setAssetType(type);
                        setGenerated(null);
                        setError(null);
                        setApplyError(null);
                        setConfirmingApply(false);
                        setApplied(false);
                      }}
                      className="focus-ring h-4 w-4 accent-spark-500"
                    />
                    <span className="text-[14px] font-medium text-chalk">{t(type)}</span>
                  </span>
                  <span className="text-[12px] text-chalk-400">
                    {t("cost", { cost: itemCost })}
                  </span>
                </label>
              );
            })}
          </div>
          {assetType === "banner" ? (
            <Alert variant="info" className="mt-3">
              {t("bannerEligibility")}
            </Alert>
          ) : null}
        </fieldset>

        <div>
          <Label htmlFor="creative-prompt">{t("promptLabel")}</Label>
          <Textarea
            id="creative-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={5}
            maxLength={1200}
            placeholder={t("promptPlaceholder")}
            disabled={pending || applying}
          />
          <div className="mt-2 flex items-center justify-between text-[12px] text-chalk-500">
            <span>{t("balance", { balance })}</span>
            <span className="tabular-nums">{prompt.length} / 1200</span>
          </div>
        </div>

        {balance < cost ? (
          <Alert variant="warning">
            <span>{t("needCredits", { cost })} </span>
            <Link href="/dashboard/billing" className="font-medium text-spark-200 hover:text-white">
              {t("topUp")}
            </Link>
          </Alert>
        ) : null}

        {error ? <Alert variant="danger">{error}</Alert> : null}

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={generate} disabled={disabled} size="lg">
            {pending ? (
              <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            {pending ? t("generating") : t("generate")}
          </Button>
          <span className="text-[12px] text-chalk-500">{t("downloadNotice")}</span>
        </div>
      </Card>

      {generated ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[16px] font-medium text-white">{t("preview")}</h3>
              <p className="mt-1 text-[12px] text-chalk-500">
                {t("dimensions", { width: generated.width, height: generated.height })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!applied ? (
                <Button
                  onClick={() => {
                    setConfirmingApply(true);
                    setApplyError(null);
                  }}
                  disabled={confirmingApply || applying}
                  size="md"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  {t("apply")}
                </Button>
              ) : null}
              <a
                href={generated.image}
                download={`ohnivo-server-${assetType}.jpg`}
                className={buttonClasses("secondary", "md")}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {t("download")}
              </a>
            </div>
          </div>
          {confirmingApply ? (
            <Alert variant="warning" className="mt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{t("applyConfirm", { asset: t(assetType) })}</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setConfirmingApply(false)}
                    disabled={applying}
                  >
                    {t("cancelApply")}
                  </Button>
                  <Button size="sm" onClick={applyToDiscord} disabled={applying}>
                    {applying ? (
                      <LoaderCircle
                        className="h-4 w-4 animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                    ) : null}
                    {applying ? t("applying") : t("confirmApply")}
                  </Button>
                </div>
              </div>
            </Alert>
          ) : null}
          {applyError ? (
            <Alert variant="danger" className="mt-4">
              {applyError}
            </Alert>
          ) : null}
          {applied ? (
            <Alert variant="success" className="mt-4">
              {t("applied", { asset: t(assetType) })}
            </Alert>
          ) : null}
          <div className="mt-4 overflow-hidden rounded-inner border border-wire bg-black/20">
            <Image
              src={generated.image}
              alt={t(`${assetType}Alt`)}
              width={generated.width}
              height={generated.height}
              unoptimized
              className="h-auto w-full"
            />
          </div>
          <p className="mt-3 flex items-center gap-2 text-[12px] text-chalk-500">
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {t("previewNotice")}
          </p>
        </Card>
      ) : null}
    </div>
  );
}
