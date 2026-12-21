"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isFullPageDashboardRoute } from "@/lib/dashboard-layout";

export function GuildShell({
  sidebar,
  header,
  children,
}: {
  sidebar: ReactNode;
  header: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();

  if (isFullPageDashboardRoute(pathname)) {
    return <div className="pad py-6 lg:py-8">{children}</div>;
  }

  return (
    <div className="pad grid gap-8 py-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-8">
      {sidebar}
      <div className="min-w-0">
        {header}
        {children}
      </div>
    </div>
  );
}
