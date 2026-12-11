# UI Style Contract

The design system for the Deployment Maintainer dashboard: a **flat, monochrome UI** (white and near-black surfaces, thin borders, small radii) with one deep-orange accent. Color is used for meaning only: action and selection, status, and metrics. Built with Tailwind CSS v4 and DaisyUI v5 theme tokens. Reuse the tokens, classes and components below; do not invent one-off styles.

Source of truth:

- [`web/src/index.css`](web/src/index.css): tokens for both themes, the `@theme` mapping, component classes, keyframes.
- [`web/src/components/ui/`](web/src/components/ui/): primitives (Button, Input, Textarea, SelectSheet, Toggle, Tabs, Modal, ConfirmDialog, GlassCard, PageHeader, StatusPill, Meter, Ring, Sparkline, IconTile, StatCard, EmptyState, Logo, Spinner, Loader, Skeleton).
- [`web/src/components/layout/`](web/src/components/layout/): `AppShell`, `Header` (top header and tab bar), `ServerSwitcher`, `AccountMenu`, `Menu`.
- [`web/src/main.jsx`](web/src/main.jsx): toaster styling.

Layout and page-by-page detail lives in [`docs/ui-ux-design.md`](docs/ui-ux-design.md). If this file and the code disagree, the code wins; fix this file.

---

## 0. Principles

1. **Neutral base.** Backgrounds, surfaces, text and borders are grays. Color appears only for the brand accent (actions, selection, focus), status, and the three metrics.
2. **Flat.** No gradients, glows, orbs, blur or resting card shadows. Only floating layers (menus, modals, toasts) get a shadow.
3. **Small radii.** 6px controls, 8px cards and tables, 12px modals, fully round pills.
4. **Calm motion.** 150ms color, border and background transitions. No entrance animations on page content, cards or rows. Spinners, loaders, skeleton pulse and the deploying pulse are the only loops; all stop or slow under `prefers-reduced-motion`.

---

## 1. Color tokens

All tokens are CSS variables defined on `:root` (light) and `:root[data-theme='dark']` (dark) in `index.css`. Components read them with `var(--name)` or through the Tailwind names in the last column.

### 1.1 Surfaces, text and borders

| Variable | Light | Dark | Tailwind | Use |
|---|---|---|---|---|
| `--bg` | `#FAFAFA` | `#0A0A0A` | `bg-page` | page background (`body`) |
| `--surface` | `#FFFFFF` | `#111111` | `bg-surface` | cards, header, tables, modals, menus |
| `--surface-subtle` | `#FAFAFA` | `#171717` | `bg-surface-subtle` | table header rows, inputs, code panes, hover fill |
| `--border` | `#EAEAEA` | `#262626` | `border-border` | every card, input and divider |
| `--border-strong` | `#D4D4D4` | `#404040` | `border-border-strong` | hover borders, dashed empty states, toggle off track |
| `--divider` | `#F0F0F0` | `#1F1F1F` | `bg-divider` | row dividers, menu separators, chart grid |
| `--text` | `#0A0A0A` | `#EDEDED` | `text-fg` | headings, body |
| `--text-secondary` | `#404040` | `#D4D4D4` | `text-fg-secondary` | secondary body, field labels |
| `--text-muted` | `#666666` | `#A1A1A1` | `text-muted-fg` | meta, hints, table headers, placeholders |
| `--focus-ring` | `#C2410C` | `#F97316` | `outline-[var(--focus-ring)]` | 2px keyboard focus outline (global `:focus-visible`, Button, Toggle, Tabs); inputs use it at 25% as a 3px halo |
| `--shadow-overlay` | `0 8px 30px rgba(0,0,0,0.08)` | `0 8px 30px rgba(0,0,0,0.5)` | `shadow-[var(--shadow-overlay)]` | floating layers only |

### 1.2 Accent

| Variable | Light | Dark | Tailwind | Use |
|---|---|---|---|---|
| `--accent` | `#C2410C` | `#F97316` | `bg-accent`, `text-accent`, `border-accent` | primary buttons, active tab underline, links, focus border, toggle on, branch text |
| `--accent-hover` | `#9A3412` | `#FB923C` | `bg-accent-hover` | primary button hover |
| `--accent-soft` | `#C2410C14` (8%) | `#F9731626` (15%) | `bg-accent-soft` | branch chips, avatar, selected option |
| `--accent-contrast` | `#FFFFFF` | `#0A0A0A` | `text-accent-contrast` | text on accent fills |

Light accent text on a white surface passes 4.5:1. Dark mode uses the lighter orange `#F97316` with near-black text on primary buttons.

### 1.3 Semantic status

Each meaning has a soft background and a strong foreground. Status pills and inline banners use these pairs.

