"use client";

import { useEffect } from "react";

export function ScrollRevealObserver() {
  useEffect(() => {
    const items = Array.from(
      document.querySelectorAll<HTMLElement>("[data-scroll-reveal]"),
    );
    if (items.length === 0) return;

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;

    const revealAll = () => {
      items.forEach((item) => {
        item.dataset.revealState = "visible";
      });
      observer?.disconnect();
    };

    if (reduceQuery.matches || typeof IntersectionObserver === "undefined") {
      revealAll();
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!(entry.target instanceof HTMLElement)) return;
          const item = entry.target;
          item.dataset.revealState = entry.isIntersecting ? "visible" : "hidden";
        });
      },
      { threshold: 0.01 },
    );

    items.forEach((item) => {
      const rect = item.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
        item.dataset.revealState = "visible";
      } else {
        item.dataset.revealState = "hidden";
      }
      observer?.observe(item);
    });

    const onReduceMotion = (event: MediaQueryListEvent) => {
      if (event.matches) revealAll();
    };
    reduceQuery.addEventListener("change", onReduceMotion);

    return () => {
      observer?.disconnect();
      reduceQuery.removeEventListener("change", onReduceMotion);
    };
  }, []);

  return null;
}
