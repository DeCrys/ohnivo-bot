# Gathos — Design System

Reference for every UI change in this repo. Read it before designing or editing
any screen, and keep new work inside these tokens instead of inventing new ones.

- **Brand:** Gathos. Domain: `gathos.app`.
- **Stack:** Next.js App Router + React + Tailwind CSS v3 (`apps/web/tailwind.config.ts`),
  TypeScript, `next-intl` for i18n (Czech default, English secondary).
- **Product:** Discord bot + web dashboard for generating and applying Discord
  server blueprints ("AI tools hub", blueprint editor, apply progress).

## One soft, premium surface everywhere

Landing pages, `/dashboard/**`, billing, builder and every component share one
material: a near-black canvas with softly rounded, barely outlined cards. There
is no second "app shell" vocabulary, no blueprint hatch, no hairline frame, no
selection-handle corners and no dashed guides.

The earlier blueprint system (hatched margins, 2px corners, uppercase mono
labels, square markers, inverted rows) and the violet Ink panels were retired.
Their token names survive as aliases so call sites stay stable while the values
come from one place.

### Where the direction comes from

Reference: Raycast's AI core-features cards — near-black canvas, one tonal step
per surface, whisper-thin borders, large radii, inset top highlight, quiet
type and a single restrained violet accent. Direction only; no assets copied.

## Tokens (source of truth: `apps/web/tailwind.config.ts` + `app/globals.css`)

Every colour resolves to a CSS variable declared in `:root` in `globals.css`.
The `*-rgb` channel variables exist so Tailwind opacity modifiers keep working
(`bg-void-900/60`, `text-chalk-400/80`). Add a new token to both files, never
inline in a component.

| CSS variable | Value | Use |
| --- | --- | --- |
| `--bg` | `#08090a` | page canvas, flat, no pattern |
| `--card` | `#0e0f11` | cards, panels, billing plans |
| `--card-2` / `--card-3` | `#121316` / `#17181b` | nested rows, controls, disabled fills |
| `--card-border` | `rgba(255,255,255,0.06)` | every 1px outline |
| `--card-border-hover` | `rgba(255,255,255,0.10)` | hover ceiling |
| `--inner-bg` / `--inner-border` | `rgba(255,255,255,0.03/0.05)` | list rows, inputs |
| `--text` | `#ffffff` | headlines, primary values |
| `--text-secondary` | `#d4d5d9` | supporting copy |
| `--text-muted` | `#9a9ca2` | descriptions, labels |
| `--text-subtle` | `#8b8d93` | fine print, header cells |
| `--accent` | `#8b5cf6` | primary button, active state, small icons only |
| `--accent-soft` | `#a78bfa` | accent text on dark, tiny dots |
| `--status-online` / `--status-offline` | `#34d399` / `#fbbf24` | bot status dots on server cards |
| `--pixel-build` / `--pixel-install` | `#632BFD` / `#FD2B2B` | primary pixel buttons across the app (default violet; red for bot install/invite actions) |
| `--radius-card` | `24px` | cards, panels, plan columns |
| `--radius-tile` | `10px` | compact media cards such as the server list |
| `--radius-inner` | `14px` | nested boxes, rows, inputs, alerts, menus |
| `--radius-control` | `10px` | buttons |
| `--radius-pill` | `999px` | badges, tags, toggles, pills |
| `--highlight` | `inset 0 1px 0 rgba(255,255,255,0.04)` | top edge on every card |
| `--highlight-strong` | `inset 0 1px 0 rgba(255,255,255,0.08)` | top edge strip on compact media cards |
| `--shadow-soft` | `0 24px 60px -32px rgba(0,0,0,0.4)` | large soft depth only |

Tailwind aliases: `void` → canvas/cards, `chalk` → text, `wire` → borders,
`ink` → nested fills, `line` → editor separators, `spark` → accent,
`pixel` → pixel button fills (`pixel-build`, `pixel-install`). Radius
utilities: `rounded-card`, `rounded-tile`, `rounded-inner` (`rounded-panel`),
`rounded-control` (`rounded-tick`), `rounded-pill`.

