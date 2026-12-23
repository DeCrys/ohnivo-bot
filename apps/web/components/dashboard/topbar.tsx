import { getLocale, getTranslations } from "next-intl/server";
import { requireUser } from "@/lib/auth/session";
import { isAdminUser } from "@/lib/auth/admin";
import { getCreditBalance } from "@/lib/credits";
import { avatarUrl } from "@/lib/discord";
import { getServiceClient } from "@/lib/supabase/service";
import type { NotificationRow } from "@/lib/types";
import { DashboardNavbar } from "@/components/dashboard/dashboard-navbar";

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
  const navLinks = NAV.map((link) => ({
    href: link.href,
    label:
      link.key === "billing"
        ? `${tn(link.key)} · ${balanceLabel}`
        : tn(link.key),
  }));

  return (
    <DashboardNavbar
      links={navLinks}
      label={tn("sections")}
      locale={locale as "cs" | "en"}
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
  );
}
