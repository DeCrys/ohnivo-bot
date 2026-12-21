# Changelog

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