| Meaning | Light bg / fg | Dark bg / fg | Tailwind |
|---|---|---|---|
| success (online, success, healthy) | `#ECFDF3` / `#15803D` | `#052E16` / `#4ADE80` | `bg-success-bg`, `text-success-fg` |
| info (deploying, running, queued) | `#EFF6FF` / `#1D4ED8` | `#172554` / `#60A5FA` | `bg-info-bg`, `text-info-fg` |
| warning (stopped, cancelled, secret rejected) | `#FFFBEB` / `#B45309` | `#451A03` / `#FBBF24` | `bg-warning-bg`, `text-warning-fg` |
| danger (failed, errored, unhealthy, offline, conflict) | `#FEF2F2` / `#B91C1C` | `#450A0A` / `#F87171` | `bg-danger-bg`, `text-danger-fg` |
| neutral (anything else, pending, skipped) | `#F5F5F5` / `#525252` | `#262626` / `#A3A3A3` | `bg-neutral-bg`, `text-neutral-fg` |

Solid fills use `--danger-solid` (`#DC2626` light, `#EF4444` dark). It backs the danger button, meters above 90% and the 5xx chart series. There is no Tailwind name for it; use `bg-[var(--danger-solid)]`.

Rules:

- Running, deploying and queued **status pills** are **blue (info)**. Orange means action or selection.
- Success is green, warnings are amber, failures are red.
- Never encode status in color alone. Always show a text label.

### 1.4 Metrics and charts

| Variable | Light | Dark | Tailwind | Use |
|---|---|---|---|---|
| `--metric-cpu` | `#14B8A6` | `#2DD4BF` | `bg-metric-cpu` | CPU (teal) |
| `--metric-mem` | `#6366F1` | `#818CF8` | `bg-metric-mem` | memory (indigo) |
| `--metric-disk` | `#F59E0B` | `#FBBF24` | `bg-metric-disk` | disk (amber) |
| `--chart-1` | `#C2410C` | `#F97316` | `bg-chart-1` | series 1 (accent) |
| `--chart-2` | `#14B8A6` | `#2DD4BF` | `bg-chart-2` | series 2 (teal) |
| `--chart-3` | `#6366F1` | `#818CF8` | `bg-chart-3` | series 3 (indigo) |
| `--chart-4` | `#8B5CF6` | `#A78BFA` | `bg-chart-4` | series 4 (violet) |
| `--chart-5` | `#F59E0B` | `#FBBF24` | `bg-chart-5` | series 5 (amber) |
| `--chart-6` | `#EC4899` | `#F472B6` | `bg-chart-6` | series 6 (pink) |

Meters and rings switch to `--danger-solid` above 90%. Chart series take colors in order (`--chart-1` first). Analytics maps HTTP status classes as 2xx `chart-2`, 3xx `chart-3`, 4xx `chart-5`, 5xx `--danger-solid`.

### 1.5 Icon tiles

Soft tinted tiles hold a stat icon or an app letter. Each tone has a background and a foreground pair. Tailwind: `bg-tile-{tone}-bg`, `text-tile-{tone}-fg`.

| Tone | Light bg / fg | Dark bg / fg |
|---|---|---|
| `orange` | `#FFF7ED` / `#C2410C` | `#F9731626` / `#FB923C` |
| `indigo` | `#EEF2FF` / `#4338CA` | `#818CF826` / `#A5B4FC` |
| `teal` | `#F0FDFA` / `#0F766E` | `#2DD4BF26` / `#5EEAD4` |
| `fuchsia` | `#FDF4FF` / `#A21CAF` | `#E879F926` / `#F0ABFC` |
| `blue` | `#EFF6FF` / `#1D4ED8` | `#60A5FA26` / `#93C5FD` |

### 1.6 Rules for colors

- Use tokens, never hard-coded hex in components. Use `dark:` only when a token cannot express the case.
- Build transparency from the `-soft` tokens or `-bg` pairs, not ad-hoc `rgba()`.
- Do not add a new brand color. The accent is the only brand color.
- Landing page dark bands and footer may use `#0A0A0A` directly.

### 1.7 Theme mechanics

- Dark mode is driven by `data-theme="light|dark"` on `<html>`, set by `ThemeContext`. Tailwind's `dark:` variant is remapped to that attribute (`@custom-variant dark`), not the OS setting.
- DaisyUI themes `light` and `dark` are defined in `index.css` with a close match to the palette above (`primary`, `accent`, `base-100`, `success`, `error`, and so on). Prefer the app tokens above; DaisyUI supplies base variables only.

---

## 2. Typography

