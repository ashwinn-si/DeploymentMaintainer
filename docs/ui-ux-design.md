# Deploy Maintainer: UI and UX Design Document

How the dashboard is designed, styled and used. The design is a flat, monochrome UI with one deep-orange accent and color used for meaning. Everything here was read from the code in `web/`. The token and component rules that code must follow are in [`style.md`](../style.md). Where this document and the code disagree, the code wins, and the difference is listed in [section 16](#16-known-gaps-and-inconsistencies).

## Contents

1. [Design approach](#1-design-approach)
2. [Tech stack for the UI](#2-tech-stack-for-the-ui)
3. [Information architecture and routing](#3-information-architecture-and-routing)
4. [Color system](#4-color-system)
5. [Typography](#5-typography)
6. [Spacing, shape, elevation, icons](#6-spacing-shape-elevation-icons)
7. [Backgrounds and surfaces](#7-backgrounds-and-surfaces)
8. [Layout shell](#8-layout-shell)
9. [Component library](#9-component-library)
10. [Feature components](#10-feature-components)
11. [Page by page](#11-page-by-page)
12. [Motion](#12-motion)
13. [UX patterns](#13-ux-patterns)
14. [Responsive behaviour](#14-responsive-behaviour)
15. [Accessibility](#15-accessibility)
16. [Known gaps and inconsistencies](#16-known-gaps-and-inconsistencies)
17. [Checklist for building a new screen](#17-checklist-for-building-a-new-screen)

---

## 1. Design approach

A **monochrome, flat dashboard**: white and near-black surfaces, thin gray borders, small radii, and one accent. Color has a job. Orange marks actions and selection. Blue marks running work. Green, amber and red mark status. Teal, indigo and amber mark CPU, memory and disk.

| Principle | How it shows up |
|---|---|
| Neutral base | Page `#FAFAFA` (dark `#0A0A0A`), cards white (dark `#111111`), text near-black |
| Color with meaning | Accent for action and selection; blue for running; green, amber and red for status; metric colors for meters |
| Flat | 1px borders instead of shadows. Shadows only on floating layers (menus, modals, toasts). No gradients, glows, blur or orbs |
| Small geometry | 6px controls, 8px cards and tables, 12px modals, pill statuses |
| Calm motion | 150ms transitions. Spinners and the deploying pulse are the only loops. No entrance animations on content |
| Self-explaining UI | Page headers carry a one-line subtitle that defines the term on that page |
| Safe by default | Destructive actions use `ConfirmDialog`, often with typed confirmation |
| Never blank | Every data view has loading, empty and error states |
| Touch friendly | Controls are at least 40px tall below 640px. Modals become bottom sheets on phones |

---

## 2. Tech stack for the UI

| Concern | Library |
|---|---|
| Framework | React 19 |
| Build | Vite 6 (`@vitejs/plugin-react`) |
| CSS | Tailwind CSS v4 (`@tailwindcss/vite`), CSS-first config in `web/src/index.css` |
| Theme tokens | DaisyUI v5 theme variables (`light`, `dark`) plus app CSS variables. Components are hand built |
| Routing | react-router-dom v7 |
| Animation | framer-motion 11 (Modal, Meter, Ring) plus CSS keyframes (landing page and loaders) |
| Icons | lucide-react |
| Toasts | react-hot-toast |
| Charts | Recharts 3 (Analytics). Meters, rings and sparklines are custom SVG |
| Fonts | Google Fonts: Inter (400, 500, 600, 700) and JetBrains Mono (400, 500) |

There is no `tailwind.config.js`. Tokens, themes, utilities and keyframes all live in `web/src/index.css`.

### Folder structure

```
web/src/
  index.css              tokens (both themes), @theme mapping, component classes, keyframes
  main.jsx               providers, error boundary, toaster styling
  App.jsx                routes and lazy loading
  components/
    ui/                  primitives: Button, Input, Textarea, SelectSheet, Toggle, Tabs,
                         Modal, ConfirmDialog, GlassCard, PageHeader, StatusPill, Meter, Ring,
                         Sparkline, IconTile, StatCard, EmptyState, Loader, Logo, Reveal
    layout/              AppShell, Header (top header and tab bar), ServerSwitcher,
                         AccountMenu, Menu (dropdown hook and item class), ThemeToggle
    analytics/           chart cards, summary tiles, chart theme
    about/               interactive mocks for the landing page
    *.jsx                feature components (editors, pickers, dialogs, logs, activity)
  pages/                 one file per route
  context/               Theme, Auth, Servers, Server
  hooks/                 active deployments, deploy stream, system stats
  lib/                   formatting, ANSI stripping, downloads, lazy reload
```

### Provider order

```
ThemeProvider
  AuthProvider
    BrowserRouter
      ErrorBoundary (reset on path change) -> App
      Toaster (bottom center)
```

---

## 3. Information architecture and routing

| Route | Page | Auth | Shell |
|---|---|---|---|
| `/`, `/about` | Landing page | No | Own top navbar and footer |
| `/login` | Sign in | No | Centered 400px card |
| `/dashboard` | Servers list | Yes | AppShell (header tabs: Servers, Settings) |
| `/settings` | Account settings | Yes | AppShell |
| `/s/:serverId` | Apps | Yes | ServerLayout + AppShell (server tabs) |
| `/s/:serverId/new` | New app | Yes | same |
| `/s/:serverId/apps/:id` | App detail | Yes | same |
| `/s/:serverId/deployments` | Deployment history | Yes | same |
| `/s/:serverId/deployments/:id` | Live or past deployment | Yes | same |
| `/s/:serverId/ports` | Ports and routes | Yes | same |
| `/s/:serverId/analytics` | Traffic analytics | Yes | same |
| `/s/:serverId/server` | Resources | Yes | same |
| `/s/:serverId/settings` | Server settings | Yes | same |
| anything else | Not found | | Centered 400px card |

### Mental model

```
Dashboard (all servers)
  └─ Server
       ├─ Apps · Deployments
       └─ Ports & routes · Analytics · Resources · Server settings
Account: Servers · Settings
```

The header keeps this model visible: the server switcher picks the server, and the tab bar picks the section. "New app" is an action on the Apps page, not a section.

### Primary user journeys

1. **First run:** sign in → Servers (empty state) → Add server wizard → verify → land on that server's Apps.
2. **New deploy:** Apps → New app → repo, branch, folder, type, name, env, steps → Create & Deploy → live log.
3. **Redeploy:** Apps row **Deploy** button (one click), or app detail → Deploy dialog (branch, mode, force).
4. **Recover:** open a successful deployment → Rollback to this → confirm.
5. **Investigate:** toast "View log" → deployment detail → click a step to filter the log.

### Loading strategy

Login, Servers, Apps, About, NotFound and the layout are in the main bundle. All other pages are lazy loaded behind a `Loader` fallback. If a chunk fails because a newer build was deployed, the page reloads once (`lib/lazyWithReload.js`).

---

## 4. Color system

The full token tables (values, Tailwind names, rules) are in [`style.md` section 1](../style.md#1-color-tokens). This section summarizes how colors are used on screen.

### 4.1 Core tokens

| Role | Light | Dark |
|---|---|---|
| Page background | `#FAFAFA` | `#0A0A0A` |
| Surface (cards, header, menus, modals) | `#FFFFFF` | `#111111` |
| Subtle surface (inputs, table headers, code panes) | `#FAFAFA` | `#171717` |
| Border / strong border / divider | `#EAEAEA` / `#D4D4D4` / `#F0F0F0` | `#262626` / `#404040` / `#1F1F1F` |
| Text / secondary / muted | `#0A0A0A` / `#404040` / `#666666` | `#EDEDED` / `#D4D4D4` / `#A1A1A1` |
| Accent / hover / soft | `#C2410C` / `#9A3412` / 8% | `#F97316` / `#FB923C` / 15% |
| Text on accent | `#FFFFFF` | `#0A0A0A` |

### 4.2 Semantic status colors

| Meaning | Statuses | Tone | Pill (light) | Pill (dark) | Pulses |
|---|---|---|---|---|---|
| Running | deploying, running, queued | `info` (blue) | `#EFF6FF` / `#1D4ED8` | `#172554` / `#60A5FA` | yes |
| Good | online, success, healthy | `success` (green) | `#ECFDF3` / `#15803D` | `#052E16` / `#4ADE80` | no |
| Attention | stopped, cancelled, "secret rejected" | `warning` (amber) | `#FFFBEB` / `#B45309` | `#451A03` / `#FBBF24` | no |
| Bad | failed, errored, unhealthy, offline, conflict | `danger` (red) | `#FEF2F2` / `#B91C1C` | `#450A0A` / `#F87171` | no |
| Unknown | anything else | `neutral` | `#F5F5F5` / `#525252` | `#262626` / `#A3A3A3` | no |


Meters and rings switch to red (`--danger-solid`) above 90%. A page-wide disk banner appears above 90% disk use.

### 4.3 Metric and chart colors

| Use | Light | Dark |
|---|---|---|
| CPU (meters, sparklines) | teal `#14B8A6` | `#2DD4BF` |
| Memory | indigo `#6366F1` | `#818CF8` |
| Disk | amber `#F59E0B` | `#FBBF24` |
| Chart series, in order | accent, teal, indigo, violet, amber, pink | accent `#F97316`, teal, indigo, violet, amber, pink |

Status series on the status-mix bar: 2xx teal, 3xx indigo, 4xx amber, 5xx red.

### 4.4 Icon tiles

Stat cards and app letter avatars use a tinted tile. The tones are `orange`, `indigo`, `teal`, `fuchsia` and `blue`. Each has a soft background and a strong foreground. Dark tiles use the foreground at 15% alpha.

### 4.5 No gradients

The dashboard has no gradient fills. The primary button, the header, page backgrounds and selected states are flat. The landing page keeps no gradient text either.

### 4.6 Theming mechanics

- `data-theme="light|dark"` on `<html>`, managed by `ThemeContext`.
- First visit follows the OS preference. The choice is saved in `localStorage` as `deploy-maintainer-theme`.
- Tailwind's `dark:` variant is remapped to the `data-theme` attribute.
- Switch themes from the account menu (Light / Dark segmented control) or from **Settings → Appearance**. The landing page keeps its own sun/moon button.
- `body` fades background and text color over 150ms.

---

## 5. Typography

| Role | Font | Weights loaded |
|---|---|---|
| All UI text | **Inter**, then system sans | 400, 500, 600, 700 |
| URLs, SHAs, ports, env, logs, code | **JetBrains Mono**, then system mono | 400, 500 |

Headings use `letter-spacing: -0.01em`. The page title uses `-0.03em`, stat values `-0.02em`.

### Type scale in use

| Element | Size / weight |
|---|---|
| Page title (`PageHeader` h1) | 28px / 600 / `-0.03em` |
| Dialog title (`Modal`) | 16px / 600 |
| Section title (card, settings group) | 16px / 600 |
| Body | 14px / 400 |
| Field label (`Input`, `Textarea`, `SelectSheet`) | 13px / 500, `text-fg-secondary`, normal case |
| Card label, stat label | 13px, muted |
| Stat value (`StatCard`) | 24px / 600 |
| Hint, meta, sub-line, field error | 12px, muted (errors in danger color) |
| Table header | 12px, muted, normal case |
| Mono data (URLs, SHAs, ports) | 12–13px |
| Logs | 12px mono, `leading-relaxed` (11px in compact previews) |
| Chart axis | 11px, muted |

There are no uppercase tracking labels on the dashboard. The landing page keeps one small uppercase eyebrow style.

---

## 6. Spacing, shape, elevation, icons

### Spacing

| Context | Value |
|---|---|
| Between page blocks | `space-y-6` |
| Card grid gap | `gap-4` |
| Card padding | `p-4` (stat cards), `p-5` (content cards) |
| Form field stack | `space-y-4`, label to field `space-y-1.5` |
| Modal padding | `px-5 py-4` for header, body and footer |
| Page container | `max-w-[1200px]`, `px-4 sm:px-6`, `py-8` |

### Corner radius

| Radius | Used on |
|---|---|
| `rounded-full` | status pills, toggles, avatar, progress bars, step dots |
| `rounded-md` (6px) | buttons, inputs, selects, menu items, small icon buttons, segmented items (`rounded-[5px]`) |
| `rounded-lg` (8px) | cards, tables, menus, icon tiles, empty states, code panes, disk banner |
| `rounded-xl` (12px) | modals on desktop, mobile sheet top corners |

No `rounded-2xl` or `rounded-3xl` on the dashboard.

### Elevation

| Level | Treatment |
|---|---|
| Resting (cards, tables, inputs) | 1px border only, no shadow |
| Floating (menus, toasts, modals) | 1px border plus `--shadow-overlay`: `0 8px 30px rgba(0,0,0,.08)` light, `.5` dark |
| Scrim | `bg-black/40` behind modals |

### Z-index

| Layer | z |
|---|---|
| Sticky header | 30 |
| Header dropdown menus (server switcher, account menu) | 40 |
| Modal | 9999 |

### Icons

lucide-react. Sizes: `h-3.5 w-3.5` inline and in menus, `h-4 w-4` in buttons and fields, `h-[18px] w-[18px]` in empty states.

Recurring meanings: `Rocket` deploy, `LayoutGrid` apps, `Plus` new, `Activity` live, `Layers` all servers, `Settings` settings, `LogOut` log out, `Server` server or backend, `ExternalLink` visit, `Clock` time.

---

## 7. Backgrounds and surfaces

### Page background

A flat fill: `var(--bg)`, which is `#FAFAFA` in light and `#0A0A0A` in dark. No gradients, orbs or fixed decoration.

### Surface classes

| Class | Fill | Border | Shadow | Use |
|---|---|---|---|---|
| `.card` | `--surface` | 1px `--border`, 8px radius | none | cards, tables, stat cards |
| `.card-subtle` | `--surface-subtle` | 1px `--border`, 8px radius | none | inset panels |
| `.overlay` | `--surface` | 1px `--border` | `--shadow-overlay` | menus, modals, toasts |
| `.surface-interactive` | | | | hover adds `border-strong` and subtle fill |

`GlassCard` maps its variants to these classes (section 9).

### Scrollbars

Thin in both themes. Global bars are 8px with a pill thumb in the strong border color. `.custom-scrollbar` is 6px for panes inside modals, logs and tab rows.

---

## 8. Layout shell

### Desktop and mobile

```
┌────────────────────────────────────────────────────────────────┐
│ ■ Deploy Maintainer  /  prod-ec2 ▾  ● online          [AS ▾]   │  header row, 56px, sticky
│ Apps   Deployments•   Ports & routes   Analytics   Resources   │  tab bar, active = 2px accent underline
│ Server settings                                                │  (scrolls sideways on narrow screens)
├────────────────────────────────────────────────────────────────┤
│ [disk banner, only above 90% disk]                             │
│                                                                │
│  Apps                                          [Import] [+ New app]
│  Every GitHub repo deployed on this server.                    │  PageHeader
│                                                                │
│  [stat] [stat] [stat] [stat]                                   │  StatCards
│  ┌ apps list ───────────────────┐  ┌ aside 280px ───────┐      │
│  │ rows                         │  │ activity           │      │
│  └──────────────────────────────┘  │ server health       │      │
│                                    └─────────────────────┘      │
│                  content max-width 1200px, centered            │
└────────────────────────────────────────────────────────────────┘
```

### Header

[`Header`](../web/src/components/layout/Header.jsx) is sticky (`top-0`, z-30), with a surface background and a bottom border. It has two rows.

**Row 1** (56px, `px-4 sm:px-6`):

| Element | Behaviour |
|---|---|
| Logo mark and wordmark | `Logo` SVG mark (28px) and "Deploy Maintainer" (wordmark hidden below 640px). Links to `/dashboard` |
| `/` separator | muted, shown only inside a server |
| Server switcher | ghost-style button with the server name and a chevron. Opens an overlay list with status dots, a check on the current server and "All servers" |
| Server status pill | `StatusPill` for the current server (hidden below 640px). Shows `unauthorized` as "secret rejected" in warning |
| Account menu | 32px initials avatar on accent-soft. Opens: email, Settings, All servers, Light / Dark, Log out |

**Row 2** (tab bar): a horizontal scroll row with no visible scrollbar. Tabs are 14px / 500 with a 2px bottom border. The active tab has the accent underline and primary text.

- Inside a server: Apps, Deployments (blue pulsing dot while a deploy runs), Ports & routes, Analytics, Resources, Server settings.
- Outside a server: Servers and Settings.

There is no sidebar and no mobile drawer. The sidebar collapse state and its storage key are gone.

### Content container

`max-w-[1200px] mx-auto`, `px-4 sm:px-6`, `py-8`. The disk banner sits in the same container above the page.

---

## 9. Component library

All in `web/src/components/ui/`. APIs are listed in [`style.md` sections 6–10](../style.md#6-buttons). This section explains how each one is used.

### Button

| Variant | Look | Use |
|---|---|---|
| `primary` (default) | accent fill, white text (dark: near-black text), hover accent-hover | the main action in an area |
| `ghost` | surface fill with a border, hover subtle fill | secondary actions |
| `danger` | solid red fill, white text | destructive or stop actions |

| Size | Min height |
|---|---|
| `sm` | 32px (40px below 640px) |
| `md` (default) | 36px (40px below 640px) |
| `lg` | 40px |
| `icon` | 36 × 36px (40 below 640px) |

Hover does not lift or scale. Disabled is 50% opacity with no pointer events. `loading` shows a spinner before the label and disables the button. Icons are `h-4 w-4` before the label.

### GlassCard

The standard card. The name is historical: there is no glassmorphism.

| Variant | Renders as |
|---|---|
| `mid` (default) | `.card` |
| `light` | `.card-subtle` |
| `strong` | `.overlay` with `rounded-lg` (used sparingly, for elevated content) |

Padding is `p-5`. `interactive` adds a border and subtle fill on hover. No entrance animation.

### PageHeader

Props: `title`, `eyebrow`, `actions`, `children` (subtitle). `icon` is accepted but not rendered. The title is an `h1` at 28px. The eyebrow is a small muted line above it, and the subtitle is 14px muted below it. Actions sit on the right and wrap below the title on phones.

Subtitles define terms on each page, for example "An app is one GitHub repo deployed on this server".

### Input, Textarea and SelectSheet

- `.field-base`: 1px border, subtle fill, 36px tall (40 below 640px), `rounded-md`.
- Focus: accent border and a 3px accent-soft ring. Hover: strong border.
- Labels are 13px / 500 above the field. Hints are 12px muted. Errors are 12px red, with a red border and `aria-invalid`.
- `Input` has an optional leading icon and a show/hide button on password fields.
- `Textarea` uses monospace 13px (env files, scripts, JSON).
- `SelectSheet` replaces native selects. The field-style button opens a small modal list, with search when `searchable`. The selected option has an accent-soft fill.

### Modal

| Aspect | Behaviour |
|---|---|
| Sizes | `sm`, `md` (default), `lg`, `xl` |
| Desktop | centered, `rounded-xl`, max 85vh, overlay shadow, `bg-black/40` scrim |
| Mobile (below 640px) | bottom sheet with a grab handle, drag down past 100px or flick to close, max 90dvh |
| Structure | header with title and close button, scrolling body, footer |
| Footer | right aligned on desktop, stacked with the primary action on top on mobile, safe-area padding |
| Motion | desktop fades in and rises 4px over 150ms. Mobile uses a spring (damping 32, stiffness 340) |
| Dismiss | Escape, scrim click, close button |
| Focus | first focusable element is focused, Tab cycles inside, focus returns on close, body scroll locked |

Portal rendered to `document.body`.

### ConfirmDialog

A small modal with Cancel (ghost) and a confirm button. `tone` defaults to `danger`. When `confirmText` is set, the user must type it exactly before confirm is enabled.

### Tabs

- **Underline** (default): page sections such as app detail. Text is muted, the active tab has primary text and a 2px accent underline. The row scrolls sideways on narrow screens.
- **Segmented**: small toggles such as the log stream (Output / Errors) and log export streams. A subtle track, with the active item on a surface with a border.

### Toggle

36 × 20px switch with `role="switch"`. Accent when on, strong border when off. Optional label.

### StatusPill

Rounded pill with a 6px dot, 12px text, and a tone: `info`, `success`, `warning`, `danger` or `neutral`. `pulse` animates the dot. `statusTone(status)` maps a status string to a tone and pulse. Legacy tone names (`brand`, `teal`, `amber`, `rose`) still map to the new tones.

### EmptyState

Dashed border card, centered: small neutral icon tile, title, one-line description, optional action.

### Loader

The animated `Logo` mark (bars pulse) over a sweeping 2px accent line, with a 13px muted label. `role="status"`. Sizes `sm|md|lg`, `fullscreen` option. Lists and pages use `Skeleton`/`SkeletonRows` on first load; `Spinner` is the inline ring. See `style.md` section 9.7.

### Meter, Ring and Sparkline

- **Meter:** 6px bar, label and value above it. Fill colors: CPU teal, Memory indigo, Disk amber. Above 90% the fill is red. The fill animates over 0.5s.
- **Ring:** SVG circle (160px default, 8px stroke) with the value in the center. Same color rules. Animates over 0.6s.
- **Sparkline:** bare SVG polyline, 1.75px stroke, teal by default. Renders empty space with fewer than two points.

### StatCard and IconTile

- **StatCard:** `card p-4`. An icon tile sits at the top right when `icon` is set. Label 13px muted, value 24px, sub-line 12px in `subTone` (muted, success or danger).
- **IconTile:** 32px rounded tile holding an icon or a letter. Used by stat cards and app letter avatars.

### Reveal and Logo

- **Reveal:** scroll reveal on the landing page. Fades and rises 28px over 550ms when visible. Turns off under reduced motion.
- **Logo:** inline SVG (`ui/Logo.jsx`), flat accent tile with up-chevron and two server bars. Also served as `/favicon.svg`; PNGs are rendered from the same mark.

### Toasts

Bottom center. Surface fill, 1px border, `--shadow-overlay`, 8px radius, 14px / 500 text. Success icon is green, error icon is red. Deploy toasts include a **View log** accent link.

---

## 10. Feature components

| Component | What it is | UX detail |
|---|---|---|
| `ActivityPanel` | running and recent deploys | live cards show the last 8 log lines, polled every 2.5s. Each live row has a pulsing blue dot. Three most recent finished runs below, with a colored dot and ring per status |
| `ServerHealthCard` | CPU, RAM, disk meters | whole card links to Resources. Hidden until data arrives |
| `DiskBanner` | red-tinted strip | shown above 90% disk |
| `DeploymentRow` | one run | status pill, number, tags (rollback, previous restored, auto-rollback), branch chip, mode, SHA, duration, age |
| `StepTimeline` | vertical pipeline | dots show spinner (running), check (success), cross (failed) or dash (pending and skipped). Click a step to filter logs, click again to clear |
| `LogViewer` | log console | step filter chips (segmented), auto-scroll toggle (pauses when you scroll up), copy, download, last 3,000 lines rendered. Errors red, commands accent, info muted, output secondary. ANSI stripped |
| `LogExport` | time range export | presets (hour, 24h, 7 days, everything), from/to pickers, Both / Output / Errors segmented tabs |
| `CommitHistory` | commits against what is live | "newer", "Deployed" and "older" dividers, warning on force-push |
| `AddServerDialog` | wizard | Details → Configure → Verify with numbered steps. Generates ID and secret, copy snippet, retry on failure. Rotate mode skips Details |
| `DeployDialog` | deploy options | branch, Update or Fresh choice cards, Force deploy checkbox, list of steps that will run |
| `DuplicateDialog` | clone an app | name with slug preview, branch, port, Node version, copy env and deploy toggles |
| `EnvEditor` | key/value editor | masked values, search above 4 rows, duplicate key errors, copy and paste `.env`. Pasting `KEY=value` into a key box splits into rows |
| `StepsEditor` | pipeline editor | toggle steps, locked steps say "Always runs", custom steps reorder with arrows, health check shows a copyable AI prompt, export JSON |
| `RepoPicker` | searchable repo list | 250ms debounce, refresh button, lock icon for private |
| `BranchPicker` | branch select | prefers `main`, then `master`. Search above 8 branches |
| `RootDirPicker` | folder browser | breadcrumbs, badges for `package.json` and `index.html` |
| `NodeVersionPicker` | version field | auto-detects and shows the source, chips for installed versions, never overwrites a manual edit |
| `OccupiedPortsModal` | port helper | suggested free ports, occupied list with conflicts, one click to fill |
| `ErrorBoundary` | crash card | centered card, message, reload, go home. Clears on navigation |
| `ConnectionLost` | backend down | Try again, About link. Shown instead of bouncing to login |

### Analytics components

- **Controls:** time range (1h, 24h, 7d, 30d) and an app multi-select where empty means all.
- **Summary tiles:** `StatCard`s for total requests, busiest app and error rate.
- **Requests by app:** horizontal bars, leader in accent, others muted.
- **Status mix:** a single stacked bar plus legend. 2xx teal, 3xx indigo, 4xx amber, 5xx red.
- **Requests over time:** full-width lines, top 8 apps. Series colors in order: accent, teal, indigo, violet, amber, pink.
- **Busiest hours:** vertical bars in local time with the peak highlighted.
- Shared look: 11px muted ticks, no tick lines, dividers as the grid, custom overlay tooltip, no chart animation, grid dims while reloading.

---

## 11. Page by page

### 11.1 Landing (`/`, `/about`)

| # | Section | Design |
|---|---|---|
| 1 | Navbar | fixed top bar, anchor links, theme toggle, "Open dashboard", mobile dropdown |
| 2 | Hero | two columns: badge, headline, two CTAs, three checks. Right: a browser mock that plays a deploy, with status cards |
| 3 | Stack strip | marquee of tech pills, pauses on hover |
| 4 | Problems | three cards |
| 5 | Features | alternating text and interactive mock rows (servers, pipeline, live logs, rollback), then small cards |
| 6 | How it works | four numbered steps |
| 7 | Architecture | Browser → Control plane → Agents diagram |
| 8 | Stats | dark band |
| 9 | Open source | repo card with live GitHub stars and forks, copyable clone command |
| 10 | Developer | avatar card |
| 11 | FAQ | accordion, one open at a time |
| 12 | Final CTA | centered headline and a flat primary button |
| 13 | Footer | dark, four columns |

Sections alternate transparent and `base-200`. "Open dashboard" goes to `/dashboard` when signed in, otherwise `/login`. The landing mocks use the same cards, header and table look as the dashboard.

### 11.2 Login

Centered 400px card: logo, wordmark, email and password with icons, full-width primary button, link to About. Errors show under the password field and as a toast. Supports `?next=`, which must start with `/`.

### 11.3 Servers (`/dashboard`)

- Header with **Add Server**.
- Card grid. Each card is a link: name, mono URL, status pill, kebab menu (Rename, Edit URL, Rotate secret, Remove), stats (Version, Host, Last seen), and app count with CPU, RAM and disk meters when online.
- Offline and rejected-secret cards explain what to do.
- Refresh every 15s, summaries every 30s, only while the tab is visible.
- Remove requires typing the server name and says that nothing changes on the box.

### 11.4 Apps (`/s/:id`)

- **PageHeader** "Apps" with the subtitle "Every app deployed on this server." Actions: **Import** (ghost, links to Server settings backup) and **New app** (primary, links to `/new`).
- **Stat row** (1 column, 2 from 640px, 4 from 1024px): Apps (count, "N healthy"), Deploying now (count, "in progress" or "idle"), Last deploy (relative time), Server uptime (since last reboot). Tones: orange, blue, indigo, teal.
- **Apps list** (card): header row with Name, Source, Status, Last deploy. Each row has a letter avatar (`IconTile`), name, mono URL, repo, branch chip, SHA, status pill (and health pill when monitoring is on), last deploy, and actions: **Deploy** (ghost, small) and **Visit** (static sites only). Below 640px rows stack.
- **Aside** (280px min): `ActivityPanel` and `ServerHealthCard`.
- Empty state: `EmptyState` with a **New app** button.

### 11.5 New app

Two choice cards at the top pick the source (`?source=paste` for the second): **GitHub repository** or **Paste or upload**.

**Paste or upload** has two section cards: Files (`SiteWorkspace`) and Name (filled from the page title). Same footer as below. `SiteWorkspace` puts the editor (Upload files, Upload folder, one tab per file, mono textarea) next to `SitePreview`, stacked below 1024px. The preview reruns 600ms after typing stops, in `public/site-preview.html`: a sandboxed frame without `allow-same-origin`, which must never be added. Under it an amber "Problems found" box lists script errors and missing files; clicking `file:line` jumps there in the editor.

**GitHub repository** is a single scrolling form of numbered section cards:

1. Repository
2. Branch
3. Root directory
4. Project type (detection banner plus four preset choice cards: Node, TypeScript, Frontend, Static HTML). Selected card: accent border and accent-soft fill
5. Name and port
6. Node version (hidden for static HTML)
7. Environment variables (hidden for static HTML)
8. Deploy steps

Smart defaults: name derived from repo and branch or folder, port and steps fetched after 350ms, type pre-selected from detection unless the user chose, a warning if the choice differs. Footer: **Create** (ghost) and **Create & Deploy** (primary). Server validation errors map back to fields.

### 11.6 App detail

- Header: title, status and health pills, `repo @ branch` subtitle. Actions: Deploy, Restart, Stop, Duplicate (ghost, small) and Delete (danger).
- Amber banner when newer commits exist, with **Deploy latest**.
- Underline tabs (stored in `?tab=`): Overview, Environment, Steps, Deployments, Commits, Runtime logs (hidden for static). Pasted or uploaded sites have Overview, Files, Steps and Deployments; Files is the same `SiteWorkspace` with **Save** and **Save & Deploy**.
- Overview: label and value fields in a grid (13px muted labels), with inline root directory edit and staged deploy toggle.
- Env and Steps have a save button that enables only when changed.
- Runtime logs: newest first, with Output and Errors segmented tabs, a code pane and export.
- Delete requires typing the app name and lists exactly what is removed.

### 11.7 Deployments

PageHeader, four filters (App, Status, Branch, Mode) in a row of fields on desktop and inside a "Filters (n)" modal on phones. Rows are `DeploymentRow`s with status pill, number, app, branch chip, mode, SHA, duration and age. 25 per page, **Load more**.

### 11.8 Deployment detail

- Header `app #n`, status pill, branch, mode, Node. Actions: Stop (while running), Rollback to this (on success), View app.
- Notices as soft semantic banners: auto-rollback triggered (warning), is an auto-rollback (warning), previous version restored (success), failure reason (danger).
- Metadata strip: commit, previous → new, started, duration.
- Two columns: a step timeline and a flexible log viewer. Stacks below 1024px.
- Live over Server-Sent Events with backoff reconnect (up to 8s) and per-frame batching.

### 11.9 Ports & routes

A table in a card. Columns: Port, App, Public URL path, Process, Last deploy. The first row is the dashboard itself, tagged "this dashboard". Conflicts show a danger pill and reason. Rows become stacked cards on phones. Polls every 10s.

### 11.10 Analytics

Header, warnings, controls, `StatCard` tiles, then a two-column chart grid. Distinct states for loading, error with retry, disabled, logging not set up (copyable command and enable button), and no traffic. Polls every 60s.

### 11.11 Resources

Six info chips, three ring cards (CPU, RAM, Disk) with metric colors and a sparkline, a disks card with meters, and an apps table (sort by Memory or Folder size) that becomes cards on phones.

### 11.12 Server settings

Section cards with a 16px title and muted description.

- **GitHub & server info:** read-only token owner, rate limit, scopes, apps directory, Nginx state, domain.
- **Backup:** export (app toggles and passphrase of 8+ characters) and import (file picker, preview with conflict pills, Create or Skip per app, rename, deploy after).
- Toggles for on/off options. Status pills for server checks.

### 11.13 Account settings

Section cards: Appearance (segmented Light / Dark), About, Change password (12+ characters). A "Log out" row ("Sign out of this device") sits in the same list.

### 11.14 Fallback screens

Not found, server not found, couldn't load server, connection lost and crash screens share one pattern: a centered card (max 400px) with a title, one sentence and one or two actions.

---

## 12. Motion

### Rules

- Transitions are 150ms ease on color, background, border and opacity.
- Modals fade and rise 4px (desktop) or slide up with a spring (mobile).
- Meters and rings fill once on mount (0.5s and 0.6s).
- Loops are limited to spinners and the deploying pulse dot.
- No entrance animations on pages, cards or rows. No marquee, orb, shimmer or sheen on the dashboard.

### In use

| Motion | Timing |
|---|---|
| Button, input, tab, menu, card hover color change | 150ms ease |
| `body` background and text color | 150ms |
| Modal (desktop) fade and rise | 150ms ease-out |
| Modal (mobile) sheet | spring, damping 32, stiffness 340 |
| Modal scrim | 150ms |
| Meter fill | 0.5s, `cubic-bezier(0.4, 0, 0.2, 1)` |
| Ring fill | 0.6s, same curve |
| Spinners (Button loading, Loader, inline) | continuous |
| Deploying pulse dot (pills, Deployments tab, activity, step) | `animate-pulse`, continuous |
| Landing marquee, sway, reveal | landing page only |

### Defined in `index.css` but not used by the dashboard

Entrance keyframes (`fade-in`, `fade-in-up`, `scale-in`, `slide-in-left`, `modal-in`, `sheet-up`, `row-in`, `dropdown-in`), drawer keyframes and `orb-float`. Only the landing page uses some of these. Do not add them to dashboard pages.

---

## 13. UX patterns

### Feedback

| Situation | Pattern |
|---|---|
| Action in flight | button spinner, disabled |
| Success | toast |
| Action failure | toast, or inline red text near the form |
| Field problem | inline error under the field |
| Page loading | `Loader` with a specific label |
| Nothing yet | `EmptyState` with the next action |
| Transient poll failure | keep the last good data silently |
| Copy | toast, or the icon turns into a check for 1.5s |

### Callout boxes

Small, `rounded-lg`, soft tint with a matching foreground and a short line of text.

| Tone | Style | Use |
|---|---|---|
| Info | blue `-bg` / `-fg` | running work, tips |
| Warning | amber `-bg` / `-fg` | attention needed |
| Error | red `-bg` / `-fg` | failures |
| Success | green `-bg` / `-fg` | completed or recovered |

Accent-soft is used for selection and branch chips, not for callouts.

### Choice controls

| Choice | Control |
|---|---|
| Few options with explanations | choice cards (accent border and accent-soft fill when selected) |
| Long list | `SelectSheet` or searchable list |
| Short set of views | underline `Tabs` (sections) or segmented `Tabs` (toggles) |
| On/off | `Toggle` |

### Live data refresh

| Data | Interval |
|---|---|
| Active deployments | 3s |
| Live log preview (activity) | 2.5s |
| System stats (shared poll) | 10s |
| Ports | 10s |
| Servers list | 15s |
| Recent finished deploys | 15s |
| Server card summaries | 30s |
| Analytics | 60s |
| Deployment detail | streamed (SSE) |

Most polls pause when the tab is hidden. The live log preview and recent-deploys polls do not.

### Writing style

Plain, direct and specific. Subtitles define terms ("An app is one GitHub repo deployed on this server"). Errors say what to do next. Confirmations state consequences and what is *not* affected.

### Formatting

- Relative time: "just now", "5m ago", "3h ago", "2d ago", then a date after 30 days.
- Durations: `850ms`, `12.4s`, `2m 5s`.
- Bytes in binary steps with one decimal.
- SHAs are 7 characters, monospace, linked to GitHub.
- Missing values show `—`.

### Persisted preferences

| Key | Holds |
|---|---|
| `deploy-maintainer-theme` | theme (`light` or `dark`) |
| `dm:signed-in` | signed-in hint |
| `mockApi` | development mock API (dev builds only) |

---

## 14. Responsive behaviour

| Breakpoint | Changes |
|---|---|
| below 640px | wordmark and server status pill hidden in the header, modals become bottom sheets, filters move into a modal, tables become stacked cards, buttons and fields are at least 40px tall |
| `sm` 640px | wordmark and status pill shown, two-column stat row, table layouts, multi-column forms |
| below 768px | form controls forced to 16px to prevent iOS zoom |
| `lg` 1024px | four-column stat row, two-column card grids, log and step layout side by side |
| `md` 768px | landing nav links and multi-column landing sections |

Also: `min-h-dvh`, `viewport-fit=cover`, safe-area padding in modal footers, horizontal overflow hidden, long repo names and URLs truncate or wrap instead of clipping. The tab bar scrolls sideways on narrow screens.

---

## 15. Accessibility

**In place**

- Global `:focus-visible` outline: 2px accent, 2px offset.
- Tabs (`tablist`, `tab`, `aria-selected`), toggles (`switch`, `aria-checked`), menus (`menu`, `menuitem`), loaders (`status`) and modals (`dialog`, `aria-modal`) carry ARIA roles and state.
- Modals: Escape to close, focus moves in, Tab cycles inside, focus returns on close, body scroll locked.
- Invalid fields set `aria-invalid`. Password toggles set `aria-label` and `aria-pressed`.
- Icon-only buttons have `aria-label`. Decorative icons are `aria-hidden` (including icon tiles).
- Status is shown with text as well as color.
- `prefers-reduced-motion` disables the listed CSS animations, the scroll reveal and all transitions (duration 0.01ms).
- Button, field and select targets are at least 40px tall below 640px.

**Gaps**

- Framer-motion animations (modal entrance, meters, rings) are not covered by the reduced-motion CSS rule.
- The mobile tab bar scrolls sideways but has no arrow-key navigation between tabs.
- Desktop targets are 32–40px, under the 44px guideline.
- Light primary buttons are white text on `#C2410C` (about 5.2:1). Dark primary buttons use near-black text on `#F97316`.

---

## 16. Known gaps and inconsistencies

| Item | Detail |
|---|---|
| Deploy line color | the Deployments tab and activity pulse use the blue info dot, the same as the pills |
| Unused keyframes | Entrance and drawer keyframes remain in `index.css` for the landing page. Unused on the dashboard |
| Nested interactive | Several places wrap `Button` inside `Link`, which nests a button in an anchor (for example the Apps header actions) |

---

## 17. Checklist for building a new screen

1. Start with `PageHeader`: title, optional eyebrow, one-sentence subtitle that defines the page's terms.
2. Stack blocks with `space-y-6`. Group content in `card` (or `GlassCard`). Use `card-subtle` for inset panels.
3. One `primary` button per view area. Everything else is `ghost`. Use `danger` for destructive actions.
4. Use `Input`, `Textarea`, `SelectSheet`, `Toggle` and `Tabs` instead of native controls.
5. Colors come from tokens (`text-fg`, `bg-surface`, `border-border`, `bg-accent-soft`, and so on). Check both themes.
6. Show statuses with `StatusPill` and `statusTone()`. Running is blue. Success, warning and danger map to green, amber and red.
7. Handle loading (`Loader`), empty (`EmptyState`), error with retry, and success (toast).
8. Confirm destructive actions with `ConfirmDialog`, with typed confirmation for irreversible ones.
9. Design mobile first: tables become stacked cards, targets are at least 40px.
10. No gradients, glows, orbs or card shadows. Only floating layers get `--shadow-overlay`.
11. Any new looping CSS animation goes in the reduced-motion block. Framer-motion must check `useReducedMotion`.
12. Verify with `npm run build` and code review.
