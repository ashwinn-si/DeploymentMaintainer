# UI refresh plan: "Monochrome + color"

Branch `ui/minimal-refresh`, worktree `../deployment_maintainer-ui`, cut from `master` (d6acbc7).

The user picked mockup **A (Monochrome, with color)** from the design canvas. This plan turns the whole web dashboard into that style. Current design for reference: `docs/ui-ux-design.md`.

## Goal

Replace the current "rounded cards, gradients, glow, floating orbs" look with a calm, professional, Vercel-like UI: white and near-black, thin borders, small radii, one deep-orange accent, and color used for meaning (status, metrics, small accents). Keep every feature and every behaviour. This is a visual and layout change only.

## Non-goals

- No API, server, control-plane or data changes. Do not touch `server/` or `control/`.
- No new features, no removed features, no renamed routes.
- No new npm dependencies.
- No browser previews. Verify with `npm run build` and code review (project rule).

---

## 1. Design tokens (the source of truth)

### Light theme

| Token | Value | Use |
|---|---|---|
| page background | `#FAFAFA` | `body` |
| surface | `#FFFFFF` | cards, header, tables, modals |
| surface-subtle | `#FAFAFA` | table header rows, inset areas, inputs |
| border | `#EAEAEA` | every card, input, divider |
| border-strong | `#D4D4D4` | hover border, separators like `/` |
| row divider | `#F0F0F0` | between table rows |
| text | `#0A0A0A` | headings, body |
| text-secondary | `#404040` | secondary body |
| text-muted | `#666666` | labels, meta (5.7:1 on white, passes) |
| accent | `#C2410C` | primary buttons, active tab underline, logo, links (white text on it is 5.2:1) |
| accent-hover | `#9A3412` | primary button hover |
| accent-soft | `#C2410C14` (8% alpha) | branch chips, avatar, selected rows |

### Dark theme

| Token | Value |
|---|---|
| page background | `#0A0A0A` |
| surface | `#111111` |
| surface-subtle | `#171717` |
| border | `#262626` |
| border-strong | `#404040` |
| row divider | `#1F1F1F` |
| text | `#EDEDED` |
| text-secondary | `#D4D4D4` |
| text-muted | `#A1A1A1` |
| accent | `#F97316`, text on accent buttons `#0A0A0A` |
| accent-hover | `#FB923C` |
| accent-soft | `#F9731626` |

### Semantic colors (light / dark)

| Meaning | Pill background | Pill text + dot |
|---|---|---|
| success / online / healthy | `#ECFDF3` / `#052E16` | `#15803D` / `#4ADE80` |
| in progress / deploying / running / queued | `#EFF6FF` / `#172554` | `#1D4ED8` / `#60A5FA` |
| warning / stopped / cancelled | `#FFFBEB` / `#451A03` | `#B45309` / `#FBBF24` |
| error / failed / unhealthy / offline | `#FEF2F2` / `#450A0A` | `#B91C1C` / `#F87171` |
| neutral | `#F5F5F5` / `#262626` | `#525252` / `#A3A3A3` |

Note "in progress" changes from orange to **blue**, so orange means "brand / action" and blue means "running".

### Metric colors (meters, sparklines, chart series)

CPU `#14B8A6` (teal), Memory `#6366F1` (indigo), Disk `#F59E0B` (amber). Meters switch to error red above 90%. Chart series order: accent, teal, indigo, violet `#8B5CF6`, amber, pink `#EC4899`.

### Icon tiles and avatars

Small 32×32 rounded-8 tiles with a soft tint and strong foreground. Used on stat cards and as app letter avatars. Cycle: orange `#FFF7ED/#C2410C`, indigo `#EEF2FF/#4338CA`, teal `#F0FDFA/#0F766E`, fuchsia `#FDF4FF/#A21CAF`, blue `#EFF6FF/#1D4ED8`. In dark mode use the foreground at 15% alpha as background and a lighter foreground.

### Typography

- **Inter** (400, 500, 600, 700) for everything; **JetBrains Mono** (400, 500) for code, URLs, SHAs, ports, logs. Drop Sora.
- Base size 14px. Page title 28px / 600 / `-0.03em`. Section title 16px / 600. Card label 13px muted. Stat value 24px / 600 / `-0.02em`. Meta 12px muted.
- No uppercase tracking labels except table headers (12px, normal case, muted). Field labels become 13px / 500, normal case.

