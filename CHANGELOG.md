# Changelog

## Výraznější navigace Zpět – 2026-12-24

### Změněno
- Přidána komponenta `BackLink` (`apps/web/components/ui/back-link.tsx`): sekundární tlačítko `.btn-wire` s levou šipkou, bílým textem, jemným podkladem a 44px klikací plochou; na hoveru se šipka posune a ztmavne okraj.
- Všechny drobné textové odkazy „Zpět na …“ převedeny na `BackLink` — AI podstránky (`ai/new`, `ai/creative`, `ai/restyle`, editor blueprintu, `ready`), detail modulu, průběh stavby, setup nové stavby (**Servery**) i **Zpět na úvod** na loginu. Tlačítka zpět v `ApplyProgress` už sekundární tlačítka byla, ta zůstala.
- Odstraněny nepoužité importy `ArrowLeft`/`Link` a doplněn `DESIGN.md`.

### Důležité soubory
- `apps/web/components/ui/back-link.tsx`
- `apps/web/app/dashboard/[guildId]/ai/**`, `apps/web/app/dashboard/[guildId]/modules/[moduleKey]/page.tsx`, `apps/web/app/dashboard/[guildId]/apply/[jobId]/page.tsx`
- `apps/web/app/dashboard/new/[guildId]/page.tsx`, `apps/web/app/login/page.tsx`

## Odebrání guild sidebaru, plná šířka a čistší karty – 2026-12-24

### Změněno
- Guild sidebar (`apps/web/components/dashboard/guild-sidebar.tsx`) byl odebrán. Jeho sekce **Domů / AI nástroje / Moduly** se na guild-scoped routách (`/dashboard/[guildId]/*`) přesunuly do horní navigace vedle **Servery** a **Kredity** (sekce **Server** do navigace nešla). `GuildShell` už nemá `sidebar` slot a `app/dashboard/[guildId]/layout.tsx` nepředává data pro sidebar; aktivní odkaz pro Domů používá přesnou shodu, aby se nepletl s podružnými cestami.
- Všechny guild-scoped routy nyní využívají celou šířku okna: `isWideDashboardRoute` / `.dashboard-wide .frame` ruší 1280px limit i bez sidebaru. Plnohodnotný režim pro nastavení modulů (`.dashboard-full-page`) zůstává.
- Odebrány dekorativní ikonové dlaždice v kartách AI nástrojů (překryv na videu), v přehledu serveru, v `ManualDraftToolCard`, `ModuleCard`, `SetupChoice` a v setupu nové stavby; funkční ikony tlačítek a navigace zůstaly.
- Podstránka `/dashboard/[guildId]/ai/[blueprintId]/ready` (**Server je připravený k vytvoření**) jede přes celou šířku bez `max-w-3xl`; spodní lišta se spuštěním stavby (`ReadyPanel`, `.dashboard-content-fixed-bar`) je zarovnaná na `.pad` a roztažená přes celou obrazovku, bez starého odsazení podle 220px sidebaru.
- Překlad `dashboard.nav.backToServers` odstraněn z `cs.json` / `en.json`, aktualizován `DESIGN.md` a testy `lib/dashboard-layout.test.ts`.

### Důležité soubory
- `apps/web/lib/dashboard-layout.ts`, `apps/web/app/globals.css`, `apps/web/components/dashboard/dashboard-shell.tsx`, `guild-shell.tsx`, `dashboard-navbar.tsx`
- `apps/web/app/dashboard/[guildId]/layout.tsx`, `apps/web/app/dashboard/[guildId]/ai/page.tsx`
- `apps/web/components/modules/module-card.tsx`, `apps/web/components/dashboard/guild-overview.tsx`, `manual-draft-tool-card.tsx`, `setup-choice.tsx`

## Přehled serveru v novém rozvržení – 2026-12-24

