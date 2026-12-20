# Gathos

AI stavitel Discord komunit. Uživatel popíše komunitu běžnou řečí a Gathos vygeneruje kompletní Discord server — kategorie, kanály, role, oprávnění, uvítání a volitelné grafiky.
Brand: **Gathos**, doména `gathos.app`, podpora `ahoj@gathos.app`.

> **AI agenti:** před každou prací si přečtěte `AGENTS.md` a povinný projektový
> kontext v `CHANGELOG.md`. Po významné dokončené změně changelog aktualizujte.

> UI, chyby, e-maily a texty bota jsou v češtině (výchozí). Angličtina je dostupná přes `next-intl`; locale se přepíná cookie `ohnivo_locale`. Kód a commit zprávy jsou v angličtině.

## Stack

- Next.js 14 App Router + React 18 + TypeScript + Tailwind, Vercel
- Supabase Postgres s RLS na každé tabulce
- Discord OAuth2 `identify guilds`, bot discord.js v14, standalone Node.js service v Dockeru, jobs fronta v Supabase
- Gemini Flash-Lite (výchozí lokálně) nebo Anthropic/NVIDIA server-side, validace Zod, retry, rate limit
- Stripe subscriptions + webhook, kreditní systém
- Generování ikon a bannerů přes Cloudflare Workers AI FLUX.2 Klein (výchozí, pokud jsou nastavené přihlašovací údaje); NVIDIA NIM zůstává jako fallback. Výstup se vrací jako náhled ke stažení a na Discord se nenahrává automaticky

Monorepo:
```
/apps/web        – Next.js aplikace
/apps/bot        – discord.js worker
/packages/shared – schéma, limity, oprávnění, plánování aplikací
/supabase        – migrace SQL
```

## Požadavky

- Node 20+ (`.nvmrc`)
- npm 9+
- Přístup k Supabase, Discord Developer Portal, Stripe (volitelné pro demo)

## Nastavení

1. Fork / clone repo.
2. `npm install`
3. Zkopíruj `.env.example` → `.env` a vyplň:

- `NEXT_PUBLIC_APP_URL` – https://gathos.vercel.app v produkci (cílová vlastní doména https://gathos.app)
- Supabase URL, anon key, service role key, `SUPABASE_JWT_SECRET`
- Discord `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`
- `SESSION_SECRET` 32+ znaků pro šifrování tokenů
- `ANTHROPIC_API_KEY` – pokud není, běží deterministický mock provider
- Stripe klíče a ceny, webhook secret – nutné pro platby

`.env.example` obsahuje kompletní seznam proměnných pro web i bota.

4. Supabase migrace

```bash
# přes Supabase CLI nebo SQL editor
psql $DATABASE_URL -f supabase/migrations/0001_init.sql
psql $DATABASE_URL -f supabase/migrations/0002_rls.sql
psql $DATABASE_URL -f supabase/migrations/0003_functions.sql
psql $DATABASE_URL -f supabase/migrations/0004_realtime.sql
psql $DATABASE_URL -f supabase/migrations/0005_apply_replace_mode.sql
```

5. Discord aplikace
- Scope OAuth2: `identify`, `guilds`
- Redirect URI: `https://gathos.app/api/auth/callback`
- Bot scopes: `bot` + `applications.commands`; instalační odkaz žádá `Administrator` a konkrétní oprávnění pro stavbu. `Administrator` dává botovi úplnou kontrolu nad serverem; AI ho nepřiděluje vytvářeným rolím.

6. Stripe
- Produkty: Starter, Premium, Pro – měsíčně/ ročně
- Webhook na `/api/stripe/webhook` s událostmi `checkout.session.completed`, `invoice.paid`, `customer.subscription.deleted`
- Ceny se mapují na kredity: vygenerovat 40, upřesnit 20, aplikovat 30, ikona 60, banner 45, emoji 15, sticker 25

## Lokální běh

```bash
npm run dev          # web na :3000
npm run dev:bot      # bot worker lokálně (tsx)
```

Docker:

```bash
docker compose up --build
```

## Demo mód

Bez `ANTHROPIC_API_KEY` se používá mock provider s deterministickým výstupem. Všechny toky (generace, validace, náhled, aplikace) fungují.

## AI testování a administrace

- AI klíč nastav pouze server-side v `apps/web/.env.local`; pro Anthropic vyplň `ANTHROPIC_API_KEY` a nastav `AI_PROVIDER=anthropic`, potom restartuj web (`npm run dev`). Nikdy nevkládej klíče do `.env.example` ani do klientského kódu.
- Lokální administraci zapni v `apps/web/.env.development.local` pomocí `DEV_ADMIN_ENABLED=true`. Je dostupná jen v development režimu a při `NEXT_PUBLIC_APP_URL` na localhost.
- Po přihlášení otevři `/dashboard/admin`; stránka ukazuje stav AI a dovolí připsat testovací kredity vlastnímu účtu. Administrátor může AI funkce používat i bez předplatného, ale za akce se kredity dál odečítají.
- V produkci nastav důvěryhodné Discord ID do `ADMIN_DISCORD_IDS` (oddělená čárkami) nebo nastav `users.is_admin` v Supabase. Nepovoluj vývojářský admin režim v produkci.

## Způsob aplikace struktury

- **Nic nemazat, jen přidat** vytvoří navržené role, kategorie a kanály vedle stávajících.
- **Smazat stávající a vytvořit nový** nejprve vytvoří a ověří novou strukturu, až potom odstraní původní kanály a spravovatelné role. Před spuštěním vyžaduje druhé potvrzení napsáním `SMAZAT` / `DELETE`.
- Režim nahrazení nevratně odstraní i zprávy a přiřazení smazaných rolí. Zachová `@everyone`, spravované role a role nad nejvyšší rolí bota. Pokud nová stavba selže před úklidem, původní struktura zůstane; případné neodstranitelné objekty se ukážou jako upozornění.
- Pokud bot nemá oprávnění potřebná pro staff roli, tato oprávnění vynechá. V režimu nahrazení se kvůli tomu úklid zastaví, aby se nesmazala původní struktura.

## Kreditní plán

- Free: 0 kreditů
- Starter 149/1490 Kč – 300 kreditů
- Premium 349/3490 Kč – 900 kreditů, doporučeno
- Pro 799/7990 Kč – 2400 kreditů

Kredity jsou append-only v `credit_ledger`; atomic `spend_credits` / `grant_credits` s advisory lockem.

## Bezpečnost

- Secrets pouze server-side
- Per-route kontrola členství v gildě, RLS, audit log
- AI rate limit + sanitizace promptu
- Whitelist oprávnění pro AI generované role, nikdy `Administrator`, `Manage Guild`, `Manage Webhooks`; `Ban Members`, `Mention Everyone`, `Manage Messages` jen pro staff role názvy
- Zod validace na všech API hranicích

## Struktura fází

- **Fáze 1**: monorepo, env, Supabase, Discord OAuth, dashboard „Moje servery“, landing, bot invite oprávnění
- **Fáze 2**: Zod `ServerBlueprint`, AI generace s retry, náhled editor, ready screen s kredity a countdown, bot apply engine s přidáním nebo potvrzeným nahrazením struktury, rollback, realtime checklist, billing, právní stránky

## Příspěvek

Kód v angličtině, commit zprávy v angličtině, UI v češtině. Testy: `npm run test`, `npm run typecheck`, `npm run build:web`.

## Licence

Interní. Nekomercionálně.