- **Inter** (400, 500, 600, 700) for all UI. **JetBrains Mono** (400, 500) for URLs, SHAs, ports, env keys and values, logs and code (`font-mono`).
- Both load from Google Fonts with the `@import` at the top of `index.css`. `--font-sans` and `--font-body` are Inter, `--font-mono` is JetBrains Mono. Sora is gone.
- Body is 14px, line-height 1.5. Global headings (`h1`–`h6`) use `letter-spacing: -0.01em`.
- Field labels, table headers and everything else are normal case. **No uppercase tracking labels** in the dashboard.

### Scale

| Role | Element and classes | Size / weight |
|---|---|---|
| Page title | `PageHeader` `h1` | 28px / 600 / `-0.03em` |
| Dialog title | `Modal` `h2` | 16px / 600 / tight |
| Section title (card, settings group) | `h2`/`h3`, `text-base font-semibold` | 16px / 600 |
| Body | default | 14px / 400 |
| Secondary body | `text-fg-secondary` | 14px |
| Field label | `Input`, `Textarea`, `SelectSheet` label | 13px / 500, `text-fg-secondary`, normal case |
| Card label, stat label | `text-[13px] text-muted-fg` | 13px / 400 |
| Stat value | `StatCard` value, `text-2xl font-semibold tracking-[-0.02em]` | 24px / 600 |
| Hint, meta, sub-line, field error | `text-xs text-muted-fg` (errors: `text-danger-fg`) | 12px |
| Table header | `text-xs text-muted-fg` on `bg-surface-subtle` | 12px / 400, normal case |
| Mono data | `font-mono text-xs` or `text-[13px]` | 12–13px |
| Chart axis | 11px muted | 11px |
| Logs | `font-mono text-[12px] leading-relaxed` | 12px |

The landing page keeps a legacy `.label-eyebrow` (11px uppercase, accent) for its section eyebrows. Do not use it on dashboard pages.

---

## 3. Background

```css
body {
  background-color: var(--bg);   /* #FAFAFA light, #0A0A0A dark */
}
```

No gradients or background images on the page. No fixed decorations behind content. `body` fades its background and text color over 150ms.

---

## 4. Layout

### 4.1 Shell

[`AppShell`](web/src/components/layout/AppShell.jsx) renders:

1. `Header` (sticky, see 4.2).
2. `DiskBanner` inside a `max-w-[1200px]` container with `px-4 pt-4 sm:px-6`. It renders nothing unless disk usage is above 90%.
3. `<main>` with `mx-auto max-w-[1200px] px-4 py-8 sm:px-6` holding the page `Outlet`.

Content width is **1200px, centered**. Padding is 16px below 640px and 24px from 640px up, with 32px vertical padding.

There is no sidebar and no mobile drawer.

### 4.2 Header and tab bar

[`Header`](web/src/components/layout/Header.jsx) is `sticky top-0 z-30`, with `bg-surface` and a bottom `border-border`. It has two rows.

**Row 1** (`h-14`, 56px, `px-4 sm:px-6`):

- Logo mark: the `Logo` SVG at 28px (`h-7 w-7`, decorative), followed by the wordmark "Deploy Maintainer" (hidden below 640px). Links to `/dashboard`.
- Inside a server: a muted `/` separator, the `ServerSwitcher`, and the server status `StatusPill` (hidden below 640px).
- Right side: the `AccountMenu` avatar.

**Row 2** (tab bar, `px-2 sm:px-4`): a horizontally scrolling `nav` with no visible scrollbar. Each tab is 14px / 500, `border-b-2` with padding `px-3 py-2.5`.

- Active: `border-accent text-fg`.
- Inactive: `border-transparent text-muted-fg`, hover `text-fg`.

Tabs inside a server: **Apps**, **Deployments** (shows a small info-blue pulsing dot while a deploy runs), **Ports & routes**, **Analytics**, **Resources**, **Server settings**. "New app" is not a tab; it is the primary action on Apps.

Outside a server (`/dashboard`, `/settings`): **Servers** and **Settings** are the only tabs, and there is no server switcher.

### 4.3 Dropdowns in the header

- **ServerSwitcher**: a ghost-style button (server name, chevron) opening an overlay menu `w-64`. Lists servers with a status dot (success, warning for unauthorized, danger for offline), a check on the current one, and an "All servers" item.
- **AccountMenu**: a 32px circle avatar (`bg-accent-soft`, `text-accent`, initials). The overlay menu `w-56` shows the email, Settings, All servers, a Light / Dark segmented theme control, and Log out.

Both use the `overlay` class, `rounded-lg`, `p-1`, and `menuItemClass` items (14px secondary text, `rounded-md`, `hover:bg-surface-subtle`). They close on outside click and on Escape (`useDropdown`).

### 4.4 Page structure