### Změněno
- `/dashboard/[guildId]` (`apps/web/app/dashboard/[guildId]/page.tsx`) nově začíná hero kartou se serverem (ikona, název jako `h1`, stav) a třemi dlaždicemi metrik: plán s datem obnovy, kredity s odkazem **Dobít** a stav bota. `GuildPageHeader` se na této route nevykresluje, aby se název neopakoval.
- Pod hero kartou je asymetrický 2/3 + 1/3 layout: vlevo sekce AI nástrojů s **doporučenou** kartou stavby s AI (`PixelButton`) a kartou **Postavit bez AI zdarma** (sekundární tlačítko, stejný `ManualDraftToolCard`) a seznam posledních návrhů; vpravo karta **Stavba a historie** (poslední stavba s progress barem, odkazy na detail a Zkusit znovu při selhání, starší stavby) a karta modulů s počtem aktivních modulů. Karta **Grafika serveru** v přehledu zůstat nemá, protože je jen v sekci AI nástrojů.
- Do `dashboard.guild` přibyly překlady (`toolsHeading`, `toolsLead`, `recommended`, `archived`, `topUp`, `buildHistory`, `latestBuild`, `progressLabel`, `manageModules`, `activeModules`, `botPermissionsList`), včetně plurálů pro aktivní moduly a odstranění natvrdo psaného seznamu oprávnění v upozornění na chybějícího bota.

### Důležité soubory
- `apps/web/app/dashboard/[guildId]/page.tsx`, `apps/web/components/dashboard/guild-overview.tsx`
- `apps/web/components/dashboard/manual-draft-tool-card.tsx`, `guild-page-header.tsx`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`, `DESIGN.md`

## Plovoucí navigace i na marketingu – 2026-12-23

### Změněno
- `SiteHeader` (`apps/web/components/marketing/site-header.tsx`) nově používá stejnou plovoucí pill navigaci jako dashboard (`apps/web/components/marketing/site-navbar.tsx` + `apps/web/components/ui/resizable-navbar.tsx`). Platí pro úvodní stránku, ceník i právní stránky.
- Odkazy **Jak to funguje / Ceník / Časté otázky** jsou vycentrované s hover pillem, vpravo zůstal přepínač jazyka a tlačítko **Otevřít panel**. Na mobilu kompaktní hlavička s dropdown menu (odkazy, jazyk, tlačítko). Pod navigací je `h-16` spacer, aby obsah stránek začínal stejně jako dřív.
- Navigace je nahoře přes celou šířku viewportu (bez `max-w` limitu, rohy do hrany) a po odscrollování > 100 px se plynule zmenší na vycentrovaný pill (68 % šířky, max 1120 px); na mobilu 100 % → 90 %. Týká se dashboardu i marketingu.
- Dropdowny v navigaci (`TopbarClient`: notifikace a uživatelské menu) se nově zavřou kliknutím kamkoliv jinam, klávesou Escape, navigací na jinou stránku a při otevření druhého dropdownu se první sám zavře.
- Překlady `marketing.nav.openMenu` / `closeMenu` doplněny do `cs.json` a `en.json`, `DESIGN.md` aktualizován.

### Důležité soubory
- `apps/web/components/marketing/site-navbar.tsx`, `apps/web/components/marketing/site-header.tsx`
- `apps/web/components/dashboard/topbar-client.tsx`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`, `DESIGN.md`

## Plovoucí dashboard navigace podle ValleyCube – 2026-12-23

### Změněno
- Dashboard topbar (`apps/web/components/dashboard/topbar.tsx`) nově používá plovoucí pill navigaci z projektu ValleyCube (`apps/web/components/ui/resizable-navbar.tsx` + `apps/web/components/dashboard/dashboard-navbar.tsx`). Nahoře je přes celou šířku, po odscrollování > 100 px se plynule zmenší na vycentrovaný pill se `shadow-nav`, jemným okrajem, blur pozadím a posunem dolů.
- Odkazy Servery / Kredity jsou vycentrované, s fialovým hover pillem (`layoutId`) a jemným obrysem aktivní stránky. Locale switcher, notifikace a uživatelské menu zůstaly zachované; na mobilu je kompaktní hlavička s dropdown menu (odkazy + jazyk) a překládanými `aria-label` (`dashboard.nav.openMenu` / `closeMenu`).
- Přidána závislost `framer-motion` (`apps/web/package.json`), token `shadow-nav` (`apps/web/tailwind.config.ts`), horní odsazení `main` v `DashboardShell` kvůli fixní navigaci a odstraněna nepoužívaná `section-nav.tsx`. `DESIGN.md` aktualizován.

