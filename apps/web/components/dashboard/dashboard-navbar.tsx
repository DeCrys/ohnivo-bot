"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/dashboard/locale-switcher";
import { TopbarClient } from "@/components/dashboard/topbar-client";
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
import { guildIdFromDashboardPath } from "@/lib/dashboard-layout";

interface DashboardNavLink {
  href: string;
  label: string;
  exact?: boolean;
}

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
}

interface DashboardNavbarProps {
  links: DashboardNavLink[];
  label: string;
  locale: "cs" | "en";
  unread: number;
  notifications: NotificationItem[];
  user: { name: string; username: string; avatar: string };
  isAdmin: boolean;
}

function isLinkActive(pathname: string, href: string, exact = false): boolean {
  const current = pathname.replace(/\/+$/, "") || "/";
  const target = href.replace(/\/+$/, "") || "/";
  if (exact) return current === target;
  const currentPage = current === target;
  const buildFlow =
    target === "/dashboard/servers" && current.startsWith("/dashboard/new/");
  return currentPage || current.startsWith(`${target}/`) || buildFlow;
}

export function DashboardNavbar({
  links,
  label,
  locale,
  unread,
  notifications,
  user,
  isAdmin,
}: DashboardNavbarProps) {
  const pathname = usePathname();
  const t = useTranslations("dashboard.nav");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const guildId = guildIdFromDashboardPath(pathname);
  const guildLinks: DashboardNavLink[] = guildId
    ? [
        { href: `/dashboard/${guildId}`, label: t("home"), exact: true },
        { href: `/dashboard/${guildId}/ai`, label: t("ai") },
        { href: `/dashboard/${guildId}/modules`, label: t("modules") },
      ]
    : [];
  const navLinks: DashboardNavLink[] =
    guildLinks.length === 0
      ? links
      : [
          ...links.filter((link) => link.href !== "/dashboard/billing"),
          ...guildLinks,
          ...links.filter((link) => link.href === "/dashboard/billing"),
        ];

  const navItems = navLinks.map((link) => ({
    name: link.label,
    link: link.href,
    active: isLinkActive(pathname, link.href, link.exact),
  }));

  const userMenu = (
    <TopbarClient
      unread={unread}
      notifications={notifications}
      user={user}
      isAdmin={isAdmin}
    />
  );

  return (
    <Navbar>
      <NavBody>
        <Logo />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <NavItems items={navItems} />
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <LocaleSwitcher current={locale} compact />
          {userMenu}
        </div>
      </NavBody>

      <MobileNav>
        <MobileNavHeader>
          <Logo />
          <div className="flex items-center gap-2">
            {userMenu}
            <MobileNavToggle
              isOpen={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              openLabel={t("openMenu")}
              closeLabel={t("closeMenu")}
            />
          </div>
        </MobileNavHeader>

        <MobileNavMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        >
          <nav aria-label={label} className="flex w-full flex-col gap-1">
            {navLinks.map((link) => {
              const active = isLinkActive(pathname, link.href, link.exact);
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
          <div className="mt-2 border-t border-wire pt-3">
            <LocaleSwitcher current={locale} />
          </div>
        </MobileNavMenu>
      </MobileNav>
    </Navbar>
  );
}
