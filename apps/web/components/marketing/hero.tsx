"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { HeroBackdrop } from "@/components/marketing/hero-backdrop";
import { HeroDemo } from "@/components/marketing/hero-demo";
import { cn } from "@/lib/utils";

const EXAMPLES = ["example1", "example2", "example3", "example4"] as const;

export function Hero() {
  const t = useTranslations("marketing.hero");
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [activeExample, setActiveExample] = useState<number | null>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const ready = prompt.trim().length >= 3;

  // Gentle pointer-follow tilt on the prompt composer; it levels out while
  // the field is focused so typing never happens on a moving surface.
  useEffect(() => {
    const node = composerRef.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let raf = 0;
    let inside = false;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };

    const tick = () => {
      const focused = node.contains(document.activeElement);
      const tx = focused ? 0 : target.x;
      const ty = focused ? 0 : target.y;
      current.x += (tx - current.x) * 0.09;
      current.y += (ty - current.y) * 0.09;
      node.style.transform = `perspective(1200px) rotateX(${current.y.toFixed(3)}deg) rotateY(${current.x.toFixed(3)}deg)`;
      const settled =
        Math.abs(tx - current.x) < 0.01 &&
        Math.abs(ty - current.y) < 0.01 &&
        !inside;
      if (settled) {
        node.style.transform = "";
        node.style.removeProperty("--mx");
        node.style.removeProperty("--my");
        raf = 0;
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (!raf) raf = window.requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      const px = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
      const py = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
      target.x = px * 3.2;
      target.y = py * -2.6;
      node.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
      node.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
      inside = true;
      ensureLoop();
    };

    const onLeave = () => {
      inside = false;
      target.x = 0;
      target.y = 0;
      ensureLoop();
    };

    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerleave", onLeave);
    return () => {
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      node.style.transform = "";
    };
  }, []);

  function start() {
    const value = prompt.trim();
    if (value.length < 3) return;
    try {
      sessionStorage.setItem("ohnivo.prompt", value);
    } catch {
      // Storage can be unavailable in private mode; the user can retype.
    }
    router.push("/api/auth/login?next=/dashboard/servers");
  }

  return (
    <section className="relative w-full overflow-hidden bg-void">
      <HeroBackdrop className="absolute inset-x-0 top-0 h-[100dvh] w-full opacity-100" />

      <div className="frame bg-transparent pad relative flex flex-col items-center pb-14 pt-14 text-center lg:pb-20 lg:pt-24">
        <p className="tag hero-enter">{t("flow")}</p>

        <h1 className="display mt-6 text-balance text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.06]">
          <span className="-mb-[0.08em] block overflow-hidden pb-[0.08em]">
            <span
              className="hero-rise block text-chalk-500"
              style={{ animationDelay: "80ms" }}
            >
              {t("title1")}
            </span>
          </span>
          <span className="-mb-[0.08em] block overflow-hidden pb-[0.08em]">
            <span
              className="hero-rise gradient-text block"
              style={{ animationDelay: "200ms" }}
            >
              {t("title2")}
            </span>
          </span>
        </h1>

        <p
          className="hero-enter mt-6 max-w-[38rem] text-[17px] leading-relaxed text-chalk-300"
          style={{ animationDelay: "320ms" }}
        >
          {t("subtitle")}
        </p>

        <div
          className="hero-enter relative mt-10 w-full max-w-[44rem]"
          style={{ animationDelay: "420ms" }}
        >
          <div ref={composerRef} className="composer-tilt relative isolate w-full">
          <div
            aria-hidden="true"
            className="hero-halo pointer-events-none absolute -inset-x-10 -bottom-8 -top-8 -z-10 rounded-[36px] bg-[radial-gradient(60%_70%_at_50%_50%,rgba(139,92,246,0.30),rgba(84,199,255,0.10)_45%,transparent_75%)] blur-2xl"
            style={{ animationDelay: "-2s" }}
          />
          <form
            className="panel relative text-left shadow-panel transition-[border-color,box-shadow] duration-200 focus-within:border-spark-500/40 focus-within:shadow-[0_28px_70px_-36px_rgba(139,92,246,0.55)] motion-reduce:transition-none"
            onSubmit={(event) => {
              event.preventDefault();
              start();
            }}
          >
            <div aria-hidden="true" className="composer-spot pointer-events-none absolute inset-0 rounded-[24px]" />
            <label htmlFor="hero-prompt" className="sr-only">
              {t("placeholder")}
            </label>
            <textarea
              id="hero-prompt"
              rows={3}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={t("placeholder")}
              className="relative z-10 block w-full resize-none bg-transparent px-4 pt-4 text-[17px] leading-relaxed text-chalk placeholder:text-chalk-500 focus:outline-none sm:px-5 sm:pt-5"
            />
            <div className="relative z-10 flex items-center justify-between gap-3 border-t border-white/5 p-2 pl-4 sm:pl-5">
              <span className="hidden text-[12px] text-chalk-500 sm:inline">{t("promptHint")}</span>
              <Button type="submit" disabled={!ready} className="ml-auto shrink-0">
                {t("cta")}
              </Button>
            </div>
          </form>
          </div>
        </div>

        <p
          className="hero-enter mt-4 text-[13px] leading-relaxed text-chalk-500"
          style={{ animationDelay: "500ms" }}
        >
          {t("note")}
        </p>

        <div
          className="hero-enter mt-8 flex max-w-[52rem] flex-wrap items-center justify-center gap-2"
          style={{ animationDelay: "560ms" }}
        >
          <span className="mono-label mr-1 text-chalk-500">{t("examplesLabel")}</span>
          {EXAMPLES.map((key, index) => {
            const value = t(key);
            const active = prompt === value || (prompt.length === 0 && activeExample === index);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPrompt(value)}
                className={cn(
                  "focus-ring inline-flex min-h-[40px] items-center rounded-pill border px-3.5 text-[13px] leading-none transition-[background-color,border-color,color] duration-150 motion-reduce:transition-none",
                  active
                    ? "border-spark-300/40 bg-spark-300/[0.12] text-white"
                    : "border-wire text-chalk-2 hover:border-wire-strong hover:bg-white/[0.04] hover:text-white",
                )}
              >
                {value}
              </button>
            );
          })}
        </div>
        </div>

      <figure className="frame bg-transparent pad relative pb-16 lg:pb-24">
        <figcaption className="sr-only">{t("diagramLabel")}</figcaption>
        <div className="hero-enter" style={{ animationDelay: "640ms" }}>
          <HeroDemo userPrompt={prompt} onActiveExample={setActiveExample} />
        </div>
      </figure>
    </section>
  );
}
