"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const CELL = 4;
const PIXEL = 3;
const HOVER_RADIUS = 34;
const HOVER_ALPHA = 0.34;
const WAVE_DURATION = 420;
const ENERGY_THRESHOLD = 0.012;

type Point = { x: number; y: number };

type Wave = Point & {
  start: number;
  maxDistance: number;
};

/**
 * Canvas overlay that must live inside a `.btn-pixel` element. It listens on
 * its parent: hovering lights grid cells around the pointer (~34px radius)
 * with an occasional random flicker, and a click sends a wave from the press
 * point. The animation loop runs only while needed, and reduced motion keeps
 * the canvas untouched.
 */
export function PixelCanvas({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const canvas: HTMLCanvasElement = canvasEl;
    const hostMaybe = canvas.parentElement;
    if (!hostMaybe) return;
    const host: HTMLElement = hostMaybe;

    const ctxMaybe = canvas.getContext("2d");
    if (!ctxMaybe) return;
    const ctx: CanvasRenderingContext2D = ctxMaybe;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let energy = new Float32Array(0);
    let raf = 0;
    let running = false;
    let lastFrame = 0;
    let hover = false;
    let pointer: Point | null = null;
    let nextFlicker = 0;
    let wave: Wave | null = null;

    function clearCanvas() {
      ctx.clearRect(0, 0, width, height);
    }

    function syncSize() {
      const rect = host.getBoundingClientRect();
      const nextWidth = Math.max(1, rect.width);
      const nextHeight = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(nextWidth * dpr);
      const pixelHeight = Math.round(nextHeight * dpr);

      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }

      if (width !== nextWidth || height !== nextHeight || cols === 0) {
        width = nextWidth;
        height = nextHeight;
        cols = Math.ceil(width / CELL);
        rows = Math.ceil(height / CELL);
        energy = new Float32Array(cols * rows);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) clearCanvas();
    }

    function lightHover(x: number, y: number, amount: number) {
      if (cols === 0 || rows === 0) return;
      const minCol = Math.max(0, Math.floor((x - HOVER_RADIUS) / CELL));
      const maxCol = Math.min(cols - 1, Math.floor((x + HOVER_RADIUS) / CELL));
      const minRow = Math.max(0, Math.floor((y - HOVER_RADIUS) / CELL));
      const maxRow = Math.min(rows - 1, Math.floor((y + HOVER_RADIUS) / CELL));

      for (let row = minRow; row <= maxRow; row += 1) {
        const base = row * cols;
        const cellY = row * CELL + PIXEL / 2;
        for (let col = minCol; col <= maxCol; col += 1) {
          const cellX = col * CELL + PIXEL / 2;
          const dx = cellX - x;
          const dy = cellY - y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance > HOVER_RADIUS) continue;
          const falloff = 1 - distance / HOVER_RADIUS;
          const target = amount * (0.18 + 0.82 * falloff * falloff);
          const index = base + col;
          if (energy[index] < target) energy[index] = target;
        }
      }
    }

    function lightWave(current: Wave, now: number) {
      const progress = Math.min(1, (now - current.start) / WAVE_DURATION);
      const eased = 1 - Math.pow(1 - progress, 3);
      const radius = current.maxDistance * eased;
      const thickness = 10 + 10 * (1 - progress);
      const strength = (1 - progress) * 0.95;
      if (strength <= 0) return;

      const minCol = Math.max(0, Math.floor((current.x - radius - thickness) / CELL));
      const maxCol = Math.min(cols - 1, Math.floor((current.x + radius + thickness) / CELL));
      const minRow = Math.max(0, Math.floor((current.y - radius - thickness) / CELL));
      const maxRow = Math.min(rows - 1, Math.floor((current.y + radius + thickness) / CELL));

      for (let row = minRow; row <= maxRow; row += 1) {
        const base = row * cols;
        const cellY = row * CELL + PIXEL / 2;
        for (let col = minCol; col <= maxCol; col += 1) {
          const cellX = col * CELL + PIXEL / 2;
          const dx = cellX - current.x;
          const dy = cellY - current.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const offset = Math.abs(distance - radius);
          if (offset > thickness) continue;
          const value = strength * (1 - offset / thickness);
          const index = base + col;
          if (energy[index] < value) energy[index] = value;
        }
      }
    }

    function draw() {
      clearCanvas();
      ctx.fillStyle = "#ffffff";
      for (let row = 0; row < rows; row += 1) {
        const base = row * cols;
        const y = row * CELL;
        for (let col = 0; col < cols; col += 1) {
          const value = energy[base + col];
          if (value <= ENERGY_THRESHOLD) continue;
          ctx.globalAlpha = Math.min(HOVER_ALPHA, value * HOVER_ALPHA);
          ctx.fillRect(col * CELL, y, PIXEL, PIXEL);
        }
      }
      ctx.globalAlpha = 1;
    }

    function tick(now: number) {
      raf = 0;
      if (!running) return;

      const dt = Math.min(48, Math.max(0, now - lastFrame));
      lastFrame = now;

      if (hover && pointer) {
        lightHover(pointer.x, pointer.y, 0.85);
        if (now >= nextFlicker && energy.length > 0) {
          energy[Math.floor(Math.random() * energy.length)] = 1;
          nextFlicker = now + 180 + Math.random() * 460;
        }
      }

      if (wave) {
        if ((now - wave.start) / WAVE_DURATION >= 1) {
          wave = null;
        } else {
          lightWave(wave, now);
        }
      }

      const decay = Math.exp(-dt / 130);
      let peak = 0;
      for (let index = 0; index < energy.length; index += 1) {
        let value = energy[index] * decay;
        if (value < ENERGY_THRESHOLD) {
          value = 0;
        } else if (value > peak) {
          peak = value;
        }
        energy[index] = value;
      }

      draw();

      if (hover || wave || peak > ENERGY_THRESHOLD) {
        raf = window.requestAnimationFrame(tick);
      } else {
        running = false;
        clearCanvas();
      }
    }

    function start() {
      if (reduced || running) return;
      running = true;
      lastFrame = performance.now();
      raf = window.requestAnimationFrame(tick);
    }

    function pointFromEvent(event: PointerEvent): Point {
      const rect = host.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function handlePointerMove(event: PointerEvent) {
      if (reduced || event.pointerType === "touch") return;
      const point = pointFromEvent(event);
      const wasHovering = hover;
      hover = true;
      pointer = point;
      lightHover(point.x, point.y, 0.85);
      if (!wasHovering) {
        nextFlicker = performance.now() + 180 + Math.random() * 300;
      }
      start();
    }

    function handlePointerLeave() {
      hover = false;
      pointer = null;
      nextFlicker = 0;
    }

    function handlePointerDown(event: PointerEvent) {
      if (reduced || event.button !== 0) return;
      const point = pointFromEvent(event);
      const buttonWidth = width || host.clientWidth;
      const buttonHeight = height || host.clientHeight;
      const maxDistance = Math.hypot(
        Math.max(point.x, buttonWidth - point.x),
        Math.max(point.y, buttonHeight - point.y),
      );
      wave = { ...point, start: performance.now(), maxDistance };
      start();
    }

    function handleMotionChange(event: MediaQueryListEvent) {
      reduced = event.matches;
      if (!reduced) return;
      hover = false;
      pointer = null;
      nextFlicker = 0;
      wave = null;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      running = false;
      energy.fill(0);
      clearCanvas();
    }

    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(host);
    syncSize();

    host.addEventListener("pointermove", handlePointerMove);
    host.addEventListener("pointerleave", handlePointerLeave);
    host.addEventListener("pointercancel", handlePointerLeave);
    host.addEventListener("pointerdown", handlePointerDown);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      resizeObserver.disconnect();
      host.removeEventListener("pointermove", handlePointerMove);
      host.removeEventListener("pointerleave", handlePointerLeave);
      host.removeEventListener("pointercancel", handlePointerLeave);
      host.removeEventListener("pointerdown", handlePointerDown);
      motionQuery.removeEventListener("change", handleMotionChange);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 h-full w-full rounded-[inherit]",
        className,
      )}
    />
  );
}