### Důležité soubory
- `apps/web/components/ui/resizable-navbar.tsx`, `apps/web/components/dashboard/dashboard-navbar.tsx`
- `apps/web/components/dashboard/topbar.tsx`, `apps/web/components/dashboard/dashboard-shell.tsx`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`, `apps/web/tailwind.config.ts`, `DESIGN.md`

## Zkušební ParticleRays pozadí v dashboardu – 2026-12-23

### Změněno
- Do `DashboardShell` (`/dashboard/**` včetně všech podstránek a full-page režimu) je jako dekorativní fixní vrstva za obsahem přidána komponenta `ParticleRays` z React Bits (`apps/web/components/ui/particle-rays.tsx` + `particle-rays.css`, převedená do TypeScriptu). Vrstva má `pointer-events: none`, `aria-hidden`, 60% opacity a spodní fade do průhledna; obsah dashboardu je nad ní v `relative z-10`.
- `main.frame` v dashboardu dostal `bg-transparent`, protože jeho výchozí neprůhledné `bg-void` překrývalo paprsky v prostředním sloupci.
- Zkušební nastavení: fialové paprsky `#8b5cf6` (brand accent), oranžové částice `#ff9270`, 8000 částic, `sparkle: 1`, `rippleStrength: 0.7`. Komponenta se pozastaví, když není vidět nebo je tab skrytý, a při `prefers-reduced-motion` vykreslí jen statický snímek.
- `DESIGN.md` doplněn o popis této zkušební vrstvy. Ověřeno v prohlížeči (WebGL shader bez chyb, canvas se vykresluje) a izolovaným produkčním buildem.

### Důležité soubory
- `apps/web/components/ui/particle-rays.tsx`, `apps/web/components/ui/particle-rays.css`
- `apps/web/components/dashboard/dashboard-shell.tsx`, `DESIGN.md`

## Karta „Postavit bez AI zdarma“ zakládá prázdný návrh – 2026-12-23

### Opraveno
- Kliknutí na kartu **Postavit bez AI zdarma** v přehledu serveru (`/dashboard/[guildId]`) už nepřesměrovává na `/dashboard/new/[guildId]` (výběr metody), ale rovnou založí prázdný blueprint přes `POST /api/blueprints` a otevře editor `/dashboard/[guildId]/ai/[blueprintId]` – stejně jako tlačítko **Vytvořit návrh** v `SetupChoice`.
- Logika vytvoření prázdného návrhu je sdílená: `createManualDraft` / `blueprintEditorHref` v `apps/web/lib/manual-draft.ts`, hook `useManualDraft` a klientská karta `ManualDraftToolCard`. Během vytváření zobrazuje stav „Vytvářím…“, při chybě hlášku `dashboard.setup.createFailed`.
- `SetupChoice` používá stejný hook, takže se obě cesty nemůžou rozejít. Přibyl test `apps/web/lib/manual-draft.test.ts` (úspěch, odmítnutí API, síťová chyba, cesta do editoru).

### Důležité soubory
- `apps/web/lib/manual-draft.ts`, `apps/web/lib/manual-draft.test.ts`
- `apps/web/components/dashboard/use-manual-draft.ts`, `apps/web/components/dashboard/manual-draft-tool-card.tsx`
- `apps/web/components/dashboard/setup-choice.tsx`, `apps/web/app/dashboard/[guildId]/page.tsx`

## Pixelová primární tlačítka na všech stránkách – 2026-12-22

### Změněno
- Primární varianta `Button` / `buttonClasses("primary")` je nově `.btn-pixel` místo `.btn-hatch`, takže všechny primární akce v dashboardu, AI editorech, billing panelu, adminu, loginu, marketingu i na ceníku mají stejný pixelový vzhled, mřížku, horní highlight, záři a canvas efekt (hover kolem kurzoru + kliková vlna). Zakázaný stav má vlastní ztlumený styl.
- Canvas efekt je vytažený do `apps/web/components/ui/pixel-canvas.tsx`; `Button` ho mountuje pro `variant="primary"` a `PixelButton` pro odkazy. Řádek `.btn-hatch` v `globals.css` byl odstraněn, protože už ho nic nepoužívá.
- Všechny dosavadní ruční primární odkazy/tlačítka (`btn-hatch` a `buttonClasses("primary")`) byly převedeny na `PixelButton` nebo `Button`: login, `/dashboard/[guildId]` (instalace bota), `/dashboard/[guildId]/server` (pozvánka bota), AI new/restyle upozornění na plán, `SetupChoice`, `PromptForm`, `PlanPicker`, `ApplyProgress`, prázdný stav serverů, marketingový hero, `CtaBand`, `/pricing` a ceníkové karty.
- Akce „Nainstalovat / Přidat bota“ používají červený token `--pixel-install`; ostatní primární akce výchozí fialový `--pixel-build`. Sekundární tlačítka zůstávají `.btn-wire`.
- `DESIGN.md` aktualizován (primární varianta, `PixelButton`, `PixelCanvas`, tokeny).

### Důležité soubory
- `apps/web/components/ui/pixel-canvas.tsx`, `apps/web/components/ui/pixel-button.tsx`, `apps/web/components/ui/button.tsx`
- `apps/web/app/globals.css`, `apps/web/components/marketing/*`, `apps/web/components/billing/plan-picker.tsx`, `apps/web/components/ai/apply-progress.tsx`
- `apps/web/app/login/page.tsx`, `apps/web/app/pricing/page.tsx`, `apps/web/app/dashboard/[guildId]/page.tsx`, `apps/web/app/dashboard/[guildId]/server/page.tsx`, `apps/web/app/dashboard/servers/page.tsx`

## Instalační návod bota a červené pixelové tlačítko – 2026-12-22

### Změněno
- Na `/dashboard/new/[guildId]` bez bota je CTA **Nainstalovat bota** červené `PixelButton` (`--pixel-install`, `size="lg"`, otevírá pozvánku v Discordu); karta serveru na tuto stránku dál vede přes **Nainstalovat bota**.
- `RoleHierarchyGuide` má variantu `install` s nadpisem „Po instalaci přetáhni Gathos nahoru“ a kroky: 1. nainstaluj bota, 2. otevři Nastavení serveru → Role, 3. přetáhni Gathos nad role, které má spravovat, a zapni mu Spravovat role (včetně poznámky o zamčeném přepínači), 4. vrať se a spusť stavbu. Opravný návod při selhání stavby zůstal beze změny.
- Nová klientská komponenta `BotPresenceReturnRefresh` po návratu z Discordu (focus/visibilitychange/pageshow) zavolá `POST /api/guilds/{id}/presence` a `router.refresh()`, takže stránka sama obnoví stav bota.
- `PixelButton` zeslabuje rozsvícené pixely pod kurzorem (`HOVER_ALPHA` 0.62 → 0.34, síla 0.95 → 0.85), aby bílý text zůstal dobře čitelný; přibyly props `size`, `target` a `rel`.
- Obrázek na kartě serveru má `object-position: 50% 20%`, aby nebyla uříznutá anténa robota.

### Důležité soubory
- `apps/web/app/dashboard/new/[guildId]/page.tsx`
- `apps/web/components/ui/pixel-button.tsx`, `apps/web/components/dashboard/bot-return-refresh.tsx`
- `apps/web/components/ai/role-hierarchy-guide.tsx`, `apps/web/components/dashboard/guild-card.tsx`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`

## Pixelová tlačítka na kartách serverů – 2026-12-22

### Přidáno
- Vlastní komponenta `PixelButton` (`apps/web/components/ui/pixel-button.tsx`) – odkazové tlačítko se stejnou velikostí a rádiusem jako `buttonClasses("primary", "sm")`. Barvu bere z propu `color`; na kartách používá tokeny `--pixel-build` (`#632BFD`) pro **Nová stavba** a `--pixel-install` (`#FD2B2B`) pro **Nainstalovat bota**, text zůstává bílý.
- Vzhled `.btn-pixel`: jemná statická mřížka 3px čtverečků po 4px, světlejší horní hrana a měkká záře pod tlačítkem v barvě tlačítka (`color-mix`). Hover rozsvěcuje čtverečky kolem kurzoru (poloměr 34 px) a občas náhodně problikne pixel; klik spustí vlnu z místa stisku, aniž by zdržel navigaci.
- Animace běží přes `requestAnimationFrame` jen při hoveru, vlně nebo doznívání; v klidu se smyčka zastaví. `prefers-reduced-motion` vypne canvasové animace i přechody a tlačítko zůstane statické.

### Změněno
- `apps/web/components/dashboard/guild-card.tsx` používá `PixelButton` pro primární akci karty místo běžného `.btn-hatch`; sekundární **Otevřít přehled** a ikona Discordu zůstávají beze změny.
- Tokeny `--pixel-build` / `--pixel-install` přibyly do `globals.css` a `tailwind.config.ts` (`pixel.build`, `pixel.install`); `DESIGN.md` popisuje komponentu a tokeny.

### Důležité soubory
- `apps/web/components/ui/pixel-button.tsx`, `apps/web/components/dashboard/guild-card.tsx`
- `apps/web/app/globals.css`, `apps/web/tailwind.config.ts`, `DESIGN.md`

## Seznam serverů jako karty se statistikami – 2026-12-22

### Změněno
- `/dashboard/servers` zobrazuje každý server jako kartu (~180 px, radius 10 px, tenký border, světlý proužek na horní hraně): vlevo artwork přes celou výšku panelu (~240 px; Discord banner nebo ikona `?size=512` přes `object-cover`, bez ikony gradient s počátečním písmenem), jehož pravá čtvrtina plynule přechází do karty; vpravo název, stav bota s barevnou tečkou, oddělovač a statistiky „ikona Popisek hodnota“: členové, kanály, role a poslední stavba (datum nebo „Zatím žádná“). Server bez bota místo statistik zobrazí text „Po instalaci bota uvidíš kanály, role a stavby.“
- Hover zvedne border a mírně přiblíží artwork (jen na zařízeních s hoverem, respektuje `prefers-reduced-motion`).
- Každá karta má textové tlačítko **Nová stavba** / **Nainstalovat bota**, vedle něj **Otevřít přehled** a malou ikonu **Otevřít v Discordu** s tooltipem; celá karta vede na přehled serveru a ovládací prvky klik nepropagují. Menu „⋯“ ani tlačítko „Zkontrolovat bota“ na kartě nejsou.
- Nad seznamem je živé hledání podle názvu (bez ohledu na diakritiku a velikost písmen). Přibyl skeleton `loading.tsx` a chybový stav `error.tsx`.
- „Zkontrolováno před…“ se přesunulo k tlačítku **Obnovit servery**; obnovení seznamu (`POST /api/guilds/refresh`) zároveň ověří přítomnost bota u všech spravovaných serverů a uloží `bot_present` + `bot_present_checked_at`.
- Data: členové (přibližný počet z Discord API `with_counts=true`), kanály (bez kategorií), role (bez `@everyone`) a banner se načítají přes bota s In-memory cache 10 minut (selhání 60 s). Když bot na serveru není nebo Discord data nevrátí, zobrazí se „—“ místo vymyšlených čísel. Poslední stavba je nejnovější dokončený `apply_jobs` (`status = completed`) daného serveru.
- Odstraněny progress bar, procenta i související kód (`server-progress.ts`, test, `getEnabledModuleCounts`) a nepoužité překlady (`menuOverview`, `moreActions`, `checkBot`, `checkingBot`, `checkFailed`, `guild.build`); místo gradientních tokenů `--progress-*` přibyly `--status-online/offline`, `--radius-tile` a `--highlight-strong` (`tailwind.config.ts`, `globals.css`).

### Důležité soubory
- `apps/web/app/dashboard/servers/page.tsx`, `loading.tsx`, `error.tsx`
- `apps/web/components/dashboard/guild-card.tsx`, `servers-browser.tsx`, `refresh-guilds.tsx`
- `apps/web/app/api/guilds/refresh/route.ts`, `route.test.ts`
- `apps/web/lib/discord-guild-summary.ts`, `discord-guild-summary.test.ts`, `server-list.ts`, `server-list.test.ts`, `discord.ts`, `guilds.ts`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`, `apps/web/tailwind.config.ts`, `apps/web/app/globals.css`, `DESIGN.md`

## Oprava Domů a AI nástrojů – 2026-12-21

### Opraveno
- `/dashboard/[guildId]` (Domů) znovu zobrazuje původní přehled serveru: kredity, plán, stav bota, rychlé AI nástroje, poslední blueprinty, průběh aplikací a odkaz na moduly. Omylem byl na této route duplikát stránky AI nástrojů.
- AI nástroje zůstávají na samostatné route `/dashboard/[guildId]/ai`; obě záložky už tedy neukazují stejnou stránku.

### Důležité soubory
- `apps/web/app/dashboard/[guildId]/page.tsx`

## Full-page režim pro obsahové podstránky – 2026-12-21

### Změněno
- Detail modulu (např. Uvítání na `/dashboard/[guildId]/modules/[moduleKey]`) už neběží v úzkém sloupci vedle postranní navigace. V tomto režimu se skryje guild sidebar i guild header, zruší se 1280px strop `.frame` u topbaru i obsahu a stránka využije celou šířku okna s běžnými `.pad` okraji.
- `DashboardShell` a `GuildShell` přepínají běžný a celoobrazovkový režim podle `isFullPageDashboardRoute` (`apps/web/lib/dashboard-layout.ts`). Pro další obsahově bohatou podstránku stačí do `FULL_PAGE_PATTERNS` přidat její route.
- Topbar se v celoobrazovkovém režimu roztáhne do celé šířky, aby lícoval s obsahem stránky.
- `DESIGN.md` popisuje celoobrazovkový režim v sekci Layout.

### Důležité soubory
- `apps/web/lib/dashboard-layout.ts`, `apps/web/lib/dashboard-layout.test.ts`
- `apps/web/components/dashboard/dashboard-shell.tsx`, `apps/web/components/dashboard/guild-shell.tsx`
- `apps/web/app/dashboard/layout.tsx`, `apps/web/app/dashboard/[guildId]/layout.tsx`
- `apps/web/app/globals.css`, `DESIGN.md`

## Welcome 2.0 – 2026-12-21

### Přidáno
- Detail modulu Uvítání má taby **Příchod / Odchod / Boost**, živý náhled zprávy ve stylu Discordu s přepínačem Počítač / Telefon a tlačítko **Poslat mi DM** (testovací zpráva přes bota).
- Formáty uvítání **Text**, **Klasický embed** a **Panel** (titulek, popis, barva, obrázek, thumbnail, patička) a proměnné `{user}`, `{username}`, `{server}`, `{memberCount}` s tlačítky pro vložení.
- **Role při příchodu** (výběr až 10 rolí ze serveru přes nový `fetchGuildRoles`), **uvítání do DM** s vlastním textem.
- **Načasování**: zpoždění odeslání (0 / 10 s / 1 min / 5 min), slučování vln příchodů (od 5 / 10 / 20 za minutu), ignorování nových účtů (mladší 1 den / 7 dní).
- **Po uvítání**: tlačítko „Řekni ahoj“ (button interaction), reakce pod uvítáním (až 5 emoji), mazání starých uvítání (při dalším uvítání / po 1 h / 24 h / 7 dnech).
- **Zpráva o odchodu** a **poděkování za boost** s volitelným kanálem (výchozí je kanál uvítání) a vlastními texty.
- Bot runtime nově zpracovává `GuildMemberRemove`, `GuildMemberUpdate` (boost) a `InteractionCreate`; sdílený `buildWelcomePayload` skládá přesně stejnou zprávu pro bota, náhled i testovací DM.
- Nový endpoint `POST /api/guilds/[guildId]/modules/welcome/test` a helper `apps/web/lib/discord-dm.ts`, chyba API `dm_failed` (+ překlady cs/en).
- Nové překlady `modules.welcome.*` v `cs.json` a `en.json` (včetně `modules.welcome.preview`, `leave`, `boost`).

### Změněno
- Konfigurace modulu Uvítání je rozšířená ve shared schématu (`packages/shared/src/modules.ts`); stará uložená konfigurace `{ channelId, message }` se dál načte jako formát `text` s výchozími hodnotami. Nová pole jsou v existujícím `jsonb` sloupci `guild_modules.config`, migrace není potřeba.
- `renderModuleMessage` nově nahrazuje i `{username}` a čistí ho proti `@everyone`/`@here`.
- Uvítání se neposílá botům; bot zprávy se přidávají až po přihlášení a odchodu člena.

### Důležité soubory
- `packages/shared/src/modules.ts`, `packages/shared/src/bot-i18n.ts`, `packages/shared/tests/modules.test.ts`
- `apps/bot/src/modules.ts`, `apps/bot/src/index.ts`
- `apps/web/components/modules/module-settings-form.tsx`, `apps/web/components/modules/welcome-preview.tsx`, `apps/web/components/modules/module-errors.ts`
- `apps/web/app/dashboard/[guildId]/modules/[moduleKey]/page.tsx`
- `apps/web/app/api/guilds/[guildId]/modules/welcome/test/route.ts`, `apps/web/lib/discord-dm.ts`, `apps/web/lib/discord-roles.ts`, `apps/web/lib/errors.ts`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`

### Poznámky k nasazení
- Pro běh nových událostí bota je potřeba aktualizovat a restartovat bota na VPS (a mít zapnutý **Server Members Intent**).
- Sledování starých uvítacích zpráv pro mazání je v paměti procesu bota; po restartu bota se starší zprávy nemusí smazat.

## Moduly – katalog a modul Uvítání – 2026-12-21

### Přidáno
- Katalog modulů na `/dashboard/[guildId]/modules` se všemi pěti moduly (Uvítání, Moderace, Tickety, Reaction roles, Levely). Uvítání je plně dostupné, ostatní mají odznak „Brzy“ a tlačítko pro nastavení zatím nemají.
- Detail modulu `/dashboard/[guildId]/modules/welcome`: přepínač zapnutí, výběr textového kanálu, text uvítání s proměnnými `{user}`, `{server}` a `{memberCount}`, uložení a stavové hlášky.
- API `PUT /api/guilds/[guildId]/modules/[moduleKey]` – validace přes shared schema, kontrola přístupu k serveru, audit `guild.module.update`.
- Shared registr modulů `packages/shared/src/modules.ts` včetně schématu konfigurace, validace a bezpečného nahrazování proměnných (blokuje `@everyone`/`@here`).
- Lokalizovaná výchozí uvítací zpráva v `packages/shared/src/bot-i18n.ts`.
- Bot runtime `apps/bot/src/modules.ts`: na `GuildMemberAdd` pošle uvítání podle konfigurace serveru, cache 15 s.
- Migrace `supabase/migrations/0009_guild_modules.sql` (tabulka `guild_modules` + RLS pro čtení členy serveru).
- Nový `Select` v `apps/web/components/ui/field.tsx`.
- Když migrace `0009` ještě není aplikovaná, stránka modulů místo chyby zobrazí upozornění a API vrátí `503 module_not_ready` (`supabase` chyby `PGRST205`/`42P01` se rozpoznávají v `apps/web/lib/modules.ts`).

### Změněno
- Sidebar už u Modulů nezobrazuje odznak „Brzy“.
- Ilustrace `Gathos-moduly.png` se v hlavičce zobrazuje i na detailu modulu.
- Bot nově vyžaduje privileged intent **Server Members** (zapnout v Discord Developer Portalu); lze ho dočasně vypnout proměnnou `MEMBER_INTENT=off`.

### Důležité soubory
- `packages/shared/src/modules.ts`, `packages/shared/src/bot-i18n.ts`, `packages/shared/src/limits.ts`
- `supabase/migrations/0009_guild_modules.sql`
- `apps/web/app/dashboard/[guildId]/modules/page.tsx`
- `apps/web/app/dashboard/[guildId]/modules/[moduleKey]/page.tsx`
- `apps/web/app/api/guilds/[guildId]/modules/[moduleKey]/route.ts`
- `apps/web/components/modules/*`, `apps/web/lib/modules.ts`, `apps/web/lib/discord-channels.ts`
- `apps/bot/src/modules.ts`, `apps/bot/src/index.ts`, `apps/bot/src/env.ts`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`

### Před nasazením
- Aplikovat migraci `0009_guild_modules.sql` (Supabase SQL editor nebo `psql`).
- V Discord Developer Portalu zapnout **Server Members Intent**, jinak bot se `MEMBER_INTENT=on` nenastartuje a je potřeba `MEMBER_INTENT=off`.

## Přepracovaná přihlašovací stránka – 2026-12-20

### Změněno
- Login page má novou kompozici: výraznější levý sloupec s krátkým nadpisem, širším CTA tlačítkem a odděleným souhlasem s podmínkami.
- Pravý panel s třemi body je nově jedna měkká karta s vlastním nadpisem, ikonami a čistší typografií místo tří šedých `inner-row` boxů.
- Přidány překlady `auth.eyebrow`, `auth.whyTitle` a `auth.whyLead` pro cs/en.
- Logo v hlavičce používá `apps/web/public/ai-tools/Gathos-logo.png` místo původní plamenné SVG ikony.
- Pravý panel na login page doplňuje ilustrace `apps/web/public/Gathos-login.png`.

### Důležité soubory
- `apps/web/app/login/page.tsx`
- `apps/web/components/brand/logo.tsx`
- `apps/web/public/ai-tools/Gathos-logo.png`
- `apps/web/public/Gathos-login.png`
- `apps/web/messages/cs.json`, `apps/web/messages/en.json`

## Přejmenování značky na Gathos a odstranění maskota – 2026-12-20

### Změněno
- Discord application renamed **Gathos**; bot user renamed **Gathos#7862**; application description set to `AI stavitel Discord komunit`.

## AI nástroje sekce – 2026-12-20

### Změněno
- Dashboard AI nástroje sekce nově obsahuje ilustraci robota Gathos `apps/web/public/Gathos-ai-nastroje.png` vpravo nahoře vedle mříčky nástrojů.
- Ilustrace je součástí hlavní stránky sekce AI nástroje, nikoliv v postranním panelu navigace.
- Měkká kompozice s radiálním gradientem a rozmazaným fialovým polokruhem.

### Důležité soubory
- `apps/web/app/dashboard/[guildId]/page.tsx`
- `apps/web/public/Gathos-ai-nastroje.png`

## Sekce Domů, Moduly a Server – 2026-12-20

### Změněno
- Dashboard hlavní stránka nyní obsahuje ilustrační obrázky značky Gatho ve všech čtyřech sekcích:
  - **Domů** (`Gathos-domu.png`) – ilustrace nahoře před záhlavím záhlaví
  - **AI nástroje** (`Gathos-ai-nastroje.png`) – illustration vpravo nahoře vedle mříčky nástrojů (už dříve)
  - **Moduly** (`Gathos-moduly.png`) – illustration v sekci modulů pod textovými odkazy
  - **Server** (`Gathos-server.png`) – illustration v sekci botí stavby v mřížce s kredity, plánem a stavem bota

### Důležité soubory
- `apps/web/app/dashboard/[guildId]/page.tsx`
- `apps/web/public/Gathos-domu.png`
- `apps/web/public/Gathos-moduly.png`
- `apps/web/public/Gathos-server.png`
