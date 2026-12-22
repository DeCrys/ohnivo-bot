"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { PixelCanvas } from "@/components/ui/pixel-canvas";
import { cn } from "@/lib/utils";

export type PixelButtonSize = "sm" | "md" | "lg";

const sizeClasses: Record<PixelButtonSize, string> = {
  sm: "min-h-11 px-3.5 text-[13px]",
  md: "min-h-11 px-4 text-[14px]",
  lg: "min-h-12 px-6 text-[15px]",
};

export interface PixelButtonProps {
  href: string;
  /** CSS colour or token, e.g. `var(--pixel-build)`. Defaults to the build violet. */
  color?: string;
  children: ReactNode;
  className?: string;
  size?: PixelButtonSize;
  target?: string;
  rel?: string;
}

/**
 * Link button with the pixel grid surface shared by every primary action.
 * The static grid, top highlight and glow live in `.btn-pixel`; the canvas
 * overlay adds cursor light, random flicker and a click wave. Reduced motion
 * leaves the button completely static.
 */
export function PixelButton({
  href,
  color = "var(--pixel-build)",
  children,
  className,
  size = "sm",
  target,
  rel,
}: PixelButtonProps) {
  const classes = cn(
    "btn-pixel focus-ring inline-flex cursor-pointer select-none items-center justify-center gap-2 rounded-control font-sans font-medium leading-none",
    sizeClasses[size],
    className,
  );
  const style = { "--pixel-color": color } as CSSProperties;
  const content = (
    <>
      <PixelCanvas />
      {children}
    </>
  );
  const isNativeAnchor =
    /^(https?:)?\/\//i.test(href) || href.startsWith("/api/") || href.startsWith("mailto:");

  if (isNativeAnchor) {
    return (
      <a href={href} target={target} rel={rel} style={style} className={classes}>
        {content}
      </a>
    );
  }

  return (
    <Link href={href} target={target} rel={rel} style={style} className={classes}>
      {content}
    </Link>
  );
}