### Shape, elevation, motion

- Radius: 6px buttons, inputs, chips; 8px cards, tables, menus; 12px modals; pills fully round.
- No shadows on cards. Floating layers (menus, modals, toasts, tooltips) use `0 8px 30px rgba(0,0,0,0.08)` (dark: `rgba(0,0,0,0.5)`) plus a border.
- No gradients anywhere in the dashboard (no animated primary button, no header sheen, no page radial background, no orbs, no glows).
- Motion: 150ms color/border/background transitions only. Modals fade + 4px rise (150ms). Remove entrance animations on page content and cards. Keep spinners. Keep the deploying pulse dot. Everything respects `prefers-reduced-motion`.

### Buttons

| Variant | Light | Dark |
|---|---|---|
| primary | accent bg, white text, hover accent-hover | accent bg, `#0A0A0A` text |
| ghost (secondary) | white bg, border, text; hover bg `#FAFAFA`, border-strong | surface bg, border |
| danger | `#DC2626` bg, white text | `#EF4444` bg, white text |

Heights: sm 32px, md 36px, lg 40px, icon 36×36. Radius 6px. 500 weight. Mobile touch targets: keep at least 40px on `< 640px` via a media query (`min-height: 40px`).

### Inputs

36px tall, 6px radius, surface-subtle background, border; focus: border accent + `0 0 0 3px accent-soft`. Labels 13px / 500 above.

---

## 2. Layout: replace sidebar with a top header + tab bar

Mirror the mockup:

```
┌──────────────────────────────────────────────────────────────┐
│ ■ Deploy Maintainer  /  prod-ec2 ▾  ● online      [AS ▾]    │  56px, surface, bottom border
│ Apps  Deployments•  Ports & routes  Analytics  Resources  Settings │  tab bar, active = 2px accent underline
├──────────────────────────────────────────────────────────────┤
│ [disk banner if > 90%]                                       │
│  Apps                                     [Import] [+ New app]│  page header: title + subtitle + actions
│  ...content, max-width 1200px, padding 32px 24px...          │
└──────────────────────────────────────────────────────────────┘
```

- **Header row:** logo square (accent) + "Deploy Maintainer" (links to `/dashboard`), a `/` separator, the **server switcher** (button showing current server name + caret, opens the existing `SelectSheet`-style list with status dots and "All servers"), and the server status pill. Right side: account menu button (initials avatar on accent-soft) with a dropdown: Settings, All servers, theme toggle (Light / Dark), Log out.
- **Tab bar** (inside a server): Apps, Deployments (blue pulse dot when a deploy is active), Ports & routes, Analytics, Resources, Server settings. `New app` is not a tab; it is the primary action on Apps.
- **Outside a server** (`/dashboard`, `/settings`): no server switcher; tabs are Servers and Settings.
- Tab bar scrolls horizontally on narrow screens (`overflow-x: auto`, no wrap). No mobile drawer any more; delete the sidebar collapse logic and `dm_sidebar_collapsed`.
- Sticky header (`position: sticky; top: 0; z-index: 30`).
- Content container: `max-width: 1200px; margin: 0 auto; padding: 32px 24px` (16px side padding below 640px).

Files: rewrite `components/layout/AppShell.jsx`; replace `Sidebar.jsx` and `Navbar.jsx` with `Header.jsx` (+ small `AccountMenu`, `ServerSwitcher` inside it or in their own files). `ThemeToggle.jsx` stays for the landing page. Keep `outletContext`, `deploying` prop and `DiskBanner` behaviour.

---

## 3. Component changes (`web/src/components/ui/`)

