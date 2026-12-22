import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, Layers, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { PixelButton } from "@/components/ui/pixel-button";
import { getSession } from "@/lib/auth/session";

function safeNext(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard/servers";
  return value;
}

const BULLETS = [
  { key: "bullet1", Icon: Sparkles },
  { key: "bullet2", Icon: ShieldCheck },
  { key: "bullet3", Icon: Layers },
] as const;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string; error?: string };
}) {
  const session = await getSession();
  const next = safeNext(searchParams.next);
  if (session) redirect(next);

  const t = await getTranslations("auth");

  return (
    <div className="blueprint">
      <div className="frame flex min-h-screen flex-col">
        <header className="pad flex h-16 shrink-0 items-center justify-between gap-6 border-b border-wire">
          <Logo />
          <Link
            href="/"
            className="focus-ring group inline-flex min-h-[44px] items-center gap-2 rounded-control text-[13px] font-medium text-chalk-300 transition-colors hover:text-chalk motion-reduce:transition-none"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="link-rule py-1">{t("backHome")}</span>
          </Link>
        </header>

        <main className="relative flex flex-1 items-center overflow-hidden py-10 sm:py-14">
          <div className="pointer-events-none absolute inset-0 bg-spark-radial" aria-hidden="true" />

          <div className="pad relative grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-16">
            <section className="max-w-[34rem]" aria-labelledby="auth-title">
              <p className="inline-flex items-center gap-2 rounded-pill border border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium leading-none text-chalk-300">
                <span className="h-1.5 w-1.5 rounded-pill bg-spark-300 shadow-glow" aria-hidden="true" />
                {t("eyebrow")}
              </p>

              <h1
                id="auth-title"
                className="display mt-6 max-w-[13ch] text-[clamp(2.5rem,4.5vw,3.75rem)] leading-[1.04]"
              >
                {t("title")}
              </h1>

              <p className="mt-5 max-w-[32rem] text-pretty text-[16px] leading-[1.65] text-chalk-400 sm:text-[17px]">
                {t("subtitle")}
              </p>

              {searchParams.error ? (
                <p
                  role="alert"
                  className="mt-6 max-w-[32rem] rounded-inner border border-red-500/25 bg-red-500/[0.08] px-4 py-3 text-[14px] leading-relaxed text-red-200"
                >
                  {searchParams.error === "access" ? t("errorAccess") : t("errorState")}
                </p>
              ) : null}

              <PixelButton
                href={`/api/auth/login?next=${encodeURIComponent(next)}`}
                size="lg"
                className="mt-8 w-full text-[15px] sm:max-w-[22rem]"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M20.317 4.369A19.79 19.79 0 0 0 15.885 3c-.2.36-.43.84-.59 1.22a18.27 18.27 0 0 0-5.59 0A12.6 12.6 0 0 0 9.1 3a19.74 19.74 0 0 0-4.43 1.37C1.86 8.36 1.2 12.25 1.53 16.09a19.9 19.9 0 0 0 5.43 2.75c.44-.6.83-1.24 1.16-1.91a12.9 12.9 0 0 1-1.83-.88c.15-.11.3-.23.45-.35a14.2 14.2 0 0 0 12.1 0c.15.12.3.24.45.35-.58.35-1.2.64-1.84.88.34.67.73 1.31 1.17 1.91a19.86 19.86 0 0 0 5.43-2.75c.4-4.45-.66-8.3-2.74-11.72ZM8.55 13.78c-1.07 0-1.95-.98-1.95-2.18 0-1.2.86-2.18 1.95-2.18 1.1 0 1.97.99 1.95 2.18 0 1.2-.86 2.18-1.95 2.18Zm6.9 0c-1.07 0-1.95-.98-1.95-2.18 0-1.2.86-2.18 1.95-2.18 1.1 0 1.97.99 1.95 2.18 0 1.2-.85 2.18-1.95 2.18Z" />
                </svg>
                {t("discord")}
              </PixelButton>

              <div className="mt-7 max-w-[32rem] border-t border-white/[0.06] pt-4">
                <p className="text-pretty text-[13px] leading-[1.65] text-chalk-400">
                  {t("consent")}
                </p>
                <Link
                  href="/terms"
                  className="focus-ring mt-1.5 inline-flex min-h-[32px] items-center rounded-control text-[13px] font-medium text-chalk-300 underline decoration-white/20 underline-offset-4 transition-colors hover:text-chalk hover:decoration-white/40 motion-reduce:transition-none"
                >
                  {t("terms")}
                </Link>
              </div>
            </section>

            <aside aria-labelledby="auth-why-title" className="panel relative overflow-hidden">
              <div className="relative flex items-center justify-center overflow-hidden px-6 pt-6">
                <div
                  className="pointer-events-none absolute inset-0 bg-spark-radial"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-spark-500/10 blur-3xl"
                  aria-hidden="true"
                />
                <Image
                  src="/Gathos-login.png"
                  alt=""
                  width={208}
                  height={208}
                  priority
                  className="relative h-44 w-44 object-contain sm:h-48 sm:w-48"
                />
              </div>

              <div className="relative p-6 sm:p-7">
                <h2
                  id="auth-why-title"
                  className="text-center text-[20px] font-medium leading-[1.25] tracking-label text-chalk"
                >
                  {t("whyTitle")}
                </h2>
                <p className="text-center mt-2 text-pretty text-[14px] leading-[1.55] text-chalk-400">
                  {t("whyLead")}
                </p>

                <ul className="mt-5 space-y-4">
                  {BULLETS.map(({ key, Icon }) => (
                    <li key={key} className="flex gap-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-white/[0.06] bg-white/[0.03] text-spark-300">
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <p className="pt-0.5 text-pretty text-[14px] leading-[1.55] text-chalk-2">
                        {t(key)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
