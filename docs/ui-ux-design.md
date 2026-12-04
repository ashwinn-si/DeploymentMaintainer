# Deploy Maintainer: UI and UX Design Document

How the whole dashboard is designed, styled and used. Everything here was read from the code in `web/`. Where [`style.md`](../style.md) and the code disagree, this document follows the code and lists the difference in [section 16](#16-known-gaps-and-inconsistencies).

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

A **white-first, premium SaaS dashboard with an orange brand**, plus a matching navy dark theme.

| Principle | How it shows up |
|---|---|
| One brand color | Orange drives CTAs, selection, focus, icon badges and links |
| Calm surfaces | Opaque cards with a thin orange-tinted border and a very soft shadow. Blur is reserved for floating layers and the sidebar |
| Soft geometry | Large radii everywhere: `rounded-2xl` cards, `rounded-3xl` sidebar and modals, pill statuses |
| Motion with a purpose | Short spring entrances. Looping motion is limited to the primary button, header sheen, background orbs and loaders |
| Self-explaining UI | Every nav item has a one-line description, every page header has a plain-English subtitle, technical choices carry hints |
| Safe by default | Destructive actions require confirmation, often by typing the name |
| Never blank | Every data view has loading, empty and error states |
| Touch friendly | Main controls are at least 44px tall. Modals become bottom sheets on phones |

---

## 2. Tech stack for the UI

| Concern | Library |
|---|---|
| Framework | React 19 |
| Build | Vite 6 (`@vitejs/plugin-react`) |
| CSS | Tailwind CSS v4 (`@tailwindcss/vite`), CSS-first config in `web/src/index.css` |
| Component theme | DaisyUI v5, used for theme tokens. Components are hand built |
| Routing | react-router-dom v7 |
| Animation | framer-motion 11 plus CSS keyframes |
| Icons | lucide-react |
| Toasts | react-hot-toast |
| Charts | Recharts 3 (Analytics). Rings, meters and sparklines are custom |
| Fonts | Google Fonts: Sora, JetBrains Mono |

There is no `tailwind.config.js`. Tokens, themes, utilities and keyframes all live in `web/src/index.css`.

### Folder structure

```
web/src/
  index.css              all tokens, themes, surfaces, buttons, inputs, keyframes
  main.jsx               providers, error boundary, toast styling
  App.jsx                routes and lazy loading
  components/
    ui/                  reusable primitives
    layout/              AppShell, Sidebar, Navbar, ThemeToggle
    analytics/           chart cards and chart theme
    about/               interactive mocks for the landing page
    *.jsx                feature components (editors, pickers, dialogs, logs)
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
      Toaster
```

---

## 3. Information architecture and routing

| Route | Page | Auth | Shell |
|---|---|---|---|
| `/`, `/about` | Landing page | No | Own top navbar and footer |
| `/login` | Sign in | No | Centered card |
| `/dashboard` | Servers list | Yes | AppShell |
| `/settings` | Account settings | Yes | AppShell |
| `/s/:serverId` | Apps | Yes | ServerLayout + AppShell |
| `/s/:serverId/new` | New app | Yes | same |
| `/s/:serverId/apps/:id` | App detail | Yes | same |
| `/s/:serverId/deployments` | Deployment history | Yes | same |
| `/s/:serverId/deployments/:id` | Live or past deployment | Yes | same |
| `/s/:serverId/ports` | Ports and routes | Yes | same |
| `/s/:serverId/analytics` | Traffic analytics | Yes | same |
| `/s/:serverId/server` | Resources | Yes | same |
| `/s/:serverId/settings` | Server settings | Yes | same |
| anything else | Not found | | Centered card |

### Mental model

```
Dashboard (all servers)
  └─ Server
       ├─ Projects:    Apps · New app · Deployments
       └─ This server: Ports & routes · Analytics · Resources · Server settings
Workspace: All servers · Settings
```

### Primary user journeys

1. **First run:** sign in → Servers (empty state) → Add server wizard → verify → land on that server's Apps.
2. **New deploy:** Apps → New app → repo, branch, folder, type, name, env, steps → Create & Deploy → live log.
3. **Redeploy:** app card **Deploy** button (one click), or app detail → Deploy dialog (branch, mode, force).
4. **Recover:** open a successful deployment → Rollback to this → confirm.
5. **Investigate:** toast "View log" → deployment detail → click a step to filter the log.

### Loading strategy

Login, Servers, Apps, About, NotFound and the layout are in the main bundle. All other pages are lazy loaded behind a `Loader` fallback. If a chunk fails because a newer build was deployed, the page reloads once (`lib/lazyWithReload.js`).

---

## 4. Color system

### 4.1 DaisyUI theme tokens

| Token | Light | Dark |
|---|---|---|
| `primary` | `#EA580C` | `#FB923C` |
| `primary-content` | `#FFFFFF` | `#FFFFFF` |
| `secondary` | `#7C2D12` | `#C2410C` |
| `accent` | `#F97316` | `#FDBA74` |
| `accent-content` | `#FFFFFF` | `#0F172A` |
| `neutral` | `#0F172A` | `#1E293B` |
| `neutral-content` | `#F8FAFC` | `#F8FAFC` |
| `base-100` (page) | `#FFFFFF` | `#0F172A` |
| `base-200` (raised) | `#F8FAFC` | `#1E293B` |
| `base-300` (hover) | `#F1F5F9` | `#334155` |
| `base-content` | `#0F172A` | `#F8FAFC` |
| `info` | `#3B82F6` | `#60A5FA` |
| `success` | `#059669` | `#34D399` |
| `warning` | `#D97706` | `#FBBF24` |
| `error` | `#DC2626` | `#FB7185` |

### 4.2 App CSS variables

| Variable | Light | Dark |
|---|---|---|
| `--brand` | `#EA580C` | `#FB923C` |
| `--brand-soft` | `rgba(234,88,12,.10)` | `rgba(251,146,60,.20)` |
| `--text-primary` | `#0F172A` | `#F8FAFC` |
| `--text-secondary` | `#334155` | `#CBD5E1` |
| `--text-muted` | `#64748B` | `#94A3B8` |
| `--premium-border` | `rgba(234,88,12,.20)` | `rgba(251,146,60,.28)` |
| `--premium-ring` (focus) | `rgba(194,65,12,.30)` | `rgba(253,186,116,.45)` |
| `--premium-shadow` | `0 0 0 1px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.04)` | `0 0 0 1px rgba(255,255,255,.05), 0 2px 8px rgba(0,0,0,.3)` |
| `--surface-bg` | `#FFFFFF` | `#1E293B` |
| `--surface-inset-bg` | `#F8FAFC` | `#0F172A` |
| `--overlay-bg` | `rgba(255,255,255,.90)` | `rgba(30,41,59,.92)` |

Sidebar variables:

| Variable | Light | Dark |
|---|---|---|
| `--sidebar-bg` | white gradient, 90% → 80% opacity | orange corner glow over `#1A2538 → #111A2B` |
| `--sidebar-border` | `rgba(234,88,12,.20)` | `rgba(251,146,60,.18)` |
| `--sidebar-shadow` | `0 20px 50px -24px rgba(15,23,42,.25), 0 4px 14px -6px rgba(15,23,42,.08)` | `0 24px 60px -20px rgba(0,0,0,.7)` |
| `--sidebar-highlight` | `inset 0 1px 0 rgba(255,255,255,.9)` | `inset 0 1px 0 rgba(255,255,255,.06)` |

### 4.3 Data colors (charts and sparklines)

| Variable | Light | Dark |
|---|---|---|
| `--data-amber` | `#D97706` | `#FBBF24` |
| `--data-blue` | `#3B82F6` | `#60A5FA` |
| `--data-pink` | `#E879F9` | `#F472B6` |
| `--data-purple` | `#8B5CF6` | `#A78BFA` |
| `--data-teal` | `#14B8A6` | `#2DD4BF` |

### 4.4 Semantic status colors

Status UI uses Tailwind palette colors (`teal`, `amber`, `rose`), mostly at 10% fill and 20% border.

| Meaning | Tone | Statuses | Pulses |
|---|---|---|---|
| In progress | brand | deploying, running, queued | yes |
| Good | teal | online, success, healthy | no |
| Attention | amber | stopped, cancelled, "secret rejected", "not published" | no |
| Bad | rose | failed, errored, unhealthy, offline, conflict | no |
| Unknown | neutral | anything else | no |

Usage thresholds for meters and rings: **below 70 teal, 70 to 90 amber, above 90 rose**. A page-wide disk banner appears above 90%.

Analytics error rate: 2% or more turns amber, 10% or more turns rose.

### 4.5 Brand gradients

| Use | Gradient |
|---|---|
| Primary button | `120deg, #9A3412, #EA580C, #F97316, #C2410C` at 300% size, animated |
| Active sidebar item | `to bottom right, orange-500 → orange-600` |
| Page header sheen | `110deg, surface → orange 10% (dark 20%) → surface` at 220% size |
| `.text-gradient` | light `#EA580C → #C2410C`, dark `#FB923C → #FDBA74` |
| Landing repo card top bar | `#9A3412 → #EA580C → #C2410C` |

### 4.6 Theming mechanics

- `data-theme="light|dark"` on `<html>`, managed by `ThemeContext`.
- First visit follows the OS preference. The choice is saved in `localStorage` as `deploy-maintainer-theme`.
- Tailwind's `dark:` variant is remapped to the `data-theme` attribute.
- Switch themes from **Settings → Appearance**, or the sun/moon button on the landing page.
- `body` fades background and text color over 300ms.

---

## 5. Typography

| Role | Font | Weights loaded |
|---|---|---|
| Headings and body | **Sora**, then system sans | 400, 500, 600, 700 |
| Code, logs, ports, SHAs, URLs, env | **JetBrains Mono**, then system mono | 500, 600 |

All headings use `letter-spacing: -0.02em`.

### Type scale in use

| Element | Classes |
|---|---|
| Landing hero H1 | `text-4xl sm:text-5xl lg:text-7xl font-extrabold leading-[1.05]` |
| Landing final CTA | `text-4xl md:text-6xl font-extrabold` |
| Landing section H2 | `text-3xl sm:text-4xl md:text-5xl font-bold` |
| Page title (PageHeader) | `text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight tracking-tight` |
| Modal title | `text-xl sm:text-2xl font-bold tracking-tight` |
| Stat tile value | `text-2xl sm:text-3xl font-bold` |
| Card / section title | `text-base font-semibold` |
| Body | `text-sm`, secondary or primary color |
| Hint / meta | `text-xs`, muted |
| Field label | `text-[11px] font-semibold uppercase tracking-wider`, muted |
| Micro label (stat, nav group) | `text-[10px] font-semibold uppercase`, tracking `wider` or `0.14em` |
| `.label-eyebrow` (landing) | 11px, 700, uppercase, `0.16em`, brand |
| Logs | `font-mono text-[12px] leading-relaxed` (11px in compact previews) |

The wordmark is "**Deploy** Maintainer", with "Maintainer" in light weight and brand color.

---

## 6. Spacing, shape, elevation, icons

### Spacing

| Context | Value |
|---|---|
| Between page blocks | `space-y-6` |
| Card grid gap | `gap-4` |
| Card padding | `p-5 sm:p-6` |
| Form field stack | `space-y-4`, label to field `space-y-1.5` |
| Dense lists | `space-y-2` |
| Page container | `max-w-6xl`, `px-4 sm:px-6 lg:px-8`, `py-6 lg:py-8` |
| Landing sections | `py-20` to `py-28` |

### Corner radius

| Radius | Used on |
|---|---|
| `rounded-full` | pills, tabs, filter chips, meters, toggles |
| `rounded-lg` | small icon buttons |
| `rounded-xl` | inset rows, menu items, secondary icon buttons |
| `0.9rem` | all `.btn-base` buttons, toasts |
| `rounded-2xl` | cards, inputs, callouts, log panes |
| `rounded-3xl` | sidebar, desktop modals, large landing cards |
| `28px` top | mobile bottom sheet |

### Elevation

| Level | Treatment |
|---|---|
| 0 Inset | border only (`.surface-inset`) |
| 1 Resting | `--premium-shadow` (`.surface`) |
| 2 Hover | lift 2px + `shadow-lifted` `0 4px 16px rgba(15,23,42,.10)` |
| 3 Floating | `.surface-overlay` with 6px blur |
| 4 Modal | `0 25px 60px -15px rgba(15,23,42,.25)` over a blurred scrim |

### Z-index

| Layer | z |
|---|---|
| Background orbs | 0 |
| Page content | 10 |
| Desktop sidebar | 20 |
| Mobile top bar, dropdown menus | 30 |
| Mobile drawer, landing navbar | 40 |
| Modal | 9999 |

### Icons

lucide-react. Sizes: `h-3`/`h-3.5` inline, `h-4` in buttons and fields, `h-4.5` in nav, `h-5` in header badges, `h-6` in empty states.

The **icon badge** recurs everywhere: a rounded square (`h-10` to `h-12`, `rounded-2xl`) with a `--brand-soft` fill and a brand icon.

Recurring meanings: `Rocket` deploy, `LayoutGrid` apps, `PlusCircle` new, `Plug` ports, `BarChart3` analytics, `Server` server or backend, `Globe` website, `Layers` all servers, `RotateCcw` rollback, `Trash2` delete.

---

## 7. Backgrounds and surfaces

### Page background (fixed attachment)

```css
/* light */
radial-gradient(circle at 8% 0%,  rgba(30,27,75,.08),  transparent 38%),
radial-gradient(circle at 96% 0%, rgba(194,65,12,.08), transparent 34%),
linear-gradient(180deg, #fff 0%, #f8fafc 52%, #f1f5f9 100%);

/* dark */
radial-gradient(circle at 8% 0%,  rgba(251,146,60,.20), transparent 38%),
radial-gradient(circle at 96% 0%, rgba(56,189,248,.12), transparent 34%),
linear-gradient(180deg, #020617 0%, #0f172a 50%, #1e293b 100%);
```

`AppShell` adds three blurred orbs (primary, accent, secondary at 10%) that drift slowly. They are decorative and ignore pointer events.

### Surface classes

| Class | Fill | Border | Extra | Use |
|---|---|---|---|---|
| `.surface` | `--surface-bg` | premium | resting shadow | cards |
| `.surface-inset` | `--surface-inset-bg` | premium | none | rows and nested panels |
| `.surface-overlay` | `--overlay-bg` | premium | shadow, `blur(6px)` | modals, mobile top bar, menus, tooltips |
| `.surface-sidebar` | `--sidebar-bg` | sidebar | highlight + deep shadow, `blur(20px)` | sidebar and drawer |
| `.surface-interactive` | | | 2px hover lift | clickable cards |

They sit in `@layer components`, so Tailwind utilities can override them.

### Scrollbars

Thin everywhere. Slate gradient thumb with pill shape, 10px in WebKit, dark track in dark mode.

---

## 8. Layout shell

### Desktop (1024px and up)

```
┌────────────────────────────────────────────────────────────┐
│ ╭──────────╮   [ disk warning banner, only if > 90% ]      │
│ │ Logo   ⇤ │                                               │
│ │ Server ▾ │   ┌─ PageHeader ───────────────── actions ─┐  │
│ │ PROJECTS │   │ ▌[icon] EYEBROW / Title / subtitle     │  │
│ │  Apps    │   └────────────────────────────────────────┘  │
│ │  New app │                                               │
│ │  Deploys │   ┌─ content cards ───────────────────────┐   │
│ │ THIS SRV │   │                                       │   │
│ │  ...     │   └───────────────────────────────────────┘   │
│ │ WORKSPACE│            max-width 72rem, centered          │
│ ╰──────────╯                                               │
└────────────────────────────────────────────────────────────┘
```

### Sidebar

| Property | Expanded | Collapsed |
|---|---|---|
| Width | `w-72` (18rem) | `w-20` (5rem) |
| Content left padding | `19.5rem` | `7rem` |
| Position | fixed, 1rem inset from top, bottom and left | same |
| Nav items | icon + label + description | 44px icon square, tooltip with both |
| Server switcher | `SelectSheet` with status dots | server icon button to `/dashboard` |
| Group headings | uppercase micro label | short divider line |

- State persists in `localStorage` as `dm_sidebar_collapsed`.
- Active item: orange gradient, white text, soft orange glow.
- A pulsing dot on **Deployments** means a deploy is running (hidden when collapsed).
- Server groups appear only inside a server. The Workspace group is always pinned to the bottom.

| Group | Item | Description shown |
|---|---|---|
| Projects | Apps | Everything deployed here |
| Projects | New app | Deploy a GitHub repo |
| Projects | Deployments | Each deploy run and its logs |
| This server | Ports & routes | Port and URL path per app |
| This server | Analytics | Traffic per app |
| This server | Resources | CPU, memory and disk |
| This server | Server settings | Connection, backup, cleanup |
| Workspace | All servers | Switch or add servers |
| Workspace | Settings | Theme, password, log out |

### Mobile (below 1024px)

- Sticky blurred top bar: menu button, logo and wordmark, current server name chip.
- Drawer from the left (`w-72`, max 85vw), spring animation, blurred black scrim.
- Close with the X, a scrim tap, a left swipe, or by picking an item.
- Body scroll is locked while open.

---

## 9. Component library

All in `web/src/components/ui/`.

### Button

| Variant | Look | Use |
|---|---|---|
| `primary` (default) | animated orange gradient, white text, inset highlight | the main action |
| `ghost` | surface fill with premium border | secondary actions |
| `danger` | solid `error` | destructive or stop |

| Size | Min height | Padding |
|---|---|---|
| `sm` | 44px | `px-3.5 py-1.5 text-sm` |
| `md` (default) | 44px | `px-5 py-2.5`, `text-sm sm:text-base` |
| `lg` | 48px | `px-6 py-3 text-base` |
| `icon` | 44 × 44px | `p-2.5` |

States: hover lifts 1px (primary also speeds its gradient from 2.2s to 1.2s), active scales to 0.98, disabled is 50% opacity, `loading` shows a spinner and disables the button. Icons are `h-4 w-4` before the label.

### GlassCard

The standard card. The name is historical: there is no glassmorphism.

| Variant | Maps to |
|---|---|
| `strong` | `.surface-overlay rounded-2xl` |
| `mid` (default) | `.surface rounded-2xl` |
| `light` | `.surface-inset rounded-xl` |

Fades in and rises 8px over 250ms. With `interactive`, hover lifts and tap scales to 0.99.

### PageHeader

Props: `icon`, `eyebrow`, `title`, `actions`, `children` (subtitle). A card with the drifting orange sheen, a 4px brand stripe on the left, an icon badge, an eyebrow pill and an `h1`. Actions wrap below the title on phones.

Eyebrows in use: Dashboard, Projects, Deploy, App, History, Deployment, This server.

### Input and Textarea

- `.field-base`, `rounded-2xl`, min 44px, uppercase micro label.
- Focus: orange border plus a 3px soft ring.
- Optional leading icon. Password fields get a show/hide eye.
- `hint` shows in muted text and is replaced by `error` in rose with a rose ring.
- Textarea is monospace.

### SelectSheet

Replaces native selects. A field-like button with a caret opens a small modal list. Optional search box. The selected option gets a `--brand-soft` fill.

### Modal

| Aspect | Behaviour |
|---|---|
| Sizes | `sm` `md` (default) `lg` `xl` |
| Desktop | centered, `rounded-3xl`, max 85vh |
| Mobile (<640px) | bottom sheet, grab handle, drag down to close, max 90dvh |
| Structure | fixed header with close button, scrolling body, fixed footer |
| Footer | right aligned on desktop, stacked with primary on top on mobile, safe-area padding |
| Motion | spring (damping 30, stiffness 320) plus one shimmer sweep |
| Dismiss | Escape, scrim click, X |
| Focus | first focusable element is focused, body scroll locked |

Portal rendered to `document.body`.

### ConfirmDialog

A small modal with Cancel and a confirm button (`tone`, default `danger`). When `confirmText` is set, the user must type it exactly before confirm is enabled.

### Tabs

Pill segmented control inside an inset track. The active tab is solid brand with white text. Min height 38px.

### Toggle

48 × 28px switch with `role="switch"`. Brand when on. Optional label.

### StatusPill

Rounded pill with a 6px dot and a tone (`brand`, `teal`, `amber`, `rose`, `neutral`). `statusTone(status)` maps a status string to tone and pulse.

### EmptyState

Inset panel, centered: icon badge, title, short description, optional action.

### Loader

Spinning ring with a glowing center dot, a soft brand halo, a label and three bouncing dots.

### Meter and Ring

- **Meter:** 8px bar with label and percentage. Fills over 1.2s.
- **Ring:** SVG circle (160px default, 135px on Resources) with a large percentage in the center.

### Sparkline

A bare SVG polyline, 1.75px stroke. Renders empty space with fewer than two points.

### Reveal

Scroll reveal used on the landing page: fade and 28px rise over 550ms when 15% visible, with optional delay.

### Logo

`/logo.png`, `object-contain`, not draggable. Favicon and touch icon are in `web/public/`.

### Toasts

Bottom center. Blurred overlay fill, premium border, lifted shadow, `0.9rem` radius. Success icon is brand colored, error icon is `#DC2626`. Deploy toasts include a **View log** link and finished ones stay 6 seconds.

---

## 10. Feature components

| Component | What it is | UX detail |
|---|---|---|
| `ActivityPanel` | running and recent deploys | live cards show the last 8 log lines, polled every 2.5s. Three most recent finished runs below |
| `ServerHealthCard` | CPU, RAM, disk meters | whole card links to Resources. Hidden until data arrives |
| `DiskBanner` | rose warning strip | shown above 90% disk |
| `DeploymentRow` | one run | status pill, number, tags (rollback, previous restored, auto-rollback), branch, mode, SHA, duration, age |
| `StepTimeline` | vertical pipeline | numbered dots become spinner, check, cross or dash. Click a step to filter logs, click again to clear |
| `LogViewer` | log console | step filter chips, auto-scroll toggle (pauses when you scroll up), copy, download, last 3,000 lines rendered, stderr rose, commands brand, ANSI stripped, box-drawn tables don't wrap |
| `LogExport` | time range export | presets (hour, 24h, 7 days, everything), from/to pickers, Both/Output/Errors |
| `CommitHistory` | commits against what is live | "newer", "Deployed" (teal, Live badge) and "older" dividers, warning on force-push |
| `AddServerDialog` | wizard | Details → Configure → Verify with numbered step indicator. Generates ID and secret, copy snippet, retry on failure. Rotate mode skips Details |
| `DeployDialog` | deploy options | branch, Update or Fresh choice cards, Force deploy checkbox, list of steps that will run |
| `DuplicateDialog` | clone an app | name with slug preview, branch, port, Node version, copy env and deploy toggles |
| `EnvEditor` | key/value editor | masked values, search above 4 rows, duplicate key errors, copy and paste `.env`, pasting `KEY=value` into a key box splits into rows |
| `StepsEditor` | pipeline editor | toggle steps, locked steps say "Always runs", custom steps reorder with arrows, health check shows a copyable AI prompt, export JSON |
| `RepoPicker` | searchable repo list | 250ms debounce, refresh button, lock icon for private |
| `BranchPicker` | branch select | prefers `main`, then `master`. Search above 8 branches |
| `RootDirPicker` | folder browser | breadcrumbs, badges for `package.json` and `index.html` |
| `NodeVersionPicker` | version field | auto-detects and shows the source, chips for installed versions, never overwrites a manual edit |
| `OccupiedPortsModal` | port helper | teal suggested free ports, occupied list with conflicts, one click to fill |
| `ErrorBoundary` | crash card | message, reload, go home. Clears on navigation |
| `ConnectionLost` | backend down | amber icon, Try again, About link. Shown instead of bouncing to login |

### Analytics components

- Controls: time range (1h, 24h, 7d, 30d) and an app multi-select where empty means all.
- Summary tiles: total requests, busiest app, error rate.
- **Requests by app:** horizontal bars, leader in brand, others muted.
- **Status mix:** single stacked pill bar plus legend. 2xx teal, 3xx blue, 4xx amber, 5xx `#F43F5E`.
- **Requests over time:** full-width lines, top 8 apps. Color order: brand, teal, blue, purple, amber, pink.
- **Busiest hours:** vertical bars in local time with the peak highlighted.
- Shared look: no tick lines, 11px muted ticks, dashed horizontal grid, custom overlay tooltip, chart animation off, grid dims to 60% while reloading.

---

## 11. Page by page

### 11.1 Landing (`/`, `/about`)

| # | Section | Design |
|---|---|---|
| 1 | Navbar | fixed, transparent, turns into an overlay after 40px scroll. Anchor links, theme toggle, "Open dashboard", mobile dropdown |
| 2 | Hero | two columns. Badge, huge headline with gradient text, two CTAs, three checks. Right: tilted 3D browser mock that autoplays a deploy, with floating success and rollback cards. Orbs and a 32px dot grid behind |
| 3 | Stack strip | endless marquee of tech pills, pauses on hover, edge fades |
| 4 | Problems | three cards with a brand left border |
| 5 | Features | four alternating text and interactive mock rows (servers, pipeline, live logs, rollback), then eight small cards |
| 6 | How it works | four numbered gradient circles on a vertical line |
| 7 | Architecture | Browser → Control plane → Agents diagram |
| 8 | Stats | dark `neutral` band, four large figures |
| 9 | Open source | repo card with live GitHub stars and forks, folder tiles, copyable clone command |
| 10 | Developer | avatar card with a gradient initials fallback |
| 11 | FAQ | sticky heading left, accordion right, one open at a time |
| 12 | Final CTA | centered headline over a large orb |
| 13 | Footer | dark, four columns |

Sections alternate transparent and `base-200` to separate them. "Open dashboard" goes to `/dashboard` when signed in, otherwise `/login`.

### 11.2 Login

Centered `strong` card (`max-w-sm`): large logo, wordmark, email and password with icons, full-width large button, link to About. Errors show under the password field and as a toast. Supports a `?next=` return path.

### 11.3 Servers (`/dashboard`)

- Header with **Add Server**.
- Two-column card grid. The whole card is a link.
- Card: name, mono URL, status pill, kebab menu (Rename, Edit URL, Rotate secret, Remove), three stats (Version, Host, Last seen), then app count and CPU/RAM/Disk meters when online.
- Offline and rejected-secret cards explain what to do.
- Refresh every 15s, summaries every 30s, only while the tab is visible.
- Remove requires typing the server name and states that nothing changes on the box.

### 11.4 Apps (`/s/:id`)

- Header with **New App**.
- Activity panel and server health side by side.
- App grid: 1 → 2 → 3 columns.
- Card: name, type line, status and health pills, repo with branch chip, mono URL, last deployed, footer with **Deploy**, **Visit** (static sites only) and a "Details" cue.

### 11.5 New app

A single scrolling form of numbered section cards:

1. Repository
2. Branch
3. Root directory
4. Project type (detection banner plus four preset cards: Node, TypeScript, Frontend, Static HTML)
5. Name and port
6. Node version (hidden for static HTML)
7. Environment variables (hidden for static HTML)
8. Deploy steps

Smart defaults: name derived from repo and branch or folder, port and steps fetched after 350ms, type pre-selected from detection unless the user chose, a warning if the choice differs. Footer: **Create** (ghost) and **Create & Deploy** (primary). Server validation errors map back to fields.

### 11.6 App detail

- Header: status and health pills, `repo @ branch`, actions Deploy, Restart, Stop, Duplicate, Delete.
- Amber banner when newer commits exist, with **Deploy latest**.
- Tabs (stored in `?tab=`): Overview, Environment, Steps, Deployments, Commits, Runtime logs (hidden for static).
- Overview is a 1 → 2 → 3 column grid of label/value fields, with inline root directory edit and staged deploy toggle.
- Env and Steps have a save button that enables only when changed.
- Runtime logs show newest first, with Output and Errors streams and export.
- Delete requires typing the app name and lists exactly what is removed.

### 11.7 Deployments

Four filters (App, Status, Branch, Mode) inline on desktop, inside a "Filters (n)" modal on phones. List of rows, 25 per page, **Load more**.

### 11.8 Deployment detail

- Header `app #n`, status pill, branch, mode, Node. Actions: Stop (while running), Rollback to this (on success), View app.
- Notices: auto-rollback triggered (amber), is an auto-rollback (amber), previous version restored (teal), failure reason (rose).
- Metadata row: commit, previous → new, started, duration.
- Two columns: 280px step timeline, flexible log viewer. Stacks below 1024px.
- Live over Server-Sent Events with backoff reconnect (up to 8s) and per-frame batching.

### 11.9 Ports & routes

A table in a flush card. Columns: Port, App, Public URL path, Process, Last deploy. The first row is the dashboard itself, tinted and tagged "this dashboard". Conflicts show a rose pill and reason. Rows become cards on phones. Polls every 10s.

### 11.10 Analytics

Header, warnings, controls, three tiles, then a two-column chart grid. Distinct states for loading, error with retry, disabled, logging not set up (copyable command and enable button), and no traffic. Polls every 60s.

### 11.11 Resources

Six info chips, three ring cards (CPU, RAM, Disk) each with a detail chip and sparkline, a disks card with meters, and a sortable apps table (Memory or Folder size) that becomes cards on phones.

### 11.12 Server settings

- **GitHub & server info:** read-only token owner, rate limit, scopes, apps directory, Nginx state, domain.
- **Backup:** export (app toggles and passphrase of 8+ characters) and import (file drop-style button, preview with conflict pills, Create or Skip per app, rename, deploy after).

### 11.13 Account settings

Two columns: Appearance (Light/Dark radio cards) plus About and Log out rows on the left, Change password (12+ characters) on the right.

### 11.14 Fallback screens

Not found, server not found, couldn't load server, connection lost and crash screens all share one pattern: centered card, icon badge, title, one sentence, one or two actions.

---

## 12. Motion

### Easing

| Name | Curve |
|---|---|
| Spring (standard) | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Exit | `cubic-bezier(0.55, 0, 1, 0.45)` |
| Meters and rings | `cubic-bezier(0.4, 0, 0.2, 1)` |

`.ui-transition` animates color, background, border, opacity, shadow and transform over 200ms.

### In use

| Motion | Timing |
|---|---|
| `.animate-fade-in-up` (page content, headers) | 480ms |
| GlassCard entrance | 250ms ease-out |
| Button hover lift | 220ms |
| Card hover lift | 220ms |
| `.animate-dropdown-in` (landing mobile menu) | 180ms |
| `.animate-row-in` (mock log lines) | 320ms |
| Modal and drawer spring | damping 30, stiffness 320 |
| `.animate-modal-shimmer` | 900ms after 200ms |
| Primary button gradient | 2.2s loop, 1.2s on hover |
| Page header sheen | 8s loop |
| Orbs 1 / 2 / 3 | 18s / 23s / 28s |
| `.animate-marquee` | 32s |
| `.animate-sway` | 4s |
| Meter and ring fill | 1.2s |
| `.reveal` | 550ms |
| Sidebar collapse | 300ms |

### Defined in `index.css` but not used by any component

`animate-fade-in`, `animate-fade-in-up-1…4`, `animate-slide-in-left`, `animate-scale-in`, `animate-modal-in`, `animate-sheet-up`, `drawer-panel-*`, `drawer-backdrop-*`, `animate-shimmer`, `animate-blobsq-morph`, `animate-blueprint-pulse`, `animate-loader-orb-pulse`.

---

## 13. UX patterns

### Feedback

| Situation | Pattern |
|---|---|
| Action in flight | button spinner, disabled |
| Success | toast |
| Action failure | toast or inline rose text near the form |
| Field problem | inline error under the field |
| Page loading | `Loader` with a specific label |
| Nothing yet | `EmptyState` with the next action |
| Transient poll failure | keep the last good data silently |
| Copy | toast, or the icon turns into a check for 1.5s |

### Callout boxes

Rounded 2xl, small icon, short text:

| Tone | Style | Use |
|---|---|---|
| Info | `bg-[var(--brand-soft)]` | tips, detection results |
| Warning | amber 10% with amber border | attention needed |
| Error | rose 10% with rose border | failures |
| Success | teal 10% with teal border | completed or recovered |

### Choice controls

| Choice | Control |
|---|---|
| Few options with explanations | selectable cards (brand border and soft fill) |
| Long list | SelectSheet or searchable list |
| Short set of views | Tabs |
| Quick values | pill chips |
| On/off | Toggle |

### Live data refresh

| Data | Interval |
|---|---|
| Active deployments | 3s |
| Live log preview | 2.5s |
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
| `deploy-maintainer-theme` | theme |
| `dm_sidebar_collapsed` | sidebar state |
| `dm:signed-in` | signed-in hint |
| `mockApi` | development mock API (dev builds only) |

---

## 14. Responsive behaviour

| Breakpoint | Changes |
|---|---|
| below 640px | modals become bottom sheets, filters move into a modal, tables become cards, buttons stack |
| `sm` 640px | multi-column forms, table layouts, row headers |
| below 768px | form controls forced to 16px to prevent iOS zoom |
| `md` 768px | landing nav links, multi-column landing sections |
| `lg` 1024px | sidebar replaces top bar and drawer, two-column grids |
| `xl` 1280px | three-column app grid |

Also: `min-h-dvh`, `viewport-fit=cover`, safe-area padding in modal footers, horizontal overflow hidden, long repo names and URLs wrap instead of clipping.

---

## 15. Accessibility

**In place**

- Global `:focus-visible` outline in the brand ring color.
- Switches, tabs, radios, checkboxes and the kebab menu carry ARIA roles and state.
- Modals use `role="dialog"`, `aria-modal`, Escape to close.
- Icon-only buttons mostly have `aria-label` or `title`.
- Decorative orbs are non-interactive.
- `prefers-reduced-motion` disables the looping CSS animations and the scroll reveal.
- Status is shown with text as well as color.

**Gaps**

- Modals set initial focus but do not trap it or restore it on close.
- The mobile drawer has no dialog role and no Escape handling.
- Reduced motion does not cover framer-motion, `animate-fade-in-up`, `animate-spin`, `animate-bounce` or `animate-pulse`.
- Tabs and the kebab menu have no arrow key navigation.
- Some controls are 32 to 40px, under the 44px target.
- White text on the primary orange is roughly 3.6:1 in light (`#EA580C`) and 2.3:1 in dark (`#FB923C`). Both are below the 4.5:1 needed for normal-size text.

---

## 16. Known gaps and inconsistencies

| Item | Detail |
|---|---|
| `style.md` brand rule | Rules summary says primary is violet `#6D28D9` / `#8B5CF6`. The code is orange |
| `style.md` ring and background | It lists indigo values for `--premium-ring` and the light background. The code uses orange `rgba(194,65,12,…)` |
| Leftover violet | `.btn-primary-cta` drop shadow is `rgba(76,29,149,.28)`. Unused pulse keyframes are violet too |
| `custom-scrollbar` | Used in many components but not defined. Scrollbars look right only because of the global rules |
| Unused CSS | See section 12 |
| Two green families | DaisyUI `success`, Tailwind `teal` and `emerald` are all used for "good" |
| Two error families | `error` for danger buttons, Tailwind `rose` elsewhere |
| Hardcoded orange | Sidebar active gradient, field focus ring and several gradients bypass `--brand` |
| Hand-built buttons | Landing, ErrorBoundary and ConnectionLost apply `.btn-base` classes directly instead of `Button` |
| Nested interactive | Several places wrap `Button` inside `Link`, which nests a button in an anchor |

---

## 17. Checklist for building a new screen

1. Start with `PageHeader` (icon, eyebrow, title, one-sentence subtitle).
2. Stack blocks with `space-y-6` and group content in `GlassCard`.
3. Use `.surface-inset` for rows inside cards.
4. One primary button per view area. Everything else is `ghost`. Use `danger` for destructive actions.
5. Use `Input`, `SelectSheet`, `Toggle` and `Tabs` instead of native controls.
6. Colors come from variables (`--brand`, `--text-*`, `--premium-border`). Check both themes.
7. Show statuses with `StatusPill` and `statusTone()`.
8. Handle loading (`Loader`), empty (`EmptyState`), error with retry, and success (toast).
9. Confirm destructive actions with `ConfirmDialog`, with typed confirmation for irreversible ones.
10. Design mobile first: tables become cards, targets are 44px or more.
11. Add any new looping animation to the reduced-motion block.
12. Verify with `npm run build` and code review.
