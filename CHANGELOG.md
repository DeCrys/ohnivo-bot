# Changelog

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