| Component | Change |
|---|---|
| `index.css` | Rewrite tokens as CSS variables for both themes (section 1). Keep DaisyUI themes but map them to the new values. Remove `--page-bg` gradients, orb/shimmer/blob/blueprint/marquee-unused keyframes from the dashboard set, `.btn-primary-cta` gradient, `.app-surface-header`. Replace `.surface*` with `.card` (surface, border, 8px), `.card-subtle`, `.overlay` (floating). Keep the old class names as aliases only if that keeps the diff smaller, but they must render the new look. Define `.custom-scrollbar` (it is used but was never defined). Keep landing-page utilities (`.reveal`, `.text-gradient`, `.animate-marquee`, `.animate-sway`, `.label-eyebrow`) working. Fonts: Inter + JetBrains Mono. |
| `Button` | Variants and sizes per section 1. Remove lift/scale. Keep `loading` spinner and API. |
| `GlassCard` | Keep the component name and props (many imports). Render the new card: `variant="mid"` card, `light` subtle card, `strong` overlay card. Remove framer-motion entrance. `interactive` = border-strong + bg subtle on hover, no lift. Padding 20px. |
| `PageHeader` | No card, no stripe, no icon badge, no eyebrow pill. Just `h1` (28px) + optional subtitle (muted) on the left, actions on the right, wraps on mobile. Keep props (`icon`, `eyebrow` accepted but `icon`/`eyebrow` may render a small muted breadcrumb-style eyebrow above the title, e.g. "prod-ec2"; do not render the icon). |
| `Input`, `Textarea`, `SelectSheet` | 36px, 6px radius, new focus ring, normal-case 13px labels. Keep password reveal, hints, errors (error text `#B91C1C`, border red). |
| `Modal` | 12px radius, overlay shadow, no shimmer, header/footer separated by a border, title 16px / 600. Keep mobile bottom sheet and drag-to-close, Escape, focus. Add a simple focus trap and restore focus on close. |
| `ConfirmDialog` | Inherits. |
| `Tabs` | Underline tabs (text muted, active text + 2px accent underline) for page-level tabs (AppDetail). Add a `variant="segmented"` for small toggles (log stream, export stream): subtle bg track, active = surface + border. Keep API; default variant `underline`. |
| `Toggle` | 36×20, accent when on. |
| `StatusPill` | Soft pill with dot, semantic colors from section 1. `statusTone()`: deploying/running/queued → `info` (blue, pulse); online/success/healthy → `success`; stopped/cancelled → `warning`; failed/errored/unhealthy/offline → `danger`. Keep accepting old tone names (`brand`→info, `teal`→success, `amber`→warning, `rose`→danger, `neutral`). |
| `EmptyState` | Dashed border card, small muted icon tile, title, text, action. |
| `Loader` | Small 20px spinner (accent top border) + muted label. No halo, no bouncing dots. |
| `Meter` / `Ring` | 6px bar. Accept an optional `color` prop (default metric color by label: CPU teal, RAM/Memory indigo, Disk amber); above 90% use error red. Ring: same colors, thinner stroke (8). |
| `Sparkline` | Unchanged API; default color teal. |
| New `IconTile` | 32×32 tinted tile with an icon or letter; `tone` from the avatar cycle. Used by stat cards and app avatars. |
| New `StatCard` | Card with IconTile, label, value, sub-line (sub-line can be success/danger/muted colored). |
| Toaster (`main.jsx`) | Surface bg, border, overlay shadow, 8px radius, 14px text; success icon `#15803D`, error `#B91C1C`. |

---

## 4. Page changes

