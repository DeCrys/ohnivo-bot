"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isFullPageDashboardRoute } from "@/lib/dashboard-layout";
import { cn } from "@/lib/utils";

export function DashboardShell({
  topbar,
  children,
}: {
  topbar: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const fullPage = isFullPageDashboardRoute(pathname);

  return (
    <div className={cn("app-surface min-h-screen", fullPage && "dashboard-full-page")}>
      {topbar}
      <main
        className={cn(
          "min-h-[calc(100vh-4rem)] pb-20 lg:min-h-[calc(100vh-6.25rem)]",
          !fullPage && "frame",
        )}
      >
        {children}
      </main>
    </div>
  );
}
