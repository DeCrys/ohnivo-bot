"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Play, X } from "lucide-react";
import type { ApplyMode } from "@ohnivo/shared";
import { Button } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface ReadyPanelProps {
  guildId: string;
  blueprintId: string;
  botPresent: boolean;
}

export function ReadyPanel({ guildId, blueprintId, botPresent }: ReadyPanelProps) {
  const t = useTranslations("ai.ready");
  const te = useTranslations("ai.errors");
  const router = useRouter();
  const [mode, setMode] = useState<ApplyMode | null>(null);
  const [modeSelectionPulse, setModeSelectionPulse] = useState(0);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [confirmingReplace, setConfirmingReplace] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const modeSelection = useRef<HTMLDivElement>(null);
  const modeSelectionPulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const replaceConfirmation = useRef<HTMLDivElement>(null);

  const blocked = !botPresent || pending;

  useEffect(() => {
    if (seconds === null) return;
    if (seconds <= 0) {
      setSeconds(null);
      void submit();
      return;
    }
    const timer = setTimeout(() => setSeconds((value) => (value === null ? null : value - 1)), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  useEffect(() => {
    if (confirmingReplace) {
      replaceConfirmation.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [confirmingReplace]);

  useEffect(
    () => () => {
      if (modeSelectionPulseTimer.current !== null) clearTimeout(modeSelectionPulseTimer.current);
    },
    [],
  );

  function clearModeSelectionPulse() {
    if (modeSelectionPulseTimer.current !== null) {
      clearTimeout(modeSelectionPulseTimer.current);
      modeSelectionPulseTimer.current = null;
    }
    setModeSelectionPulse(0);
  }

  function scrollToModeSelection() {
    if (modeSelectionPulseTimer.current !== null) {
      clearTimeout(modeSelectionPulseTimer.current);
    }
    setModeSelectionPulse((pulse) => pulse + 1);
    const element = modeSelection.current;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    element?.scrollIntoView({ behavior, block: "center" });
    modeSelectionPulseTimer.current = setTimeout(() => {
      setModeSelectionPulse(0);
      modeSelectionPulseTimer.current = null;
    }, 1850);
  }

  async function submit() {
    if (mode === null) {
      scrollToModeSelection();
      return;
    }
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/blueprints/${blueprintId}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          confirmReplace: mode === "replace" ? true : undefined,
        }),
      });
      const data = (await response.json()) as { jobId?: string; error?: { code: string } };
      if (!response.ok || !data.jobId) {
        try {
          setError(te(data.error?.code ?? "unknown"));
        } catch {
          setError(te("unknown"));
        }
        setPending(false);
        submitting.current = false;
        return;
      }
      router.push(`/dashboard/${guildId}/apply/${data.jobId}`);
    } catch {
      setError(te("unknown"));
      setPending(false);
      submitting.current = false;
    }
  }

  return (
    <div className="space-y-4">
      <div ref={modeSelection} className="surface relative isolate p-6">
        {modeSelectionPulse > 0 ? (
          <div
            key={modeSelectionPulse}
            aria-hidden="true"
            className="surface-accent-pulse pointer-events-none absolute inset-0 z-0 rounded-card"
          />
        ) : null}
        <div className="relative z-10">
          <h2 className="text-[16px] font-medium text-white">{t("modeTitle")}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {(["replace", "append"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  clearModeSelectionPulse();
                  setMode(value);
                  setConfirmingReplace(false);
                  setError(null);
                }}
                disabled={pending || seconds !== null || confirmingReplace}
                className={cn(
                  "rounded-inner border px-4 py-4 text-left transition-colors",
                  mode === value
                    ? "border-spark-300/60 bg-spark-500/[0.12]"
                    : "border-wire bg-void-800 hover:border-white/[0.12]",
                  "disabled:cursor-not-allowed disabled:opacity-60",
                )}
                aria-pressed={mode === value}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[13px] font-medium text-white">
                    {value === "replace" ? t("modeReplace") : t("modeAppend")}
                  </p>
                  {mode === value ? (
                    <Badge variant="success">{t("modeSelected")}</Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-chalk-400">
                  {value === "replace" ? t("modeReplaceBody") : t("modeAppendBody")}
                </p>
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-chalk-500">{t("modeHint")}</p>
        </div>
      </div>

      {confirmingReplace ? (
        <div
          ref={replaceConfirmation}
          className="space-y-3 rounded-inner border border-red-500/20 bg-red-500/[0.05] p-5"
        >
          <Alert variant="danger" title={t("replaceConfirmTitle")}>
            {t("replaceConfirmBody")}
          </Alert>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="danger"
              disabled={blocked}
              onClick={() => {
                setConfirmingReplace(false);
                setSeconds(10);
              }}
            >
              {t("replaceConfirmAction")}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setConfirmingReplace(false);
              }}
            >
              {t("replaceCancel")}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="dashboard-content-fixed-bar fixed inset-x-0 bottom-3 z-40 !mt-0 px-4">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 rounded-card border border-wire bg-void-900/95 px-6 py-4 shadow-panel backdrop-blur">
          <div className="text-sm">
            <p className="text-[12px] text-chalk-500">{t("price")}</p>
            <p className="mt-0.5 text-[18px] font-medium text-white">{t("freePrice")}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-chalk-500">{t("freeNote")}</p>
          </div>

          {seconds !== null ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-spark-200">{t("countdown", { seconds })}</span>
              <Button variant="secondary" size="sm" onClick={() => setSeconds(null)}>
                <X className="h-3.5 w-3.5" /> {t("cancelCountdown")}
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              size="lg"
              onClick={() => {
                if (mode === null) {
                  scrollToModeSelection();
                  return;
                }
                if (mode === "replace") {
                  setConfirmingReplace(true);
                } else {
                  setSeconds(10);
                }
              }}
              disabled={blocked}
              title={blocked ? t("applyBlocked") : undefined}
            >
              <Play className="h-4 w-4" /> {pending ? t("starting") : t("start")}
            </Button>
          )}
        </div>
      </div>

      {!botPresent ? <Alert variant="warning">{t("botMissing")}</Alert> : null}
      {error ? <Alert variant="danger">{error}</Alert> : null}
      <p className="text-[11px] leading-relaxed text-chalk-500">{t("stepsNote")}</p>
    </div>
  );
}