1. `PageHeader` at the top.
2. Blocks stacked with `space-y-6`.
3. Cards in a grid with `gap-4`. Card padding is `p-4` for stat cards and `p-5` for content cards.

---

## 5. Surfaces

Surfaces are classes in `@layer components`. Use them; do not write ad-hoc borders or shadows.

| Class | Fill | Border | Radius | Shadow | Use |
|---|---|---|---|---|---|
| `.card` | `--surface` | 1px `--border` | 8px (`rounded-lg`) | none | default card, tables, stat cards |
| `.card-subtle` | `--surface-subtle` | 1px `--border` | 8px | none | inset panel, secondary block |
| `.overlay` | `--surface` | 1px `--border` | set by element | `--shadow-overlay` | floating only: menus, modals, toasts, popovers |
| `.surface-interactive` | | | | | adds `border-strong` and subtle fill on hover, 150ms |

- Do not add shadows to cards. Cards are separated by border only.
- Dividers inside cards: `border-t border-border` or a `bg-divider` rule between rows.
- A clickable card uses `hover:border-border-strong hover:bg-surface-subtle` (or `GlassCard interactive`). No lift, no scale.

---

## 6. Buttons

All buttons go through [`Button`](web/src/components/ui/Button.jsx). Do not style raw `<button>` elements as buttons.

### API

```jsx
<Button variant="primary|ghost|danger" size="sm|md|lg|icon" loading disabled className>
```

- `variant` defaults to `primary`. Unknown values fall back to `primary`.
- `size` defaults to `md`.
- `loading` shows a `Spinner` before the children and disables the button.
- `disabled` and `loading` both set the disabled state (50% opacity, no pointer events).
- Rest props, including `type`, `onClick` and `ref` (`forwardRef`), are spread onto the `<button>`.

### Variants

| Variant | Look | Use |
|---|---|---|
| `primary` (default) | `bg-accent`, `text-accent-contrast`, hover `bg-accent-hover` | the one main action in a view area |
| `ghost` | `bg-surface`, 1px `border-border`, `text-fg`, hover `bg-surface-subtle` and `border-border-strong` | every secondary action |
| `danger` | `--danger-solid` fill, white text, hover `brightness-90` | destructive or stop actions |

### Sizes

| Size | Min height | Padding | Text |
|---|---|---|---|
| `sm` | 32px | `px-3` | 13px |
| `md` (default) | 36px | `px-4` | 14px |
| `lg` | 40px | `px-5` | 14px |
| `icon` | 36 × 36px | `p-2` | icon only |

Below 640px every size is at least 40px tall (`max-sm:min-h-10`), which keeps touch targets large enough.

### Base class

`.btn-base`: `min-height: 36px`, `border-radius: 6px`, `font-weight: 500`, `font-size: 14px`, 150ms transitions on background, border, color and opacity. Below 639px `min-height` becomes 40px. Buttons are `inline-flex` with `gap-2`. Icons inside are `h-4 w-4` (or `h-3.5 w-3.5` in `sm`).

Rules:

- One `primary` per view area. Everything else is `ghost`.
- No gradient fills, no lift on hover, no scale on active.
- Selected or active states (tabs, filter chips, segmented controls) are surface plus border or an accent underline. They are never the primary fill.

---

## 7. Inputs and forms

### `.field-base`

The shared field look (used by `Input`, `Textarea`, `SelectSheet`):

- 1px `--border` border, `--surface-subtle` fill, `--text` text.
- Placeholder: `--text-muted` at 70% opacity.
- Hover: `border-border-strong`.
- Focus (`:focus` or `:focus-within`): `border-accent` plus `box-shadow: 0 0 0 3px color-mix(in srgb, var(--focus-ring) 25%, transparent)` (no outline inside `.field-base`).
- Invalid (`aria-invalid="true"`): `border-danger-fg`.

### `Input`

```jsx
<Input label hint icon error id ...nativeInputProps />
```

- Height 36px, 40px below 640px. `rounded-md`, `py-1.5`, `text-sm`.
- `label`: 13px / 500, `text-fg-secondary`, normal case, sits above the field.
- `hint`: 12px muted, shown when there is no error.
- `error`: 12px `text-danger-fg`. Also sets `aria-invalid`.
- `icon`: a lucide icon component, rendered at the left (`h-4 w-4`, muted).
- `type="password"` adds a show/hide button with `aria-label`, `aria-pressed`.

### `Textarea`

```jsx
<Textarea label hint error rows={4} className ...nativeProps />
```

Same field look, `px-3 py-2`, **monospace 13px** (it holds env files, scripts and JSON). Label, hint and error work as in `Input`.

### `SelectSheet`

```jsx
<SelectSheet label value onChange options={[{ value, label }]} placeholder="Select…" searchable />
```