### Effects

- No hatch, grid, dot or diagonal background. `bg-hatch*` and `.grid-bg` are
  retained as class names for compatibility but render as soft tonal washes.
- No square selection handles: `.rule-nodes` and `.rule-nodes-bottom` are plain
  1px separators with no `::before` / `::after` nodes.
- No hard shadows. Cards use `--highlight` plus `--shadow-soft`.
- `.list-fade` / `.carousel-fade` fade long lists and carousels at the edges
  (`mask-image: linear-gradient(...)`). Never clip abruptly.
- `focus-ring` has **no outline at rest**. Keyboard focus only: 2px
  `rgba(139,92,246,0.5)` outline with 2px offset on `:focus-visible`; it inherits
  the element's radius. Mouse clicks never paint an outline.

## Typography

`Inter` (`--font-sans`) is loaded in `apps/web/app/layout.tsx` for `latin` +
`latin-ext`, so Czech diacritics stay in the family. `Fragment Mono`
(`--font-mono`) is reserved for **real code and IDs** — never for labels,
navigation, buttons or headings.

| Role | Treatment |
| --- | --- |
| Card / section heading | Inter, 18–20px (section up to 28px), weight 500–600, `#fff`, no uppercase, `tracking-display` (-0.02em) |
| Description | Inter, 15–16px, weight 400, `#9a9ca2`, line-height ~1.55 |
| Small label | Inter, 12–13px, `#8b8d93`, normal case, no letter-spacing |
| Code / ID only | Fragment Mono, original case, `tracking-mono: 0` |

`.mono-label` and `.display` keep their names but now render in Inter with
normal case. Sentence case everywhere in UI copy.

## Layout

- `.blueprint` / `.app-surface` = the flat `--bg` canvas.
- Dashboard routes (`DashboardShell`) layer a decorative `ParticleRays` WebGL
  backdrop (`components/ui/particle-rays.tsx`) fixed behind the content. Trial
  styling: violet `#8b5cf6` rays with `#ff9270` particles, 8000 particles,
  60% opacity and a bottom fade; `pointer-events: none`, paused off-screen or
  when the tab is hidden, and a single static frame under
  `prefers-reduced-motion`.
- `.frame` = a centered `max-w-[1280px]` column, no side borders; full-bleed on
  phones. Non-guild dashboard roots (`/dashboard/servers`, `/dashboard/billing`,
  `/dashboard/admin`, `/dashboard/new`) keep this centered frame.
- Guild-scoped routes (`/dashboard/[guildId]` and everything below it) run
  full width: the old guild sidebar is gone and `.dashboard-wide .frame`
  (`isWideDashboardRoute` in `lib/dashboard-layout.ts`) lifts the 1280px cap.
  The top navigation carries the guild sections **Domů / AI nástroje / Moduly**
  alongside **Servery** and **Kredity**; the **Server** section is not in the
  nav.
- Content-heavy guild subpages (for example the module detail
  `/dashboard/[guildId]/modules/[moduleKey]`) additionally run in **full-page
  mode**: the guild header is dropped, the `.frame` cap is lifted for both the
  topbar and the content (`.dashboard-full-page .frame`), and the page uses the
  whole viewport with the shared `.pad` gutter. Register new routes in
  `apps/web/lib/dashboard-layout.ts` (`isFullPageDashboardRoute`); the
  `DashboardShell` and `GuildShell` wrappers handle the switch.
- `.pad` is the shared horizontal gutter: `20px → 32px → 40px`.
- Sections are separated by `--inner-border` rules or by space, never by
  painted grids or framed cells.
- Card padding 24–32px (`p-6 sm:p-8` on `Card`); gaps between cards 16–24px.
- Nested rows: `--inner-bg` fill, `--inner-border` border, `rounded-inner`.
- Concentric radius rule: outer radius = inner radius + inset padding.

## Components

Reuse before building. Never hand-roll a variant that already exists.