| Page | Change |
|---|---|
| **Apps** | Header: "Apps" + subtitle, actions `Import` (ghost, links to Server settings backup) and `+ New app` (primary). Row of 4 `StatCard`s: Apps (count, "N healthy"), Deploys today (from deployments list, "N failed" red if >0), Active deploys or Requests if cheap to get (use what `ActivityPanel`/existing APIs already load; no new endpoints; if a number is not available show a sensible existing one such as "Last deploy" time), Server uptime (from `useSystemStats`). Then a two-column area: left = **apps table** (columns Name [letter avatar + name + mono URL], Source [repo + accent-soft branch chip + SHA], Status [pill + health pill], Last deploy, Deploy button), rows link to the app; on `< 640px` rows become stacked cards. Right column (280px) = Recent activity (colored dots with soft ring, live deploy rows keep their log preview) and Server meters card. Keep all current behaviour (deploy toast with View log, Visit link for static sites). |
| **Servers** (`/dashboard`) | Table or 2-column cards in the new card style; status pill, mono URL, kebab menu as an overlay menu, meters with metric colors. |
| **NewApp** | Numbered sections become plain cards with a small numbered circle (accent-soft). Preset choice cards: border, selected = accent border + accent-soft bg. |
| **AppDetail** | Header: title + pills + `repo @ branch` subtitle. Underline tabs. Overview fields as a definition grid (13px muted labels). Runtime logs pane: dark code block style (see logs). |
| **Deployments** | Filters in a row of inputs; list becomes a table-like list (status pill, `#n`, app, branch chip, mode, SHA, duration, age). |
| **DeploymentDetail** | Metadata row as small stat strip. Notices as soft semantic banners. Step timeline: dots use semantic colors (running = blue). |
| **Logs** (`LogViewer`, runtime logs, activity preview) | Code panel: light `#FAFAFA` bg with border in light mode, `#0A0A0A` in dark; 12px mono; stderr red, commands accent, info muted. Step filter chips = segmented style. |
| **Ports** | Table in card; header row subtle bg; conflict red pill. |
| **Analytics** | `SummaryTiles` → `StatCard`s. Chart cards in new card style; chart colors from section 1; tooltip overlay style. |
| **Resources** (`Server.jsx`) | Info chips → subtle cards; rings with metric colors; disks meters; apps table. |
| **Server settings / Settings** | Section cards with a 16px title + muted description, no icon badges (or a small IconTile). Appearance = segmented Light/Dark. Log out row red text. |
| **Login, NotFound, ServerLayout errors, ConnectionLost, ErrorBoundary** | Centered 400px card on the plain page background, logo square, title, text, actions. |
| **Feature components** (`ActivityPanel`, `ServerHealthCard`, `DiskBanner`, `DeploymentRow`, `StepTimeline`, `CommitHistory`, `EnvEditor`, `StepsEditor`, pickers, dialogs, `OccupiedPortsModal`, `LogExport`) | Restyle to tokens: replace `rounded-2xl`→`rounded-lg`/`rounded-md`, `--premium-border`→border token, `--brand-soft` fills→accent-soft or semantic soft, teal/amber/rose Tailwind classes→semantic token classes. Behaviour unchanged. |
| **Landing (`About.jsx`, `components/about/*`)** | Keep content and structure. Align with the new system: Inter, new colors, flat primary button (accent), remove the animated gradient buttons and glow orbs, keep `Reveal`, marquee and the interactive mocks (restyled to the new card look, mocks show the new header/table look). Dark stats band and footer can stay near-black. |

---

## 5. Stages (one commit each)

| Stage | Who | Scope |
|---|---|---|
| 1. Foundations | Sonnet | `index.css` tokens and utilities, fonts in `index.css`, `main.jsx` toaster, all `components/ui/*` (incl. new `IconTile`, `StatCard`). |
| 2. Shell | Sonnet | `components/layout/*`: new header + tab bar, account menu, server switcher, delete sidebar/navbar drawer, `AppShell` container. |
| 3a. Server pages | Sonnet | `pages/Apps.jsx`, `Servers.jsx`, `Ports.jsx`, `Server.jsx`, `Analytics.jsx` + `components/analytics/*`, `ActivityPanel`, `ServerHealthCard`, `DiskBanner`. |
| 3b. App and deploy pages | Sonnet | `pages/AppDetail.jsx`, `NewApp.jsx`, `Deployments.jsx`, `DeploymentDetail.jsx`, `ServerSettings.jsx`, `Settings.jsx`, `Login.jsx`, `NotFound.jsx`, `ServerLayout.jsx`, and every remaining feature component in `components/*.jsx`. |
| 4. Landing | Sonnet | `pages/About.jsx`, `components/about/*`. |
| 5. Docs | Haiku/Opus | Rewrite `style.md`; update `docs/ui-ux-design.md`. |

3a, 3b and 4 touch disjoint files and can run in parallel after stage 2. Every stage ends with `npm run build` passing. Opus reviews each diff before committing.

## 6. Acceptance checklist

- [ ] `npm run build` passes with no new warnings.
- [ ] No `rounded-2xl`/`rounded-3xl`, `btn-primary-cta`, `app-surface-header`, `animate-orb`, `--premium-*`, `bg-gradient-to-*` left in dashboard code (landing hero may keep `.text-gradient`).
- [ ] Both themes defined for every token; no hard-coded light-only colors in components (use CSS variables or `dark:` pairs).
- [ ] Text contrast at least 4.5:1 (muted text `#666` light, `#A1A1A1` dark).
- [ ] Every status uses `StatusPill`; running is blue, success green, warning amber, danger red.
- [ ] All features still reachable: server switch, all servers, settings, theme, log out, every tab, every dialog.
- [ ] Mobile: header fits at 375px, tab bar scrolls, tables become cards, modals are bottom sheets.
- [ ] `prefers-reduced-motion` respected.
- [ ] No changes outside `web/`, `style.md`, `docs/`.
