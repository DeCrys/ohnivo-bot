"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Launcher navigation: mono uppercase items separated by glowing cyan dots,
 * a cyan underline on the active route and a soft glow on hover. Client-side
 * only so the active tick follows the current pathname.
 */
export function SiteNav({
  links,
  label,
}: {
  links: { href: string; label: string }[];
  label: string;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="hidden shrink-0 items-center lg:flex">
      {links.map((link, index) => {
        const active = pathname === link.href;

        return (
          <Fragment key={link.href}>
            {index > 0 ? (
              <span
                aria-hidden="true"
                className="mx-1 h-1 w-1 shrink-0 rounded-pill bg-spark-500 shadow-glow"
              />
            ) : null}
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "focus-ring group relative inline-flex min-h-[40px] items-center whitespace-nowrap px-2.5 font-mono text-[10px] uppercase leading-none tracking-hud transition-colors duration-150 motion-reduce:transition-none 2xl:px-3 2xl:text-[11px]",
                active ? "text-spark-200" : "text-chalk-300 hover:text-chalk",
              )}
            >
              {link.label}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-3 bottom-1 h-[3px] bg-spark-500 transition-opacity duration-150 motion-reduce:transition-none",
                  active ? "opacity-100 shadow-glow" : "opacity-0 group-hover:opacity-60",
                )}
              />
            </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}