A field-look button with a `.select-caret` chevron. Opens a `Modal size="sm"` list. The selected option has `bg-accent-soft font-medium`. With `searchable`, an `Input` with a search icon filters the list. An empty result shows "No matches".

### `Toggle`

```jsx
<Toggle checked onChange label disabled />
```

36 × 20px switch with `role="switch"` and `aria-checked`. On: `bg-accent` with the knob at the right. Off: `bg-border-strong`. Knob is white with `shadow-sm`. Optional label is 14px / 500.

### Form rules

- Field labels are 13px / 500 in normal case. No uppercase labels, no floating labels.
- Form controls are 16px text below 768px (`index.css` mobile rule) to prevent iOS zoom.
- Focus is always the accent ring from `.field-base`, never the browser default.

---

## 8. Tabs

```jsx
<Tabs tabs={[{ value, label }]} value onChange variant="underline|segmented" className />
```

- **`underline`** (default) is for page-level sections, such as AppDetail's Overview, Environment, Steps, Deployments, Commits and Runtime logs. The row has a bottom `border-border`, scrolls horizontally, and each tab is `min-h-10 px-3 text-sm font-medium` with `border-b-2`. Active tab: `border-accent text-fg`. Inactive: `text-muted-fg`.
- **`segmented`** is for small toggles, such as the log stream (Output / Errors) and log export streams. The track is `bg-surface-subtle` with a 1px border and `rounded-md p-0.5`. Each item is `min-h-7 rounded-[5px] px-3 text-[13px]`. Active item: `bg-surface border-border text-fg`.

Tabs use `role="tablist"`, `role="tab"` and `aria-selected`.

---

## 9. Status and metrics

### 9.1 StatusPill

```jsx
<StatusPill tone="info|success|warning|danger|neutral" pulse className>{label}</StatusPill>
```

Shape: `rounded-full`, `px-2.5 py-0.5`, 12px / 500, with a 6px dot in the foreground color. `pulse` animates the dot (used for live deploys). Tone colors come from section 1.3.

Legacy tone names still work and map to the new tones: `brand` → `info`, `teal` → `success`, `amber` → `warning`, `rose` → `danger`. Unknown tones render as `neutral`.

`statusTone(status)` returns `{ tone, pulse }`:

| Status (case-insensitive) | Tone | Pulse |
|---|---|---|
| `deploying`, `running`, `queued` | `info` | yes |
| `online`, `success`, `healthy` | `success` | no |
| `stopped`, `cancelled` | `warning` | no |
| `failed`, `errored`, `unhealthy`, `offline` | `danger` | no |
| anything else | `neutral` | no |

Rules: every status on screen uses `StatusPill`. The header server pill maps `online` to success, `offline` to danger and `unauthorized` ("secret rejected") to warning.

### 9.2 Step timeline

`StepTimeline` dots use their own palette, not the pill tones: pending and skipped are neutral, **running is `info-fg`** (with a pulse), success is `success-fg`, failed is `danger-fg`. Connector lines are `bg-border`.

### 9.3 Meter

```jsx
<Meter label value unit="%" color className />
```

- Label row: label in muted 12px on the left, value in medium `text-fg` on the right.
- Bar: 6px (`h-1.5`), `rounded-full`, `bg-neutral-bg` track. The fill animates width over 0.5s.
- Default color comes from the label: a label containing `ram` or `mem` is **indigo** (`--metric-mem`), `disk` is **amber** (`--metric-disk`), anything else is **teal** (`--metric-cpu`).
- `color` (any CSS color, for example `var(--chart-4)`) overrides the default.
- Above 90% the fill is `--danger-solid`, whatever the color prop says.
- Value is clamped to 0–100.

### 9.4 Ring

```jsx
<Ring value size={160} stroke={8} label color />
```

Circular meter with the same color rules as `Meter`. The center shows the value (`text-2xl`, `sm:text-3xl`, semibold) and an optional muted label. The track is `--neutral-bg`. Animates over 0.6s.

### 9.5 Sparkline

```jsx
<Sparkline data width={120} height={32} color className />
```

Bare SVG polyline, 1.75px stroke, round caps. Default color `var(--metric-cpu)`. Renders an empty box with fewer than two points.

### 9.6 Icon tiles and stat cards

```jsx
<IconTile tone="orange|indigo|teal|fuchsia|blue" icon size={32}>{letter}</IconTile>
<StatCard label value sub subTone="muted|success|danger" icon tone className />
```

- `IconTile` is a `rounded-lg` tile, 32px by default, with a 13px semibold uppercase letter or a lucide `icon` at half the tile size. It is `aria-hidden`, so the adjacent text must carry the meaning. Colors come from section 1.5.
- `StatCard` is a `card p-4`. Label is 13px muted, value is 24px / 600, `sub` is 12px in `subTone`.
- App rows use `IconTile` letter avatars. The Apps page cycles tones `orange`, `indigo`, `teal`, `fuchsia`.

