"use client";

import { useEffect, useRef } from "react";

interface ToolVideoPreviewProps {
  src: string;
  poster: string;
}

export function ToolVideoPreview({ src, poster }: ToolVideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const play = () => {
      if (reducedMotion.matches) return;
      void video.play().catch((error: unknown) => {
        console.error("[ai-hub] video preview playback failed", error);
      });
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !document.hidden) {
          play();
        } else {
          video.pause();
        }
      },
      { threshold: 0.5 },
    );
    const handleMotionChange = () => {
      if (reducedMotion.matches) {
        video.pause();
      } else if (visible && !document.hidden) {
        play();
      }
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        video.pause();
      } else if (visible) {
        play();
      }
    };

    observer.observe(video);
    reducedMotion.addEventListener("change", handleMotionChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      video.pause();
    };
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      aria-hidden="true"
      tabIndex={-1}
      muted
      loop
      playsInline
      preload="none"
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
