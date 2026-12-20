"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "@/components/marketing/ui";
import { cn } from "@/lib/utils";

const EXAMPLES = ["example1", "example2", "example3", "example4"] as const;
const STEPS = ["demoStep1", "demoStep2", "demoStep3"] as const;
const CATEGORIES = ["demoCategory1", "demoCategory2", "demoCategory3"] as const;
const ROLES = [
  { key: "demoRole1", swatch: "bg-ember-400" },
  { key: "demoRole2", swatch: "bg-spark-300" },
  { key: "demoRole3", swatch: "bg-chalk" },
] as const;
const PERMISSIONS = ["demoPerm1", "demoPerm2", "demoPerm3"] as const;

/** Idle demo timeline (ms inside one 8 s cycle). */
const CYCLE = 8000;
const TYPING_END = 1700;
const CAT_START = 1950;
const STEP_TIMES = [3500, 4150, 4800] as const;
const LINK_TIME = 5400;

/** Diagram card: mono header strip above free content. */
function Node({
  title,
  meta,
  depth = 0,
  className,
  children,
}: {
  title: string;
  meta?: string;
  depth?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn("panel demo-node flex flex-col text-left", className)}
      style={{ transform: `translateZ(${depth}px)` }}
    >
      <div className="flex min-h-[40px] items-center justify-between gap-3 border-b border-white/5 px-5">
        <p className="text-[13px] font-medium text-white">{title}</p>
        {meta ? <p className="text-[12px] text-chalk-500">{meta}</p> : null}
      </div>
      <div className="flex-1 p-5">{children}</div>
    </div>
  );
}

/**
 * Connector between two diagram columns. Desktop: soft curve(s) with a light
 * pulse travelling along them. Stacked layout: a short quiet vertical line.
 */
function Connector({ fork = false }: { fork?: boolean }) {
  return (
    <div aria-hidden="true" className="relative flex justify-center lg:block lg:self-stretch">
      <span className="h-8 border-l border-wire lg:hidden" />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 hidden h-full w-full lg:block"
      >
        {fork ? (
          <>
            <path className="wire-dash" d="M0,50 C50,50 50,25 100,25" />
            <path className="wire-dash" d="M0,50 C50,50 50,75 100,75" />
            <path className="wire-flow" pathLength={100} d="M0,50 C50,50 50,25 100,25" />
            <path
              className="wire-flow"
              pathLength={100}
              d="M0,50 C50,50 50,75 100,75"
              style={{ animationDelay: "-1.1s" }}
            />
          </>
        ) : (
          <>
            <path className="wire-dash" d="M0,50 L100,50" />
            <path className="wire-flow" pathLength={100} d="M0,50 L100,50" />
          </>
        )}
      </svg>
      <span className="node-dot left-0 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:block" />
      {fork ? (
        <>
          <span className="node-dot right-0 top-1/4 hidden -translate-y-1/2 translate-x-1/2 lg:block" />
          <span className="node-dot right-0 top-3/4 hidden -translate-y-1/2 translate-x-1/2 lg:block" />
        </>
      ) : (
        <span className="node-dot right-0 top-1/2 hidden -translate-y-1/2 translate-x-1/2 lg:block" />
      )}
    </div>
  );
}

