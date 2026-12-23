import { getLocale, getTranslations } from "next-intl/server";
import { SiteNavbar } from "@/components/marketing/site-navbar";

const LINKS = [
  { href: "/#how-it-works", key: "how" },
  { href: "/pricing", key: "pricing" },
  { href: "/#faq", key: "faq" },
] as const;

export async function SiteHeader() {
  const t = await getTranslations("marketing.nav");
  const locale = await getLocale();

  return (
    <>
      <SiteNavbar
        links={LINKS.map((link) => ({ href: link.href, label: t(link.key) }))}
        label={t("sections")}
        locale={locale as "cs" | "en"}
        dashboardLabel={t("dashboard")}
        openLabel={t("openMenu")}
        closeLabel={t("closeMenu")}
      />
      <div className="h-16" aria-hidden="true" />
    </>
  );
}
