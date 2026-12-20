# Changelog

## Přejmenování značky na Gathos a odstranění maskota – 2026-12-20

### Změněno
- Produktový název v UI, meta datech, notifikacích, textech bota i dokumentaci je
  **Gathos**; `BRAND` používá doménu `gathos.app` a podporu `ahoj@gathos.app`.
  Interní názvy balíčků (`@ohnivo/*`), repozitáře, env proměnných, cookies
  a Stripe lookup keys zůstávají beze změny.
- Brandové texty už nepoužívají maskota Jiskříka/Sparkyho; uvítací zprávy,
  průběh generování i dokončení stavby mluví přímo o Gathosu.
- Produktové názvy nově zakládaných Stripe cen jsou `Gathos …`; názvy stažených
  obrázků jsou `gathos-server-*`.
- Odstraněna komponenta maskota (`apps/web/components/brand/mascot.tsx`) a jeho
  použití v prázdných stavech, na přihlášení, v průběhu stavby, v modulech a v CTA;
  místo něj jsou použité běžné stavy a ikony.
- Vercel projekt přejmenován z `ohnivo-bot` na `gathos`; produkční URL
  i `NEXT_PUBLIC_APP_URL` v Production míří na `https://gathos.vercel.app`.

### Důležité soubory
- `packages/shared/src/branding.ts`
- `packages/shared/src/bot-i18n.ts`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`
- `apps/web/components/brand/logo.tsx`
- `apps/web/components/brand/mascot.tsx` (smazáno)
- `apps/web/app/layout.tsx`, `apps/web/app/login/page.tsx`
- `README.md`, `DESIGN.md`, `AGENTS.md`

### Ověření
- `npm test` – 32 testů ve sdíleném workspace prošlo.
- `Set-Location apps\web; npx vitest run` – 63 webových testů prošlo.
- `npm run typecheck` – všechny workspaces prošly.
- `npm run build:web` – produkční build prošel.

## Dashboard, AI nástroje a mediální náhledy – 2026-12-19

### Změněno
- Zpřehledněna navigace dashboardu: oblast serverů je oddělená od nástrojů
  konkrétního Discord serveru; navigace serveru používá přímé položky Domů,
  AI nástroje, Moduly a Server. Úvodní přehled serverů je označený jako
  dashboard, aby se nepletl s výběrem a správou serverů.
- Sjednocené pojmenování AI nástrojů: generování grafiky serveru je v rozhraní
  označené „Grafika serveru“ a odpovídá názvům použitým v dalších částech webu.
- Přepracovaný rozcestník AI nástrojů: větší obrazové karty s popisem a jasným
  odkazem „Otevřít nástroj“ nahrazují původní strohé textové boxy. Karty pokrývají
  vytvoření serveru, úpravu návrhu, grafiku serveru, přestavbu serveru a dílnu
  modulů.
- Vizuální pozadí marketingové stránky rozšířené přes šířku a výšku úvodní
  obrazovky. Efekt zůstává součástí obsahu stránky a při scrollování se
  neposouvá jako pevně přichycená vrstva.
- Hlavička stránky AI nástrojů je kompaktní: název serveru a stav připojení jsou
  v navigační kartě serveru v postranním panelu; hlavička obsahu tak zobrazuje
  pouze „02 Nástroje pro server“, „AI nástroje“ a jejich popis. Tím se karty
  nástrojů vejdou výše na obrazovku.

### Média a pohyb
- Přidána uživatelem dodaná videa pro vytvoření serveru, úpravu návrhu,
  grafiku serveru a přestavbu serveru. Pro omezení pohybu a jako úvodní náhledy
  jsou připravené statické snímky v `apps/web/public/ai-tools/video/posters/`.
- Pro karty nástrojů vznikly tematické grafické podklady; staré náhledové
  obrázky na čtyřech kartách nahradila odpovídající videa a jejich snímky.
- Videa se přehrávají ztlumeně a ve smyčce, když je jejich karta viditelná;
  při odscrollování nebo skrytí stránky se přehrávání pozastaví. Nastavení
  `prefers-reduced-motion` přehrávání vypne a ponechá statický snímek.
- Video pro dílnu modulů zatím není k dispozici; její karta používá stávající
  ilustraci. Byly připraveny návrhy promptů pro chybějící video.
- Kreativní studio umožňuje generovat grafiku serveru (ikonu a banner):
  Cloudflare Workers AI FLUX.2 Klein je výchozí provider, NVIDIA NIM slouží
  jako fallback. Výsledek se zobrazí jako náhled ke stažení a na Discord se
  nenahrává automaticky.
- V AI tvorbě blueprintů je Gemini Flash-Lite výchozí lokální provider;
  serverová konfigurace může použít Anthropic nebo NVIDIA.

### Důležité soubory
- `apps/web/app/dashboard/[guildId]/layout.tsx`
- `apps/web/app/dashboard/[guildId]/ai/page.tsx`
- `apps/web/components/dashboard/guild-sidebar.tsx`
- `apps/web/components/dashboard/guild-page-header.tsx`
- `apps/web/components/ai/tool-video-preview.tsx`
- `apps/web/public/ai-tools/video/`

### Ověření
- `npm test` – 32 testů ve sdíleném workspace prošlo.
- `Set-Location apps\web; npx vitest run` – 63 webových testů prošlo.
- `npm run typecheck` – všechny workspaces prošly.
- V prohlížeči ověřeno automatické přehrávání viditelných videí, jejich
  pozastavení při omezení pohybu a zobrazení kompaktní hlavičky s kartami.

## Redesign marketingového webu („blueprint“) – 2026-11-26

### Změněno
- Kompletní redesign veřejných stránek `/`, `/pricing`, `/login`, `/privacy` a `/terms`. Světlý „paper“ systém (serifové nadpisy, krémové pozadí) nahradil tmavý „blueprint“: téměř černé plátno, jeden orámovaný sloupec s vlasovými linkami a šrafovanými okraji, lehké nadpisy ve Figtree, popisky a navigace ve Fragment Mono, jeden levandulový akcent.
- Směr vychází ze dvou studiových referencí (pouze jako inspirace, žádný převzatý kód ani assety): clears.ai z galerie godly.design a artemiilebedev.com z Awwwards. Podrobnosti jsou v `DESIGN.md`.
- Hero: zadání v panelu, pod ním diagram zadání → návrh serveru → role a průběh stavby s čárkovanými spojnicemi.
- Nové bloky: horní meta lišta s místním časem, indexové řádky FAQ, které se při najetí invertují, izometrické ilustrace u funkcí, pole jisker pod závěrečnou výzvou, obrysový nápis `ohnivo.` v patičce.
- Ceník: přepínač měsíčně/ročně, tři karty plánů s ukazatelem kreditů, srovnávací tabulka (na mobilu karty po plánech).
- `tailwind.config.ts`: nové tokeny `void`, `chalk`, `wire`, `rounded-tick`, `rounded-panel`, `tracking-mono`, `shadow-hatch`, `shadow-panel`, `bg-hatch*`, animace `dash-flow` a `twinkle`. Odstraněny `paper`, `graphite`, `lilac`, `acid` a serifové písmo.
- Písma v `app/layout.tsx`: Figtree a Fragment Mono místo Instrument Serif, Inter Tight a IBM Plex Mono. Týká se i dashboardu, jinak dashboard zůstal beze změny.
- `Logo` a `LocaleSwitcher`: tón `light` přejmenován na `blueprint`.
- Ukázkové role v hero už nepoužívají emoji, místo nich mají barevný čtvereček.

## Oprava oprávnění bota – 2026-11-25

### Opraveno
- Bot s oprávněním **Administrator** teď správně pozná, že smí přidělit všechna staff oprávnění. Dřív se kontroloval jen syrový bitfield (`permissions.bitfield`), který se u Administratora nerozšiřuje, takže build nesmyslně selhal na „bot nemůže přidělit některá požadovaná oprávnění staff rolím“.
- Instalační odkaz bota (`BOT_INSTALL_PERMISSIONS`) nově žádá všechna staff oprávnění, která bot přiděluje rolím. Discord nedovolí botovi rozdávat oprávnění, která sám nemá, takže bez toho nešly postavit role moderátorů/staffu.
- Nahrazení (`replace`) už nezastaví celou stavbu kvůli staff oprávněním, která bot nemá. Oprávnění se vynechají, stavba doběhne a uživatel dostane srozumitelné upozornění s výčtem vynechaných oprávnění.
- Preflight před stavbou: pokud botovi chybí `Spravovat kanály` nebo `Spravovat role`, job hned selže s výčtem chybějících oprávnění a odkazem na nové pozvání bota; kredity se vrátí.
- Role jako `Majitel`, `Vlastník`, `Zakladatel`, `Šéf`, `Ředitel`, `Owner` nebo `Founder` se teď považují za staff. Dřív je heuristika podle názvu neznala, takže AI sice dala `Majitel`ovi `KICK_MEMBERS`/`BAN_MEMBERS`/`MANAGE_MESSAGES`, ale normalizace je vyhodnotila jako „odebratá oprávnění“ a zahodila. Názvy rolí se navíc porovnávají bez diakritiky (`Moderátor` = `Moderator`, `Vlastník` = `Vlastnik`).
- Apply stránka má nového grafického průvodce pro chybu hierarchie rolí: mock Discord seznamu rolí (červené role nad botem, zelená role bota, šipka „přetáhni Ohnivo sem“), tři kroky a odkazy na Discord a dokumentaci. Zobrazí se automaticky, když job selže na hierarchii rolí. Role `Ohnivo` se v mocku sama animovaně přetahuje nahoru nad blokované role (smyčka, respektuje `prefers-reduced-motion`).
- Chybové hlášky z bota se v dashboardu zobrazují v jazyce UI, ne v jazyce serveru. Bot píše chyby podle locale guildy (často `cs`), takže anglické UI dřív ukazovalo český text. Nový `apps/web/lib/apply-errors.ts` rozpozná preflight chyby nahrazení (hierarchie rolí, kanály bez `Manage Channels`, chybějící `Manage Roles`) v češtině i angličtině a `apply-progress.tsx` je znovu vykreslí přes překlady `ai.apply.failure` včetně správného českého plurálu (1 role / 3 role / 7 rolí).

## Phase 2 – 2026-11-24

### Přidáno
- Administrace pro AI testování: lokální vývojářský přístup, kontrola konfigurace AI a auditované připsání testovacích kreditů
- Administrátoři mohou v AI builderu a apply flow testovat i bez předplatného; nadále platí odečet kreditů
- Apply nabízí pouze režim přidání nebo potvrzeného nahrazení; nahrazení nejdřív vytvoří novou strukturu a až poté odstraní původní kanály a spravovatelné role
- Snapshot původní struktury pro bezpečné opakování úklidu; `@everyone`, spravované role a role nad botem se zachovají
- Staff oprávnění, která bot sám nemá, se bezpečně vynechají; replace se při jejich výskytu zastaví ještě před smazáním původní struktury
- AI builder: `ServerBlueprint` Zod schémata, normalizace, limity, systémový prompt v češtině, JSON-only výstup
- Validace blueprintu s jedním retry, odezva chyb, refund při selhání
- Editor náhledu s přejmenováním, mazáním, přesunem, regenerací, upřesněním promptem
- Ochrana proti nebezpečným oprávněním, automatické odstranění a report v náhledu
- Ready screen s cenou, porovnání zůstatku, deaktivované tlačítko při nedostatku kreditů, krátký storno countdown
- Apply pipeline: create job, kreditní odečet, guard proti duplicitě, realtime checklist přes Supabase Realtime + polling fallback
- Bot apply engine: pořadí role → kategorie → kanály → overwrites → uvítací zpráva, rate-limit queue s exponenciálním backoffem, idempotentní resume, merge/append módy, rollback pouze vlastních objektů
- Billing: `/dashboard/billing`, plan picker, Stripe checkout & portal, webhook s idempotencí, připsání kreditů na `invoice.paid`, downgrade při zrušení
- Notifikace bell, čtení notifikací
- Právní stránky `/terms`, `/privacy` v češtině a angličtině
- i18n doplnění: `messages/cs.json` a `en.json` s billing, checkoutSuccess, checkoutCancelled, activeUntil
- Webpack `extensionAlias` `.js`→`.ts` pro `@ohnivo/shared`

### Opraveno
- Typy discord.js: `colors: { primaryColor }`, cast pro smazání kanálu v rollbacku
- Přesun permission listu v promptu na `BASE_ROLE_PERMISSIONS` a `STAFF_EXTRA_PERMISSIONS`

## Phase 1 – 2026-11-24

### Přidáno
- Monorepo s npm workspaces, `package.json` skripty, `tsconfig.base.json`, `.gitignore`, `.nvmrc`, `docker-compose.yml`
- `packages/shared`: limity, permissions, blueprint, apply-plan, progress, plány, bot-i18n, branding
- Supabase migrace: `0001_init.sql`, `0002_rls.sql`, `0003_functions.sql`, `0004_realtime.sql`
- Web i18n `next-intl`, locale cookie, stránky landing, auth, dashboard shell
- Discord OAuth + `sessions` tabulka, šifrování tokenů AES-256-GCM, Supabase user-scoped klient s HS256 JWT
- Dashboard „Moje servery“, refresh guilds, bot status, instalace bota, kreditní zůstatek
- AI mock provider pro demo, rate limit, sanitizace
- API routy základní auth, guilds, kredity
- Bot skeleton, Dockerfile, `queue.ts`, `apply.ts` základ
- Brand UI, maskot Jiskřík komponenty
- Tests 17/17 passující

### Poznámky
- Bez externích klíčů se spouští demo mód s mock AI
- Všechny tabulky mají RLS, audit log a append-only triggery
