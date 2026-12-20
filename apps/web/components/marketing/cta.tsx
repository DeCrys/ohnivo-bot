import { getTranslations } from "next-intl/server";
import { CtaBand } from "@/components/marketing/ui";

export async function CtaSection() {
  const t = await getTranslations("marketing.cta");

  return (
    <CtaBand
      title={t("title")}
      body={t("body")}
      button={t("button")}
      href="/login"
    />
  );
}
