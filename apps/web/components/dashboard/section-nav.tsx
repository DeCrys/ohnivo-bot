"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface DashboardNavLink {
  href: string;
  label: string;
  index: string;
  balanceLabel?: string;
}

export function DashboardSectionNav({
  links,
  label,
  variant,
}: {
  links: DashboardNavLink[];
  label: string;
  variant: "mobile" | "desktop";
}) {
  const pathname = usePathname();
  const mobile = variant === "mobile";

  return (
    <nav
      aria-label={label}
      className={
        mobile
          ? "carousel-fade pad flex items-center gap-5 overflow-x-auto lg:hidden"
          : "hidden items-center gap-8 lg:flex"
      }
    >
      {links.map((link) => {
        const currentPage = pathname === link.href;
        const buildFlow =
          link.href === "/dashboard/servers" && pathname.startsWith("/dashboard/new/");
        const active = currentPage || pathname.startsWith(`${link.href}/`) || buildFlow;

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={currentPage ? "page" : active ? "location" : undefined}
            className={cn(
              "mono-label focus-ring inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-pill border px-3.5 transition-colors motion-reduce:transition-none",
              mobile ? "text-chalk-300" : "px-4",
              active
                ? "border-spark-500/50 bg-spark-500/[0.10] text-spark-200 shadow-glow"
                : "border-wire text-chalk-300 hover:bg-white/[0.04] hover:text-chalk",
            )}
          >
            {mobile ? (
              <span className="text-chalk-500">{link.index}</span>
            ) : null}
            {active ? (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-pill bg-spark-300"
              />
            ) : null}
            {link.label}
            {link.balanceLabel ? (
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-1.5 w-1.5 rounded-pill bg-spark-300"
                  aria-hidden="true"
                />
                <span className="tabular-nums text-chalk-500">{link.balanceLabel}</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