- `components/ui/button.tsx` — `Button` / `buttonClasses`, variants
  `primary | secondary | ghost | danger | outline`, sizes `sm | md | lg`.
  `primary` = `.btn-pixel` (pixel grid surface, 12px radius, 44px hit area) on
  every page and subpage; `Button` mounts the canvas effect for primary actions.
  `secondary` = `.btn-wire` (transparent, soft border), the rest are quiet text
  actions. 180ms transitions, subtle press feedback.
- `components/ui/pixel-button.tsx` — `PixelButton` link action (sizes `sm | md | lg`,
  default `sm` matching `buttonClasses("primary", "sm")`): color comes from the
  `color` prop / CSS token (`var(--pixel-build)`, `var(--pixel-install)`); it is
  the same `.btn-pixel` surface as primary `Button` and is used for links and
  install/invite CTAs (red `--pixel-install`). `.btn-pixel` draws the quiet 4px
  square grid, light top edge and colored glow; `PixelCanvas`
  (`components/ui/pixel-canvas.tsx`) lights cells around the pointer (~34px
  radius) with occasional random flicker and a click wave, kept subtle so white
  text stays readable. No animation loop while idle; `prefers-reduced-motion`
  stays static.
- `components/ui/primitives.tsx` — `Card`, `SectionTitle`, `Badge`, `Alert`,
  `Spinner`, `EmptyState`. `Card` owns the 24px surface; `Badge` is a pill.
- `components/ui/field.tsx` — `Label`, `Input`, `Textarea`, `FieldError`. Inputs
  are slightly inset (`--inner-bg`), 14px radius, 15px text.
- `components/ui/page-header.tsx` — `PageHeader` with small label, statement,
  lead and right-aligned actions.
- `components/ui/back-link.tsx` — `BackLink` for "Zpět…" navigation: compact
  secondary `.btn-wire` button with a left arrow, white label, subtle fill and
  44px hit area, so back navigation never reads as a faint text link.
- `globals.css` utilities: `.surface`, `.surface-muted`, `.panel`, `.tag`,
  `.tag-accent`, `.tag-warn`, `.btn-wire`, `.btn-pixel`, `.index-row`,
  `.menu-panel`, `.menu-item`, `.ledger-head`, `.ledger-row`, `.server-card`,
  `.server-art-frame`, `.server-art-fade`, `.server-art-zoom`, `.list-fade`,
  `.carousel-fade`, `.focus-ring`, `.gradient-text`.
- `components/marketing/*`, `components/dashboard/*`, `components/ai/*`,
  `components/admin/*` and `components/brand/*` all consume those primitives.

### Guild overview

`/dashboard/[guildId]` opens with a single `.surface` hero card: the server
icon, the server name as the page `h1`, a short status line and three
`surface-muted` metric tiles (plan, credits with a `Dobít` / `Top up` link to
billing, bot status badge). `GuildPageHeader` renders nothing on this route so
the name is not repeated. Below it the 2/3 + 1/3 split puts the AI tools
section (two cards: the accent-outlined, `Doporučeno` AI build with a
`PixelButton`, and the free manual draft whose action is a secondary `Button`)
plus the recent proposals list on the left, and the build history card
(latest build with a progress bar, retry link on failures, older jobs below)
above the modules card on the right. No invented metrics or duplicate graphics
tool: the graphics studio stays only under AI tools.

### Billing

Four plans are 24px cards with `--card-border`. The current/recommended plan
gets a soft violet ring (`rgba(139,92,246,0.4)`) or a gentle glow — never a
hard green/violet bar. "Nejčastější volba" is a small pill inside or above the
card, not a framed label on its edge.

### Server list

`/dashboard/servers` renders each guild as a `.server-card` media tile (10px
radius, stronger top highlight, hairline border) about 180px tall on desktop:
artwork fills the 240px left panel edge to edge (full-width banner on phones)
with `object-cover` (`object-position: 50% 20%`, keeping the top of the robot
icon/antenna visible) — the server's Discord banner, otherwise its icon at
`?size=512`, otherwise a gradient with the server's initial letter. The right
quarter fades into the card through `.server-art-fade`. Hover lifts the border
to `--card-border-hover` and zooms the artwork slightly via
`.server-art-zoom` (hover-capable pointers only, disabled under
`prefers-reduced-motion`).

