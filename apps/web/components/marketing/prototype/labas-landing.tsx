"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { PLANS, PLAN_ORDER, type PlanId } from "@ohnivo/shared";
import { LocaleSwitcher } from "@/components/dashboard/locale-switcher";
import "./labas.css";

type Interval = "month" | "year";

const NAV_ITEMS = [
  { key: "home", href: "#top" },
  { key: "works", href: "#works" },
  { key: "method", href: "#method" },
  { key: "expertise", href: "#expertise" },
  { key: "reviews", href: "#reviews" },
  { key: "faq", href: "#faq" },
  { key: "contact", href: "/pricing" },
] as const;

const PILLARS = [1, 2, 3] as const;
const STATS = [1, 2, 3] as const;
const WORKS = [1, 2, 3, 4, 5, 6] as const;
const METRICS = [1, 2, 3] as const;
const FEATURES = [1, 2, 3, 4, 5] as const;
const QUALITIES = [1, 2, 3] as const;
const REVIEWS = [1, 2, 3] as const;
const FAQS = [1, 2, 3, 4] as const;

function billingHref(plan: PlanId, interval: Interval): string {
  if (plan === "free") return "/dashboard";
  const target = `/dashboard/billing?plan=${plan}&interval=${interval}`;
  return `/login?next=${encodeURIComponent(target)}`;
}