export function HeroDemo({
  userPrompt,
  onActiveExample,
}: {
  userPrompt: string;
  onActiveExample?: (index: number | null) => void;
}) {
  const t = useTranslations("marketing.hero");
  const figureRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [elapsed, setElapsed] = useState<number | null>(null);
  const [reduced, setReduced] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(true);
  const runningRef = useRef(true);

  const hasUserPrompt = userPrompt.trim().length > 0;

  // Respect reduced motion: keep the diagram in its completed, still state.
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  // Pause the idle loop while hovering, off-screen, or while the user types.
  useEffect(() => {
    runningRef.current = !reduced && !hasUserPrompt && !hovered && inView;
  }, [reduced, hasUserPrompt, hovered, inView]);

  useEffect(() => {
    if (reduced) return;
    let started = false;
    const startDelay = window.setTimeout(() => {
      started = true;
    }, 2000);
    const interval = window.setInterval(() => {
      if (!started || !runningRef.current) return;
      setElapsed((prev) => (prev ?? 0) + 80);
    }, 80);
    return () => {
      window.clearTimeout(startDelay);
      window.clearInterval(interval);
    };
  }, [reduced]);

  useEffect(() => {
    const node = figureRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? true),
      { threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Subtle pointer-follow 3D tilt for the diagram. Fine pointers only.
  useEffect(() => {
    const node = figureRef.current;
    const stage = stageRef.current;
    if (!node || !stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let raf = 0;
    let inside = false;
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };

    const tick = () => {
      current.x += (target.x - current.x) * 0.09;
      current.y += (target.y - current.y) * 0.09;
      stage.style.transform = `perspective(1400px) rotateX(${current.y.toFixed(3)}deg) rotateY(${current.x.toFixed(3)}deg)`;
      const settled =
        Math.abs(target.x - current.x) < 0.01 &&
        Math.abs(target.y - current.y) < 0.01 &&
        !inside;
      if (settled) {
        stage.style.transform = "";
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
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      target.x = Math.max(-0.5, Math.min(0.5, px)) * 7;
      target.y = Math.max(-0.5, Math.min(0.5, py)) * -5;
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
      stage.style.transform = "";
    };
  }, []);

  const animated = !reduced && elapsed !== null && !hasUserPrompt;

  let text: string;
  let activeCategory = 1;
  let stepsDone: boolean[] = STEPS.map(() => true);
  let linkVisible = true;
  let cycleIndex = 0;

  if (animated) {
    const ms = elapsed ?? 0;
    cycleIndex = Math.floor(ms / CYCLE);
    const tMs = ms % CYCLE;
    const full = t(EXAMPLES[cycleIndex % EXAMPLES.length]);
    const count = Math.floor((Math.min(tMs, TYPING_END) / TYPING_END) * full.length);
    text = full.slice(0, count);
    if (tMs < CAT_START) activeCategory = 1;
    else if (tMs < CAT_START + 160) activeCategory = 0;
    else if (tMs < CAT_START + 320) activeCategory = 1;
    else if (tMs < CAT_START + 480) activeCategory = 2;
    else activeCategory = 1;
    stepsDone = STEP_TIMES.map((time) => tMs >= time);
    linkVisible = tMs >= LINK_TIME;
  } else {
    text = hasUserPrompt ? userPrompt.trim() : t(EXAMPLES[0]);
  }

  const activeExample = animated ? cycleIndex % EXAMPLES.length : null;
  useEffect(() => {
    onActiveExample?.(activeExample);
  }, [activeExample, onActiveExample]);

  return (
    <div
      ref={figureRef}
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(false);
      }}
    >
      <div
        ref={stageRef}
        className="demo-stage grid items-center lg:grid-cols-[minmax(0,0.9fr)_4.5rem_minmax(0,1.1fr)_4.5rem_minmax(0,1.1fr)]"
      >
        <Node title={t("demoPrompt")} depth={28}>
          <p className="line-clamp-4 min-h-[6rem] text-[15px] leading-relaxed text-chalk">
            {text}
            <span
              aria-hidden="true"
              className={cn(
                "ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.2em] bg-spark-300",
                !reduced && "motion-safe:animate-pulse-soft",
              )}
            />
          </p>
        </Node>

        <Connector />

        <Node title={t("demoTitle")} meta={t("demoMeta")} depth={12}>
          <p className="text-[12px] text-chalk-500">{t("demoCategories")}</p>
          <ul className="mt-3 space-y-1.5">
            {CATEGORIES.map((key, index) => (
              <li
                key={key}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-inner border px-3 text-[13px] transition-[background-color,border-color,color] duration-200 ease-out",
                  index === activeCategory
                    ? "border-spark-300/40 bg-spark-300/[0.10] text-spark-200"
                    : "border-wire bg-void text-chalk-300",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-1.5 w-1.5 rounded-pill transition-colors duration-200 ease-out",
                    index === activeCategory ? "bg-spark-300" : "bg-wire-strong",
                  )}
                />
                {t(key)}
                <span className="ml-auto text-[11px] text-chalk-500">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </li>
            ))}
          </ul>
        </Node>

        <Connector fork />

        <div className="grid gap-4 [transform-style:preserve-3d] lg:grid-rows-2">
          <Node title={t("demoRoles")} depth={36}>
            <ul className="flex flex-wrap gap-1.5">
              {ROLES.map(({ key, swatch }) => (
                <li
                  key={key}
                  className="inline-flex h-7 items-center gap-2 rounded-pill border border-wire px-2.5 text-[12px] text-chalk-2"
                >
                  <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-pill", swatch)} />
                  {t(key)}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[12px] text-chalk-500">{t("demoPermissions")}</p>
            <ul className="mt-2.5 space-y-1.5">
              {PERMISSIONS.map((key) => (
                <li key={key} className="flex items-center gap-2 text-[12px] text-chalk-400">
                  <span className="h-1 w-1 rounded-pill bg-spark-300" aria-hidden="true" />
                  {t(key)}
                </li>
              ))}
            </ul>
          </Node>

          <Node title={t("demoBuild")} meta={t("builtIn")} depth={20}>
            <ul className="space-y-2.5">
              {STEPS.map((key, index) => (
                <li key={key} className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      "text-[13px] transition-colors duration-200 ease-out",
                      stepsDone[index] ? "text-chalk-2" : "text-chalk-500",
                    )}
                  >
                    {t(key)}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-[12px] text-spark-200 transition-[opacity,transform] duration-300 ease-out",
                      stepsDone[index]
                        ? "translate-x-0 opacity-100"
                        : "translate-x-1 opacity-0",
                    )}
                  >
                    <span className="h-1.5 w-1.5 rounded-pill bg-spark-300" aria-hidden="true" />
                    {t("demoDone")}
                  </span>
                </li>
              ))}
            </ul>
            <a
              href="/login"
              className={cn(
                "focus-ring mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-control text-[13px] text-white transition-[color,opacity,transform] duration-300 ease-out hover:text-spark-200 motion-reduce:transition-none",
                linkVisible
                  ? "translate-y-0 opacity-100"
                  : "pointer-events-none translate-y-1 opacity-0",
              )}
            >
              <span className="link-rule py-1">{t("demoLink")}</span>
              <ArrowUpRight />
            </a>
          </Node>
        </div>
      </div>
    </div>
  );
}