### 9.7 Empty states, loading and banners

```jsx
<EmptyState icon title description action />
<Logo className="h-6 w-6" decorative withWordmark animated />
<Spinner size="sm|md|lg" className label />
<Loader label="Loading…" size="sm|md|lg" fullscreen className />
<Skeleton className="h-4 w-1/3" />
<SkeletonText lines={3} />
<SkeletonRows rows={5} className />
```

- `EmptyState`: `rounded-lg border border-dashed border-border-strong bg-surface`, centered, `py-12`. Icon sits in a 36px `bg-neutral-bg` tile. Title is 14px / 600. Description is 13px muted.
- `Logo`: inline SVG, a 32-unit `rounded` tile filled `var(--accent)` with an up-chevron over two server bars in `var(--accent-contrast)`. Flat, no gradients; legible at 16px. Default `h-6 w-6`. It has `role="img"` and `aria-label="Deploy Maintainer"`; pass `decorative` to use `aria-hidden` when text sits next to it. `withWordmark` adds the 14px semibold "Deploy Maintainer" text. `animated` tags the bars with `dm-bar` for the Loader. The same mark ships as `web/public/favicon.svg` (fixed `#C2410C` tile, white mark), with `favicon.png` (64), `apple-touch-icon.png` (180, opaque) and `logo.png` (512) rendered from it.
- `Spinner`: inline SVG ring (20% track plus a rotating arc, `currentColor`), sizes `sm` 14px, `md` 16px (default), `lg` 20px. `aria-hidden` unless `label` is given (then `role="status"`). Used by `Button` `loading`, `StepTimeline`, the NewApp detection banner and the About mock.
- `Loader`: branded loader. `role="status"`, `aria-live="polite"`. The animated `Logo` (the two bars pulse in sequence) over a 2px accent line that sweeps across a `--border` track, then a 13px muted label. Sizes: `sm` (32px mark, `py-8`, for modals and sections), `md` (48px, `min-h-[40vh]`), `lg` (64px). `fullscreen` centers in `min-h-dvh`. Used for app boot (`RequireAuth`), the lazy-route `Suspense` fallback, `ServerLayout` while the server loads, and sections that load after a user action (commit history, occupied ports, folder list, runtime logs, "contacting server").
- `Skeleton`: `bg` block with `dm-skeleton` (flat `--neutral-bg` with a gentle opacity pulse) and `rounded-md`; size it with `className`. `SkeletonText` renders `lines` text bars (last is 2/3 width). `SkeletonRows` renders `rows` list rows (avatar, two lines, trailing chip) with `--divider` separators and `role="status"`; place it inside the real `card` so borders and radii match. Pages show skeletons only on first load with no data (Apps, Deployments, Ports, Servers, Resources, Analytics, App detail, Deployment detail, Server settings, Recent activity, server health card, repo picker); empty and error states are unchanged.
- Reduced motion: `.dm-bar`, `.dm-skeleton` and the `.dm-sweep` line stop (the line shows as a static 35% bar), and `.dm-spinner` slows to 2.4s per turn.
- `DiskBanner`: `rounded-lg bg-danger-bg px-4 py-3` for disk above 90%.
- Inline notices use the same pattern: a soft semantic `-bg` fill with `-fg` text. Callouts are `rounded-lg`.

---

## 10. Overlays

### 10.1 Modal

```jsx
<Modal open onClose title size="sm|md|lg|xl" footer>{children}</Modal>
```

- Default `size` is `md`. Widths: `sm` 24rem, `md` 28rem, `lg` 32rem, `xl` 42rem (from 640px up).
- Scrim: `bg-black/40`, fades in over 150ms.
- Sheet: `overlay`, `rounded-xl` on desktop (centered, `max-h-[85vh]`). Below 640px it is a bottom sheet (`rounded-t-xl`, `max-h-[90dvh]`) with a grab handle.
- Header: 16px / 600 title, `border-b`, `px-5 py-4`. Close button is a 32px ghost icon button labelled "Close".
- Body: `px-5 py-4 space-y-4`, `text-fg-secondary`, scrolls inside the sheet.
- Footer: `border-t`, `px-5 py-4`, buttons right-aligned from 640px and stacked (`flex-col-reverse`, primary on top) below. Respects `env(safe-area-inset-bottom)`.
- Motion: desktop fades in and rises 4px over 150ms. Mobile slides up with a spring (damping 32, stiffness 340). Mobile drag-to-close triggers past 100px or a fast flick (velocity above 400).
- Behaviour: Escape closes, a scrim click closes, focus moves to the first focusable element, Tab cycles inside the sheet, focus returns to the previous element on close, body scroll is locked while open.

