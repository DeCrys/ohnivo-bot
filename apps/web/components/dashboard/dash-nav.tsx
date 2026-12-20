"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Cockpit navigation: bracketed mono items, cyan fill on the active route.
 * Matched by pathname prefix so nested routes keep their parent lit.
 */
export function DashNav({
  links,
  label,
  className,
}: {
  links: { href: string; label: string }[];
  label: string;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className={cn("items-center gap-1", className)}>
      {links.map((link) => {
        const active =
          pathname === link.href ||
          (link.href !== "/dashboard" && pathname.startsWith(link.href));

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "focus-ring hud-cut-sm inline-flex min-h-[40px] items-center gap-1.5 border-2 px-3 font-mono text-[10px] uppercase leading-none tracking-hud transition-colors duration-150 motion-reduce:transition-none",
              active
                ? "border-spark-500 bg-spark-500/[0.12] text-spark-200 shadow-glow"
                : "border-transparent text-chalk-400 hover:border-spark-500/60 hover:bg-spark-500/[0.05] hover:text-chalk",
            )}
          >
            <span aria-hidden="true" className="text-chalk-500">
              /
            </span>
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
