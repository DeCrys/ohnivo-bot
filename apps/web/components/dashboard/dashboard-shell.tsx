"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isFullPageDashboardRoute, isWideDashboardRoute } from "@/lib/dashboard-layout";
import { cn } from "@/lib/utils";
import { ParticleRays } from "@/components/ui/particle-rays";

export function DashboardShell({
  topbar,
  children,
}: {
  topbar: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const fullPage = isFullPageDashboardRoute(pathname);
  const wide = isWideDashboardRoute(pathname);

  return (
    <div
      className={cn(
        "app-surface relative isolate min-h-screen",
        fullPage && "dashboard-full-page",
        wide && "dashboard-wide",
      )}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-60 [mask-image:linear-gradient(to_bottom,black,black_72%,transparent)]"
        aria-hidden="true"
      >
        <ParticleRays
          color="#8b5cf6"
          particleColor="#ff9270"
          angle={0}
          spread={1}
          particleCount={8000}
          sparkle={1}
          rippleStrength={0.7}
        />
      </div>
      <div className="relative z-10">
        {topbar}
        <main
          className={cn(
            "min-h-[calc(100vh-4rem)] pb-20 pt-16 lg:min-h-[calc(100vh-6.25rem)]",
            !fullPage && "frame bg-transparent",
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