### 10.2 ConfirmDialog

```jsx
<ConfirmDialog open onClose onConfirm title description confirmLabel tone confirmText loading />
```

A `Modal size="sm"`. Footer: `Cancel` (ghost) and the confirm button. `tone` defaults to `danger` and is passed to `Button` as its variant. When `confirmText` is set, the user must type it exactly (through an `Input`) before confirm is enabled. Use it for irreversible actions.

### 10.3 Menus

Dropdown menus use `overlay rounded-lg p-1`, with `menuItemClass` items. Separators are `h-px bg-divider`. Close on outside click and on Escape.

### 10.4 Toasts

`react-hot-toast`, configured in `main.jsx`:

- Position: bottom center.
- Background `--surface`, 1px `--border`, `--shadow-overlay`, 8px radius, 14px / 500 `--text`.
- Success icon `--success-fg`, error icon `--danger-fg`.
- Deploy toasts carry a "View log" link in accent.

---

## 11. Page header

[`PageHeader`](web/src/components/ui/PageHeader.jsx) is plain: no card, no stripe, no icon badge.

```jsx
<PageHeader eyebrow title actions>{subtitle}</PageHeader>
```

- `title`: the `h1`, 28px / 600 / `-0.03em`.
- `eyebrow`: optional 12px muted line above the title (for example the server name).
- children: optional 14px muted subtitle below the title. Define the page's terms here ("Every GitHub repo deployed on this server.").
- `actions`: right-aligned buttons (`flex flex-wrap gap-2`).
- `icon` is accepted for compatibility but **not rendered**.
- Layout: a column below 640px, a row from 640px with `sm:items-end`.

---

## 12. Tables, lists and cards of rows

- A table is a `card` with `overflow-x-auto rounded-lg`. The header row is `bg-surface-subtle border-b border-border text-xs text-muted-fg`, shown from 640px up. Rows are separated by `border-divider`, hover with `hover:bg-surface-subtle`.
- Apps uses a CSS grid with a minimum width (about 660px) so columns do not collapse.
- Below 640px tables become stacked cards: the header row is hidden and each row becomes a block that shows the name, source, status, last deploy and actions in order.
- Mono for URLs, SHAs, ports and paths. Branch names use a chip: `rounded bg-accent-soft px-1.5 font-mono text-[11px] text-accent`.
- Long names and URLs truncate with `truncate` and wrap in detail views.

---

## 13. Motion

Transitions:

- Buttons, inputs, tabs, menu items, cards and toggles: `transition-colors` or the `.btn-base` / `.field-base` transitions, **150ms ease**.
- `body`: background and text color, 150ms.
- `.ui-transition`: color, background, border, opacity and box-shadow, 150ms.

Animated components (framer-motion):

- `Modal`: desktop fade and 4px rise over 150ms, mobile spring (section 10.1). Scrim fade 150ms.
- `Meter`: fill width 0.5s. `Ring`: stroke offset 0.6s. Both ease `cubic-bezier(0.4, 0, 0.2, 1)`.

The app root is wrapped in `<MotionConfig reducedMotion="user">`, and `Modal`, `Meter` and `Ring` read `useReducedMotion()`: with the OS reduce-motion setting on they render their final state immediately. New framer-motion components must do the same.

Loops (the only ones allowed on the dashboard):

- `dm-spinner` (Spinner), `dm-bar` and `dm-sweep` (Loader), and `dm-skeleton` (Skeleton pulse), defined in `index.css`.
- `animate-pulse` on the deploying dot: StatusPill with `pulse`, the Deployments tab dot, and the live-deploy dot in ActivityPanel and StepTimeline.

Not allowed on the dashboard: entrance animations on pages, cards or rows, stagger, parallax, marquees, orbs, shimmer or sheen.

Keyframes still in `index.css` (`fade-in`, `fade-in-up`, `scale-in`, `dropdown-in`, `row-in`, `modal-in`, `sheet-up`, `drawer-*`, `orb-float`, `marquee`, `sway`, `.reveal`, `.label-eyebrow`) belong to the landing page or are unused. Do not use them on dashboard pages.

### Reduced motion

`index.css` sets `animation: none !important` on the listed classes and `transition-duration: 0.01ms !important` on everything under `prefers-reduced-motion: reduce`. Framer-motion (`Modal`, `Meter`, `Ring`) is driven from JS and is not covered by that CSS; respect the preference there with framer's `useReducedMotion` when you touch those components. Every new looping CSS animation must be added to the reduced-motion list.

---

## 14. Scrollbars

Thin everywhere, in both themes:

