"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/dashboard/locale-switcher";
import {
  MobileNav,
  MobileNavHeader,
  MobileNavMenu,
  MobileNavToggle,
  NavBody,
  Navbar,
  NavItems,
} from "@/components/ui/resizable-navbar";
import { cn } from "@/lib/utils";

interface SiteNavLink {
  href: string;
  label: string;
}

interface SiteNavbarProps {
  links: SiteNavLink[];
  label: string;
  locale: "cs" | "en";
  dashboardLabel: string;
  openLabel: string;
  closeLabel: string;
}

export function SiteNavbar({
  links,
  label,
  locale,
  dashboardLabel,
  openLabel,
  closeLabel,
}: SiteNavbarProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href.startsWith("/") && !href.includes("#") && pathname === href;

  const navItems = links.map((link) => ({
    name: link.label,
    link: link.href,
    active: isActive(link.href),
  }));

  return (
    <Navbar>
      <NavBody>
        <Logo />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <NavItems items={navItems} />
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <LocaleSwitcher current={locale} compact />
          <Link href="/login" className="btn-wire focus-ring whitespace-nowrap px-4 text-[13px]">
            {dashboardLabel}
          </Link>
        </div>
      </NavBody>

      <MobileNav>
        <MobileNavHeader>
          <Logo />
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <LocaleSwitcher current={locale} compact />
            </div>
            <MobileNavToggle
              isOpen={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              openLabel={openLabel}
              closeLabel={closeLabel}
            />
          </div>
        </MobileNavHeader>

        <MobileNavMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        >
          <nav aria-label={label} className="flex w-full flex-col gap-1">
            {links.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "focus-ring flex min-h-[44px] items-center rounded-inner px-3 text-[14px] transition-colors motion-reduce:transition-none",
                    active
                      ? "border border-spark-500/40 bg-spark-500/[0.12] text-white"
                      : "border border-transparent text-chalk-300 hover:bg-white/[0.04] hover:text-white",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-2 flex w-full flex-col gap-3 border-t border-wire pt-3">
            <div className="sm:hidden">
              <LocaleSwitcher current={locale} />
            </div>
            <Link
              href="/login"
              onClick={() => setIsMobileMenuOpen(false)}
              className="btn-wire focus-ring w-full justify-center"
            >
              {dashboardLabel}
            </Link>
          </div>
        </MobileNavMenu>
      </MobileNav>
    </Navbar>
  );
}
