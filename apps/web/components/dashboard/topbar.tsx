import { getLocale, getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth/session";
import { isAdminUser } from "@/lib/auth/admin";
import { getCreditBalance } from "@/lib/credits";
import { avatarUrl } from "@/lib/discord";
import { getServiceClient } from "@/lib/supabase/service";
import type { NotificationRow } from "@/lib/types";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/dashboard/locale-switcher";
import { DashboardSectionNav } from "@/components/dashboard/section-nav";
import { TopbarClient } from "./topbar-client";

const NAV = [
  { href: "/dashboard/servers", key: "servers" },
  { href: "/dashboard/billing", key: "billing" },
] as const;

export async function Topbar() {
  const session = await requireUser();
  const tn = await getTranslations("dashboard.nav");
  const locale = await getLocale();

  const [balance, notificationsResult] = await Promise.all([
    getCreditBalance(session.user.id).catch(() => 0),
    getServiceClient()
      .from("notifications")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const notifications = (notificationsResult.data ?? []) as NotificationRow[];
  const unread = notifications.filter((notification) => !notification.read_at).length;
  const balanceLabel = new Intl.NumberFormat(locale).format(balance);
  const navLinks = NAV.map((link, index) => ({
    href: link.href,
    label: tn(link.key),
    index: String(index + 1).padStart(2, "0"),
    balanceLabel: link.key === "billing" ? balanceLabel : undefined,
  }));

  return (
    <>
      <div className="frame">
        <DashboardSectionNav
          links={navLinks}
          label={tn("sections")}
          variant="mobile"
        />
      </div>

      <header className="sticky top-0 z-40">
        <div className="frame border-b border-wire bg-void/85 backdrop-blur-md">
          <div className="pad flex h-16 items-center justify-between gap-4">
            <Logo />

            <DashboardSectionNav
              links={navLinks}
              label={tn("sections")}
              variant="desktop"
            />

            <div className="flex items-center gap-2 sm:gap-3">
              <LocaleSwitcher current={locale as "cs" | "en"} compact />
              <TopbarClient
                unread={unread}
                notifications={notifications.map((notification) => ({
                  id: notification.id,
                  title: notification.title,
                  body: notification.body,
                  href: notification.href,
                  read: Boolean(notification.read_at),
                  createdAt: notification.created_at,
                }))}
                user={{
                  name: session.user.global_name ?? session.user.username,
                  username: session.user.username,
                  avatar: avatarUrl(session.user.discord_id, session.user.avatar),
                }}
                isAdmin={isAdminUser(session.user)}
              />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