- Global: `scrollbar-width: thin` and `scrollbar-color: var(--border-strong) transparent`. WebKit bars are 8px with a pill thumb in `--border-strong` that turns `--text-muted` on hover, and a transparent track.
- `.custom-scrollbar`: the same look with 6px WebKit bars, for scrollable panes (modal bodies, log panes, underline tab rows).

---

## 15. Accessibility

- **Focus:** `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px }` globally (in `@layer base`, so `outline-none` utilities win where a replacement exists). Buttons, tabs and toggles repeat it through their classes.
- **Contrast:** body text `--text` and secondary `--text-secondary` on surfaces. Muted text `#666666` on white (light) and `#A1A1A1` on `#111111` (dark), both above 4.5:1 on their surfaces. Status text uses the `-fg` token on its `-bg` token.
- **Color is never the only signal:** status always has a label, and an error always has text.
- **Touch targets:** at least 40px tall below 640px (`Button`, `Input`, `SelectSheet`). Desktop targets are 32–40px.
- **Roles and state:** `Tabs` use `tablist`/`tab`/`aria-selected`. `Toggle` uses `switch`/`aria-checked`. `Modal` uses `dialog`/`aria-modal`. Menus use `menu`/`menuitem`. `Loader` and `SkeletonRows` use `role="status"`; `Logo` is `role="img"` unless `decorative`. Invalid fields set `aria-invalid`. Icon-only buttons have `aria-label`.
- **Modals:** focus is moved in, kept in (Tab cycles), returned on close, and Escape closes.
- **Motion:** see section 13 for the reduced-motion rules.

---

## 16. Rules summary

1. **Monochrome first.** Neutral surfaces and text. Accent is the only brand color.
2. **Accent (`#C2410C` light, `#F97316` dark)** means action, selection, focus and links.
3. **Status colors are semantic.** Running or deploying is blue (`info`) in pills. Success is green, warning amber, failure red. Every status uses `StatusPill`. The step timeline's running step is the accent (section 9.2).
4. **Metrics:** CPU teal, memory indigo, disk amber. Above 90% is `--danger-solid`.
5. **Type:** Inter for UI, JetBrains Mono for URLs, SHAs, ports, env, logs and code. 14px body, 28px page title, 13px / 500 field labels, normal case, no uppercase labels.
6. **Radius:** `rounded-md` (6px) for controls, `rounded-lg` (8px) for cards, tables, menus and tiles, `rounded-xl` (12px) for modals only, fully round for pills and toggles. No `rounded-2xl` or `rounded-3xl` in the dashboard.
7. **No gradients, no glows, no orbs, no card shadows.** Only floating layers (`overlay`) get `--shadow-overlay`.
8. **Layout:** a sticky 56px header with server switcher, account menu and a tab bar. Content is 1200px, centered, `px-4 sm:px-6`, `py-8`. No sidebar.
9. **Tables** are cards from 640px up and stacked blocks below.
10. **Buttons** go through `Button`: one `primary` per view area, `ghost` for the rest, `danger` for destructive. No lift, no gradient.
11. **Inputs** use `.field-base` (through `Input`, `Textarea`, `SelectSheet`), with the accent focus ring and 13px / 500 labels.
12. **Motion** is 150ms transitions, modal fade and rise, and spinners or the deploying pulse. Respect `prefers-reduced-motion`.
13. **Use tokens,** not hex values. Check both themes.

---

## 17. Legacy names (do not use)

These were removed from `index.css` in the monochrome refactor (commit `094db71`). Do not reintroduce them. Landing-only utilities are listed in section 13.

| Removed | Replacement |
|---|---|
| `.surface`, `.surface-inset`, `.surface-overlay`, `.surface-sidebar` | `.card`, `.card-subtle`, `.overlay` |
| `.btn-primary-cta`, `.btn-quiet` | `<Button variant="primary">`, `<Button variant="ghost">` |
| `.app-surface-header`, `.text-gradient`, `shadow-soft`, `shadow-card`, `shadow-lifted` | nothing: no gradients, no shadows on cards |
| `--premium-*`, `--surface-bg`, `--surface-inset-bg`, `--overlay-bg`, `--brand`, `--brand-soft`, `--text-primary`, `--data-*`, `--sidebar-*` | the tokens in section 1 |
| `text-brand`, `bg-brand-soft`, `text-text-primary`, `text-data-*` | `text-accent`, `bg-accent-soft`, `text-fg`, `bg-metric-*` / `bg-chart-*` |
| `rounded-2xl`, `rounded-3xl` | `rounded-lg`, `rounded-xl` (modals only) |
| Sora font, `bg-gradient-to-*`, orb and blob keyframes | Inter, flat backgrounds |
