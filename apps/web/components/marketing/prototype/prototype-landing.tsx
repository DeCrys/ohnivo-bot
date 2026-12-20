"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState, type CSSProperties } from "react";
import { PLANS, PLAN_ORDER, type PlanId } from "@ohnivo/shared";
import { LocaleSwitcher } from "@/components/dashboard/locale-switcher";
import "./prototype.css";

type Interval = "month" | "year";

const NAV_KEYS = ["new", "blueprint", "preview", "history"] as const;
const CHANNEL_KEYS = ["channel1", "channel2", "channel3"] as const;
const CATEGORY_KEYS = ["category1", "category2", "category3"] as const;
const ROLE_KEYS = ["role1", "role2", "role3"] as const;
const CHIP_KEYS = ["chip1", "chip2", "chip3", "chip4"] as const;

function billingHref(plan: PlanId, interval: Interval): string {
  if (plan === "free") return "/dashboard";
  const target = `/dashboard/billing?plan=${plan}&interval=${interval}`;
  return `/login?next=${encodeURIComponent(target)}`;
}

function delay(ms: number): CSSProperties {
  return { animationDelay: `${ms}ms` };
}

function LogoMark() {
  return (
    <svg viewBox="0 0 27 27" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="l-logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <path
        d="M25 8V5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v17a4 4 0 0 0 4 4h15a4 4 0 0 0 4-4v-3"
        stroke="url(#l-logo-gradient)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="10" cy="13.5" r="1.8" fill="#fff" />
      <circle cx="17" cy="13.5" r="1.8" fill="#fff" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4 10h11M11 6l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PrototypeLanding() {
  const t = useTranslations("marketing.prototype.landing");
  const tRoot = useTranslations("marketing.prototype");
  const tNav = useTranslations("marketing.nav");
  const tPricing = useTranslations("marketing.pricing");
  const locale = useLocale();
  const [interval, setInterval] = useState<Interval>("month");

  const numberFormat = new Intl.NumberFormat(locale === "cs" ? "cs-CZ" : "en-US", {
    style: "currency",
    currency: "CZK",
    maximumFractionDigits: 0,
  });
  const countFormat = new Intl.NumberFormat(locale === "cs" ? "cs-CZ" : "en-US");

  return (
    <div className="proto">
      <a href="#main" className="l-skip">
        {t("skip")}
      </a>
      <div className="l-glow" aria-hidden="true" />

      <header className="l-header">
        <nav className="l-nav" aria-label={t("menuLabel")}>
          <Link href="/" className="l-logo">
            <LogoMark />
            <span>ohnivo.</span>
          </Link>
          <div className="l-nav-links">
            <Link href="#flow">{tNav("how")}</Link>
            <Link href="#pricing">{tNav("pricing")}</Link>
            <Link href="/pricing#faq">{tNav("faq")}</Link>
          </div>
          <div className="l-nav-end">
            <LocaleSwitcher current={locale === "en" ? "en" : "cs"} compact />
            <Link href="/dashboard" className="l-nav-cta">
              {tNav("dashboard")}
              <ArrowIcon />
            </Link>
          </div>
        </nav>
      </header>

      <main id="main">
        <section id="top" className="l-section l-hero">
          <div className="l-wrap l-hero-grid">
            <div className="l-hero-copy">
              <span className="l-badge l-enter" style={delay(0)}>
                <i aria-hidden="true" />
                {t("hero.badge")}
              </span>
              <h1 className="l-title l-enter" style={delay(80)}>
                <span>{t("hero.title1")}</span>
                <span className="l-accent">{t("hero.title2")}</span>
              </h1>
              <p className="l-lede l-enter" style={delay(160)}>
                {t("hero.subtitle")}
              </p>
              <div className="l-actions l-enter" style={delay(240)}>
                <Link href="/dashboard" className="l-btn l-btn-primary">
                  {t("hero.primary")}
                  <ArrowIcon />
                </Link>
                <Link href="#pricing" className="l-btn l-btn-ghost">
                  {t("hero.secondary")}
                </Link>
              </div>
              <p className="l-note l-enter" style={delay(320)}>
                {t("hero.note")}
              </p>
            </div>

            <div id="product" className="l-window l-enter" style={delay(180)}>
              <div className="l-window-bar">
                <span className="l-window-title">{t("mock.title")}</span>
                <span className="l-status">
                  <i aria-hidden="true" />
                  {t("mock.status")}
                </span>
              </div>

              <div className="l-window-body">
                <aside className="l-side" aria-label={t("mock.navigationLabel")}>
                  <span className="l-side-mark">
                    <LogoMark />
                  </span>
                  {NAV_KEYS.map((key, index) => (
                    <span key={key} className={`l-side-item${index === 1 ? " l-side-on" : ""}`}>
                      <i aria-hidden="true" />
                      {t(`mock.nav.${key}`)}
                    </span>
                  ))}
                </aside>

                <div className="l-prompt-pane">
                  <span className="l-mini-label">{t("mock.promptLabel")}</span>
                  <p className="l-prompt">{t("mock.prompt")}</p>
                  <span className="l-generated">{t("mock.generated")}</span>
                </div>

                <div className="l-blueprint">
                  <div className="l-bp-group">
                    <h3>{t("mock.groups.categories")}</h3>
                    <div className="l-chips">
                      {CATEGORY_KEYS.map((key) => (
                        <span key={key} className="l-chip">
                          {t(`mock.${key}`)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="l-bp-group">
                    <h3>{t("mock.groups.channels")}</h3>
                    <div className="l-chips">
                      {CHANNEL_KEYS.map((key) => (
                        <span key={key} className="l-chip l-chip-mono">
                          {t(`mock.${key}`)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="l-bp-group">
                    <h3>{t("mock.groups.roles")}</h3>
                    <div className="l-chips">
                      {ROLE_KEYS.map((key) => (
                        <span key={key} className="l-chip l-chip-role">
                          {t(`mock.${key}`)}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="l-window-foot">
                <Link href="/dashboard" className="l-btn l-btn-soft">
                  {t("mock.edit")}
                </Link>
                <Link href="/dashboard" className="l-btn l-btn-primary">
                  {t("mock.apply")}
                  <ArrowIcon />
                </Link>
              </div>
            </div>
          </div>
          <a href="#flow" className="l-scroll">
            {t("hero.scroll")}
            <span aria-hidden="true">↓</span>
          </a>
        </section>

        <section id="flow" className="l-section l-flow">
          <div className="l-wrap">
            <div className="l-flow-copy">
              <span className="l-eyebrow">{t("flow.eyebrow")}</span>
              <h2>{t("flow.title")}</h2>
              <p>{t("flow.body")}</p>
              <div className="l-chips l-flow-chips">
                {CHIP_KEYS.map((key) => (
                  <span key={key} className="l-chip">
                    {t(`flow.${key}`)}
                  </span>
                ))}
              </div>
            </div>
            <ol className="l-steps">
              {[1, 2, 3, 4].map((step) => (
                <li key={step} className="l-step">
                  <span className="l-step-n">0{step}</span>
                  <div>
                    <h3>{t(`flow.step${step}Title`)}</h3>
                    <span className="l-step-meta">{t(`flow.step${step}Meta`)}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="pricing" className="l-section l-pricing">
          <div className="l-wrap">
            <div className="l-pricing-head">
              <div>
                <span className="l-eyebrow">{t("pricing.eyebrow")}</span>
                <h2>{t("pricing.title")}</h2>
              </div>
              <div className="l-toggle" role="group" aria-label={t("pricing.billingLabel")}>
                {(["month", "year"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={interval === value}
                    onClick={() => setInterval(value)}
                    className={interval === value ? "l-on" : undefined}
                  >
                    {value === "month" ? t("pricing.monthly") : t("pricing.yearly")}
                  </button>
                ))}
              </div>
            </div>

            <div className="l-plans">
              {PLAN_ORDER.map((id) => {
                const plan = PLANS[id];
                const price =
                  id === "free"
                    ? tPricing("freePrice")
                    : numberFormat.format(
                        interval === "month" ? plan.priceMonthCzk : plan.priceYearCzk,
                      );
                const period =
                  id === "free"
                    ? t("pricing.freePeriod")
                    : interval === "month"
                      ? tPricing("perMonth")
                      : tPricing("perYear");

                return (
                  <article key={id} className={`l-plan${plan.recommended ? " l-plan-pop" : ""}`}>
                    {plan.recommended ? (
                      <span className="l-pop-tag">{t("pricing.popular")}</span>
                    ) : null}
                    <h3>{id}</h3>
                    <div className="l-price">
                      {price}
                      <span>{period}</span>
                    </div>
                    <ul>
                      {[1, 2, 3].map((feature) => (
                        <li key={feature}>{tPricing(`${id}Feature${feature}`)}</li>
                      ))}
                      {id === "free" ? (
                        <li>{tPricing("freeNote")}</li>
                      ) : (
                        <>
                          <li>
                            {tPricing("generationsPerMonth", {
                              count: plan.monthlyGenerations,
                            })}
                          </li>
                          <li>
                            {countFormat.format(plan.monthlyCredits)} {tPricing("creditsSuffix")}
                          </li>
                        </>
                      )}
                    </ul>
                    <Link href={billingHref(id, interval)} className="l-btn l-btn-plan">
                      {tPricing("choose")}
                    </Link>
                  </article>
                );
              })}
            </div>
            <p className="l-note l-pricing-note">{t("pricing.note")}</p>
          </div>
        </section>

        <section className="l-section l-cta">
          <div className="l-wrap">
            <div className="l-cta-card">
              <span className="l-eyebrow">{t("cta.eyebrow")}</span>
              <h2>
                <span>{t("cta.title1")}</span>
                <span className="l-accent">{t("cta.title2")}</span>
              </h2>
              <p>{t("cta.body")}</p>
              <div className="l-actions">
                <Link href="/dashboard" className="l-btn l-btn-primary">
                  {t("cta.primary")}
                  <ArrowIcon />
                </Link>
                <Link href="/pricing#faq" className="l-btn l-btn-ghost">
                  {t("cta.secondary")}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="l-footer l-wrap">{tRoot("footer")}</footer>
    </div>
  );
}