function Mark() {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M23.5 8.5V6a4 4 0 0 0-4-4h-11a4 4 0 0 0-4 4v16a4 4 0 0 0 4 4h11a4 4 0 0 0 4-4v-2.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="10" cy="14" r="1.8" fill="currentColor" />
      <circle cx="17.5" cy="14" r="1.8" fill="currentColor" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h13M13 7l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.4" />
      <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function LabasLanding() {
  const t = useTranslations("marketing.labas");
  const tNav = useTranslations("marketing.nav");
  const tPricing = useTranslations("marketing.pricing");
  const locale = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [interval, setInterval] = useState<Interval>("month");
  const [activeFeature, setActiveFeature] = useState(0);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const numberFormat = new Intl.NumberFormat(locale === "cs" ? "cs-CZ" : "en-US", {
    style: "currency",
    currency: "CZK",
    maximumFractionDigits: 0,
  });
  const countFormat = new Intl.NumberFormat(locale === "cs" ? "cs-CZ" : "en-US");

  function moveCard(event: MouseEvent<HTMLAnchorElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    event.currentTarget.style.setProperty("--mx", `${(x * 26).toFixed(2)}px`);
    event.currentTarget.style.setProperty("--my", `${(y * 26).toFixed(2)}px`);
  }

  function resetCard(event: MouseEvent<HTMLAnchorElement>) {
    event.currentTarget.style.setProperty("--mx", "0px");
    event.currentTarget.style.setProperty("--my", "0px");
  }

  return (
    <div className={`labas${menuOpen ? " menu-is-open" : ""}`}>
      <a href="#top" className="lb-skip">
        {t("skip")}
      </a>

      <header id="HEADER" className="lb-header">
        <div className="lb-header-inner">
          <Link href="/" className="lb-logo" aria-label="Ohnivo">
            <Mark />
            <span>ohnivo.</span>
          </Link>

          <button
            type="button"
            className={`lb-menu-trigger${menuOpen ? " is-open" : ""}`}
            aria-expanded={menuOpen}
            aria-controls="lb-menu"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span className="lb-menu-trigger-labels">
              <span>{t("menu.open")}</span>
              <span>{t("menu.close")}</span>
            </span>
            <svg className="lb-menu-trigger-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 8h16M4 16h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>

          <div className="lb-header-end">
            <LocaleSwitcher current={locale === "en" ? "en" : "cs"} compact />
            <Link href="/dashboard" className="lb-pill lb-pill-white lb-header-cta">
              {tNav("dashboard")}
              <Arrow />
            </Link>
          </div>
        </div>

        <div id="lb-menu" className="lb-menu" aria-hidden={!menuOpen}>
          <div className="lb-menu-panel" />
          <div className="lb-menu-inner">
            <div className="lb-menu-top">
              <Link href="/" className="lb-logo lb-logo-dark" aria-label="Ohnivo" onClick={() => setMenuOpen(false)}>
                <Mark />
                <span>ohnivo.</span>
              </Link>
              <LocaleSwitcher current={locale === "en" ? "en" : "cs"} compact />
            </div>

            <div className="lb-menu-grid">
              <nav className="lb-menu-nav" aria-label={t("menu.label")}>
                <span className="lb-menu-label">{t("menu.navTitle")}</span>
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="lb-menu-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    {t(`nav.${item.key}`)}
                  </Link>
                ))}
              </nav>

              <div className="lb-menu-side">
                <span className="lb-menu-label">{t("menu.previewTitle")}</span>
                <div className="lb-menu-preview lb-menu-preview-blueprint">
                  <span>{t("expertise.item2")}</span>
                  <i aria-hidden="true" />
                </div>
                <div className="lb-menu-preview lb-menu-preview-apply">
                  <span>{t("expertise.item5")}</span>
                  <i aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="lb-menu-bottom">{t("menu.cities")}</div>
          </div>
        </div>
      </header>

      <main id="MAIN">
        <section id="top" className="lb-section lb-hero">
          <div className="lb-sticky lb-hero-sticky">
            <span className="lb-kicker">{t("hero.kicker")}</span>
            <h1 className="lb-display lb-hero-display">
              <span>{t("hero.title1")}</span>
              <span>{t("hero.title2")}</span>
            </h1>
            <div className="lb-hero-meta">
              <h2>{t("hero.metaTitle")}</h2>
              <p>{t("hero.metaBody")}</p>
              <Link href="/dashboard" className="lb-pill lb-pill-white">
                {t("hero.cta")}
                <Arrow />
              </Link>
            </div>
            <a href="#intro" className="lb-scroll" aria-label={t("hero.scroll")}>
              <Spinner />
            </a>
          </div>
        </section>

        <section id="intro" className="lb-section lb-intro">
          <div className="lb-container">
            <span className="lb-eyebrow lb-eyebrow-light">{t("intro.eyebrow")}</span>
            <h2 className="lb-display lb-intro-title">{t("intro.title")}</h2>
            <div className="lb-intro-grid">
              <div className="lb-intro-copy">
                <p>{t("intro.body1")}</p>
                <p>{t("intro.body2")}</p>
              </div>
              <div className="lb-pillars">
                {PILLARS.map((item) => (
                  <div key={item} className="lb-pillar">
                    <span className="lb-pillar-n">0{item}</span>
                    <div>
                      <h3>{t(`intro.pillar${item}Title`)}</h3>
                      <p>{t(`intro.pillar${item}Body`)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="lb-stats">
              {STATS.map((item) => (
                <span key={item} className="lb-stat">
                  {t(`intro.stat${item}`)}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="lb-section lb-tagline">
          <div className="lb-sticky lb-tagline-sticky">
            <div className="lb-container">
              <h2 className="lb-display lb-tagline-title">
                <span>{t("tagline.title1")}</span>
                <span>{t("tagline.title2")}</span>
              </h2>
              <p>{t("tagline.body")}</p>
              <Link href="#method" className="lb-link-arrow">
                {t("tagline.cta")}
                <Arrow />
              </Link>
            </div>
          </div>
        </section>

        <section id="works" className="lb-section lb-works">
          <div className="lb-container">
            <span className="lb-eyebrow">{t("works.label")}</span>
            <h2 className="lb-display lb-works-title">
              {t("works.title1")}
              <strong>{t("works.title2")}</strong>
            </h2>
            <div className="lb-works-grid">
              {WORKS.map((item) => (
                <Link
                  key={item}
                  href="/dashboard"
                  className={`lb-work lb-work-${item}`}
                  onMouseMove={moveCard}
                  onMouseLeave={resetCard}
                >
                  <span className="lb-work-media" aria-hidden="true" />
                  <span className="lb-work-shade" aria-hidden="true" />
                  <span className="lb-work-body">
                    <span className="lb-work-label">{t("works.label")}</span>
                    <span className="lb-work-head">
                      <h3>{t(`works.card${item}Title`)}</h3>
                      <span className="lb-work-tag">{t(`works.card${item}Tag`)}</span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="method" className="lb-section lb-method">
          <div className="lb-marquee" aria-hidden="true">
            <div className="lb-marquee-track">
              <span>{t("method.marquee")}</span>
              <span>{t("method.marquee")}</span>
              <span>{t("method.marquee")}</span>
            </div>
          </div>
          <div className="lb-container lb-method-grid">
            <div>
              <span className="lb-eyebrow lb-eyebrow-light">{tNav("how")}</span>
              <h2 className="lb-display lb-method-title">{t("method.title")}</h2>
              <p className="lb-method-copy">{t("method.body")}</p>
              <Link href="/pricing" className="lb-link-arrow lb-link-light">
                {t("method.cta")}
                <Arrow />
              </Link>
            </div>
            <div className="lb-metrics">
              {METRICS.map((item) => (
                <div key={item} className="lb-metric">
                  <span className="lb-metric-n">0{item}</span>
                  <p>{t(`method.metric${item}`)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="expertise" className="lb-section lb-expertise">
          <div className="lb-container">
            <span className="lb-eyebrow">{t("nav.expertise")}</span>
            <h2 className="lb-display lb-expertise-title">{t("expertise.title")}</h2>
            <div className="lb-expertise-layout">
              <div className="lb-expertise-list">
                {FEATURES.map((item, index) => (
                  <button
                    key={item}
                    type="button"
                    className={`lb-expertise-item${activeFeature === index ? " is-active" : ""}`}
                    onMouseEnter={() => setActiveFeature(index)}
                    onFocus={() => setActiveFeature(index)}
                  >
                    <span className="lb-expertise-n">0{item}</span>
                    <span className="lb-expertise-name">{t(`expertise.item${item}`)}</span>
                    <Arrow />
                  </button>
                ))}
              </div>
              <div
                className={`lb-expertise-preview lb-preview-${activeFeature + 1}`}
                style={{ "--preview-index": activeFeature } as CSSProperties}
                aria-hidden="true"
              >
                <span>{t(`expertise.item${activeFeature + 1}`)}</span>
                <div className="lb-expertise-preview-mark">
                  <Mark />
                </div>
              </div>
            </div>
            <Link href="/dashboard" className="lb-link-arrow">
              {t("expertise.cta")}
              <Arrow />
            </Link>
          </div>
        </section>

        <section className="lb-section lb-beyond">
          <div className="lb-sticky lb-beyond-sticky">
            <div className="lb-container">
              <span className="lb-eyebrow lb-eyebrow-light">{t("hero.kicker")}</span>
              <h2 className="lb-display lb-beyond-title">
                {t("beyond.title1")}
                <strong>{t("beyond.title2")}</strong>
              </h2>
              <p>{t("beyond.body")}</p>
              <Link href="/dashboard" className="lb-pill lb-pill-white">
                {t("beyond.cta")}
                <Arrow />
              </Link>
            </div>
          </div>
        </section>

        <section className="lb-section lb-spotlight">
          <div className="lb-container lb-spotlight-grid">
            <div>
              <h2 className="lb-display lb-spotlight-title">
                {t("spotlight.title1")}
                <strong>{t("spotlight.title2")}</strong>
              </h2>
              <p>{t("spotlight.body")}</p>
              <Link href="/pricing" className="lb-link-arrow">
                {t("spotlight.cta")}
                <Arrow />
              </Link>
            </div>
            <div className="lb-spotlight-mark">
              <Mark />
            </div>
          </div>
        </section>

        <section className="lb-section lb-quality">
          <div className="lb-sticky lb-quality-sticky">
            <div className="lb-container">
              <h2 className="lb-display lb-quality-title">{t("quality.title")}</h2>
              <div className="lb-quality-grid">
                {QUALITIES.map((item) => (
                  <article key={item} className="lb-quality-card">
                    <span className="lb-quality-n">0{item}</span>
                    <h3>{t(`quality.card${item}Title`)}</h3>
                    <p>{t(`quality.card${item}Body`)}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="lb-section lb-plans">
          <div className="lb-container">
            <div className="lb-plans-head">
              <h2>{t("plans.title")}</h2>
              <div className="lb-toggle" role="group" aria-label={t("plans.billingLabel")}>
                {(["month", "year"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={interval === value}
                    className={interval === value ? "is-on" : undefined}
                    onClick={() => setInterval(value)}
                  >
                    {value === "month" ? t("plans.monthly") : t("plans.yearly")}
                  </button>
                ))}
              </div>
            </div>
            <div className="lb-plan-grid">
              {PLAN_ORDER.map((id) => {
                const plan = PLANS[id];
                const price =
                  id === "free"
                    ? t("plans.free")
                    : numberFormat.format(
                        interval === "month" ? plan.priceMonthCzk : plan.priceYearCzk,
                      );
                const period =
                  id === "free"
                    ? ""
                    : interval === "month"
                      ? t("plans.perMonth")
                      : t("plans.perYear");
                return (
                  <article key={id} className={`lb-plan${plan.recommended ? " is-recommended" : ""}`}>
                    <span className="lb-plan-name">{id === "free" ? tPricing("freeName") : id}</span>
                    <span className="lb-plan-price">
                      {price}
                      <small>{period}</small>
                    </span>
                    <p>
                      {id === "free"
                        ? tPricing("freeParagraph")
                        : `${countFormat.format(plan.monthlyCredits)} ${tPricing("creditsSuffix")}`}
                    </p>
                    <Link href={billingHref(id, interval)} className="lb-plan-cta">
                      {t("plans.choose")}
                      <Arrow />
                    </Link>
                  </article>
                );
              })}
            </div>
            <p className="lb-plans-note">{t("plans.note")}</p>
          </div>
        </section>

        <section id="reviews" className="lb-section lb-reviews">
          <div className="lb-container">
            <h2 className="lb-display lb-reviews-title">
              {t("reviews.title1")}
              <strong>{t("reviews.title2")}</strong>
            </h2>
            <div className="lb-reviews-grid">
              {REVIEWS.map((item) => (
                <article key={item} className="lb-review">
                  <h3>{t(`reviews.item${item}Title`)}</h3>
                  <p>{t(`reviews.item${item}Body`)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="lb-section lb-faq">
          <div className="lb-container">
            <h2 className="lb-display lb-faq-title">
              {t("faq.title1")}
              <strong>{t("faq.title2")}</strong>
            </h2>
            <div className="lb-faq-list">
              {FAQS.map((item) => (
                <details key={item} className="lb-faq-item">
                  <summary>
                    {t(`faq.q${item}`)}
                    <span aria-hidden="true" />
                  </summary>
                  <p>{t(`faq.a${item}`)}</p>
                </details>
              ))}
            </div>
            <Link href="/pricing#faq" className="lb-link-arrow">
              {t("faq.more")}
              <Arrow />
            </Link>
          </div>
        </section>
      </main>

      <footer className="lb-footer">
        <div className="lb-container lb-footer-hero">
          <h2 className="lb-display">
            {t("footer.title1")}
            <strong>{t("footer.title2")}</strong>
          </h2>
          <Link href="/dashboard" className="lb-pill lb-pill-white">
            {t("footer.cta")}
            <Arrow />
          </Link>
        </div>

        <div className="lb-container lb-footer-panel">
          <div className="lb-footer-column lb-footer-brand">
            <Link href="/" className="lb-logo lb-logo-dark" aria-label="Ohnivo">
              <Mark />
              <span>ohnivo.</span>
            </Link>
            <p>{t("footer.cities")}</p>
          </div>
          <div className="lb-footer-column">
            <h3>{t("footer.exploreTitle")}</h3>
            {NAV_ITEMS.map((item) => (
              <Link key={item.key} href={item.href}>
                {t(`nav.${item.key}`)}
              </Link>
            ))}
          </div>
          <div className="lb-footer-column">
            <h3>{t("footer.serviceTitle")}</h3>
            {FEATURES.map((item) => (
              <Link key={item} href="/dashboard">
                {t(`expertise.item${item}`)}
              </Link>
            ))}
          </div>
          <div className="lb-footer-column lb-footer-end">
            <LocaleSwitcher current={locale === "en" ? "en" : "cs"} compact />
            <div className="lb-footer-legals">
              <Link href="/pricing">{t("footer.legal")}</Link>
              <Link href="/pricing">{t("footer.privacy")}</Link>
              <Link href="/pricing">{t("footer.cookies")}</Link>
            </div>
            <span>{t("footer.copyright")}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