The right side holds the 18px server name, the bot status dot (`status.online` /
`status.offline`), actions ("Nová stavba" in `--pixel-build` or "Nainstalovat
bota" in `--pixel-install` as `PixelButton`, plus secondary "Otevřít přehled"),
a small icon link with tooltip for opening the server in Discord, and a stat row
of icon + bold white label + muted value (members, channels, roles, last build).
Servers without the bot show a short hint in place of stats. Unknown Discord
numbers render as an em dash; the whole card opens the server overview through
a stretched link under the actions.

### Navigation and history

The dashboard and marketing top bars share the floating pill navbar
(`components/ui/resizable-navbar.tsx`, used by
`components/dashboard/dashboard-navbar.tsx` and
`components/marketing/site-navbar.tsx`) ported from the ValleyCube project:
full-width at rest (edge to edge, no max-width), shrinking to a centered pill
(68% width, max 1120px) with `shadow-nav`, a hairline border and blurred `--card`
fill after 100px of scroll (spring `stiffness: 200, damping: 50`; instant under
reduced motion). Nav links sit centered with a violet
`spark-500` hover pill (`layoutId`) and a quiet accent outline for the active
route. On mobile the same bar collapses into a compact header with a dropdown
menu holding the links and locale switcher. Server/navigation actions stay pills
with a soft border. Credit history is a plain list: grey sentence-case headers,
`--inner-border` row separators, no inner grids.

## Motion

- 150-200ms colour/filter feedback on interactive elements. No ambient loops
  except the existing diagram twinkle, role-drag demo, skeleton shimmer and the
  trial ParticleRays dashboard backdrop.
- The dashboard navbar uses a spring (`stiffness: 200, damping: 50`) for its
  scroll shrink and hover pill; it becomes instant under reduced motion.
- Only `transform` and `opacity` animate for movement; never `transition: all`.
- `prefers-reduced-motion: reduce` must cover every animation and transition
  (freeze or hide, never remove meaning). Overlay scrolls use
  `overscroll-behavior: contain`.

## Internationalization (hard rules)

- All user-facing copy lives in `apps/web/messages/cs.json` and `apps/web/messages/en.json`.
  No hard-coded strings in components; no Czech copy leaking into the English UI.
- Czech is the default locale; English must read as English, not as a translation stub.
- **Server data is not UI copy.** Discord role/channel names are user data
  (`👑Majitel`, `Owner`, …). Render them as separate labelled badges/chips, never
  embedded inside an English sentence.
- Prices use the locale's currency label (`Kč` / `CZK`) and the locale's number
  format; the period is a separate string (`/ měsíc`, `/ month`). Never concatenate
  both into one message key.
- Bot-side errors arrive in the guild locale; the web re-renders them in the
  viewer's locale via `apps/web/lib/apply-errors.ts` plus the `ai.apply.failure`
  message block. Extend that parser when new known error shapes appear.

## Accessibility

- WCAG 2.2 AA target: visible focus rings, 4.5:1 text contrast, 44px hit areas
  for primary actions, real `<button>`/`<a>` semantics, labelled form errors.
- `--text-subtle` is the dimmest text colour; do not dim it further.
- Every icon-only control needs a localized accessible name; decorative SVG gets
  `aria-hidden="true"`.
- Respect reduced motion and zoom; never hide content behind hover-only affordances.
- Do not add a light-mode toggle. The canvas is fixed and dark.

## Guardrails

- Do not add a new colour, shadow or radius outside the token table. Add it to
  `tailwind.config.ts` and `globals.css` first.
- No `border-radius: 0`, no painted 1px frames with visible colour, no patterns,
  no dashed borders, no uppercase mono labels, no large violet fills.
- Violet is a scarce accent: primary button, active state, tiny icons.
- Pre-existing `npm test` and `npm run typecheck` must stay green.
