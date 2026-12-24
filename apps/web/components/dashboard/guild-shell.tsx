"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isFullPageDashboardRoute } from "@/lib/dashboard-layout";

export function GuildShell({
  header,
  children,
}: {
  header: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();

  if (isFullPageDashboardRoute(pathname)) {
    return <div className="pad py-6 lg:py-8">{children}</div>;
  }

  return (
    <div className="pad py-8">
      {header}
      {children}
    </div>
  );
}
