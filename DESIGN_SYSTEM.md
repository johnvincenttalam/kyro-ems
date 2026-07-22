# EMS — Design System

The complete UI / UX specification for **EMS (Enterprise Management System)** — the eight-module
subscription workspace (Payroll, HR, Time & Projects, Employee Self-Service,
Accounting, Fleet, Inventory & Purchasing, Smart Document Management) — written
so the same system can be applied verbatim to a sibling product built on the
same base template.

The visual language is **Vercel's Geist**: Geist and Geist Mono as the type,
the Geist gray ramp as the neutrals, a near-monochrome surface where borders —
not shadows — carry elevation, and colour reserved for the two things that
actually mean something (which system you are in, and what state a record is
in).

> **Use this as the reference when standing up a new surface.** Every section
> includes the exact values, code patterns, or library versions to copy. The
> goal is: a sibling product should look and feel like part of the same line
> without bespoke design work.

---

## 1. Product personality

- **Quiet, dense, decisive.** The interface is chrome; the numbers are the
  product. Nothing on the page should be louder than the payroll register.
- **Near-monochrome by default.** The page is gray, the surfaces are white
  (black and near-black in dark mode), the primary button is ink. **When only
  one thing on a screen is coloured, the colour means something** — that is the
  entire colour strategy, stated once.
- **Colour is signal, never decoration.** Exactly two kinds of colour exist:
  the *module hue* (which system am I in) and the *status colours* (what state
  is this record in). Neither is ever used to make a page look nicer.
- **Borders carry elevation, not shadows.** A card is a surface step plus a
  hairline. Shadows are reserved for things that genuinely float.
- **No spinners as the primary loading state.** Skeleton-first, progress-bar
  second, spinner only inside buttons during an action.
- **Mobile is a real surface, not a fallback.** Filter strips scroll
  horizontally; tables horizontal-scroll inside cards; the sidebar collapses
  into an overlay drawer.

---

## 2. Tech stack

| Layer | Choice | Version |
|---|---|---|
| Build | **Vite** | `^6.0.7` |
| Framework | **React** | `^18.3.1` (root + dom) |
| Language | **TypeScript** | `^5.7.2` (strict) |
| Routing | **React Router** | `^7.1.1` (lazy + Suspense, code split per route) |
| Styling | **Tailwind CSS** | `^3.4.17` |
| Tailwind plugins | `tailwindcss-animate` | `^1.0.7` |
| Class utility | `clsx` + `tailwind-merge` | `cn()` helper |
| Variant system | **class-variance-authority** | `^0.7.1` |
| Primitive components | **Radix UI** (dialog, dropdown, popover, select, separator, switch, tabs, toast, tooltip, avatar, label, slot) | `^1.1.x / ^2.1.x` |
| Icons | **lucide-react** | `^0.469.0` |
| Rich text | **TipTap** (starter-kit + extensions) | `^3.23.5` (lazy-loaded surface only) |
| Tests | **Vitest** + **React Testing Library** | `^3.2.7` / `^16.3.2` |
| Charts | **None** — bars and meters are `div`s with a `bg-hue` fill | — |
| Forms | Native React state (no form library) | — |

**No CSS-in-JS, no styled-components, no Material/Chakra/Mantine.** The whole
system is Tailwind + Radix primitives wrapped in the shadcn pattern.

---

## 3. Architecture — Feature-Sliced Design

`src/` is organised into layers. **Imports may only point downward.** This is
convention-only — no ESLint boundaries plugin enforces it.

```
app/       Router (App.tsx), guards/, feature-pages.tsx, layouts/, styles/
  ↓
pages/     Route components — one per FeatureKey, plus the module selector,
           the denial pages, auth screens, settings
  ↓
widgets/   Composite UI blocks (sidebar, header, command-palette)
  ↓
features/  User-facing capabilities
  ↓
entities/  Domain objects (user, company, subscription, payroll, accounting,
           fleet, inventory, documents)
  ↓
shared/    config/ (modules.ts — the module registry), ui/ (primitives),
           lib/ (utils, api, theme, toast, command-palette, date, currency)
```

### Path alias

```jsonc
// tsconfig.app.json + vite.config.ts
"@/*": ["src/*"]
```

All imports use `@/…` — never relative paths beyond a single directory level.

### Pub-sub store pattern (no React Context)

Cross-route state uses singleton pub-sub stores. Each store is **one module** with:

```ts
// Module-level state
let items: T[] = [];

// Subscribers
type Listener = () => void;
const listeners = new Set<Listener>();
function notify() {
  listeners.forEach((l) => l());
}

// Mutators
export function upsertItem(item: T) {
  // ... mutate items ...
  notify();
}

// Hook
export function useItems(): T[] {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return items;
}
```

Copy this pattern when adding new stores. **Do not introduce Zustand, Redux,
Jotai, or Context for cross-route state.** The pub-sub stays small, debuggable,
and explicit.

---

## 4. Design tokens — Color

Tokens are **HSL CSS variables** consumed via `hsl(var(--token))`. Defined in
`src/app/styles/index.css`, surfaced through Tailwind in `tailwind.config.ts`.

### The neutrals are the design

The Geist gray ramp does almost all the work. In light mode the page is
`#fafafa` and surfaces are `#ffffff`; in dark mode the page is **true black**
and surfaces are `#0a0a0a`. A card therefore separates from the page by a
one-step lightness change plus a hairline border — **that step *is* the
elevation model.** No shadow does the work of a border here.

### Light mode

```css
:root {
  /* Neutrals — the Geist gray ramp */
  --background: 0 0% 98%;   /* #fafafa */
  --foreground: 0 0% 9%;

  --card: 0 0% 100%;
  --card-foreground: 0 0% 9%;

  --popover: 0 0% 100%;
  --popover-foreground: 0 0% 9%;

  --muted: 0 0% 96%;
  --muted-foreground: 0 0% 40%;   /* #666 on #fafafa = 5.6:1 */

  --border: 0 0% 92%;
  --input: 0 0% 87%;              /* stronger than a panel border — a field
                                     has to look enterable */

  /* Primary is INK, not a brand colour */
  --primary: 0 0% 9%;
  --primary-foreground: 0 0% 100%;

  --secondary: 0 0% 96%;
  --secondary-foreground: 0 0% 9%;

  --accent: 0 0% 96%;
  --accent-foreground: 0 0% 9%;

  --destructive: 358 75% 59%;
  --destructive-foreground: 0 0% 100%;

  --ring: 212 100% 45%;           /* fixed blue — see § 8 */

  --radius: 0.5rem;

  /* Semantic status — three values each; see "Status colours" below */
  --present: 152 55% 38%;
  --present-foreground: 0 0% 100%;
  --present-muted: 152 45% 94%;
  --present-ink: 152 65% 25%;

  --absent: 358 70% 54%;
  --absent-foreground: 0 0% 100%;
  --absent-muted: 358 70% 96%;
  --absent-ink: 358 70% 40%;

  --late: 35 92% 48%;
  --late-foreground: 0 0% 100%;
  --late-muted: 38 90% 95%;
  --late-ink: 30 90% 30%;

  /* Module identity — hue + saturation come from the registry at runtime */
  --accent-h: 224;      /* default: brand navy, used outside a module */
  --accent-s: 62%;
  --accent-l: 46%;      /* marks: chips, rails, glyphs, chart bars */
  --accent-ink-l: 30%;  /* accent TEXT on a page/card surface */
}
```

### Dark mode (`.dark` class on `<html>`, toggled by the theme switch)

```css
.dark {
  --accent-l: 62%;       /* the same hues, taken up — at the light-mode
                            lightness a deep amber reads as olive on black */
  --accent-ink-l: 66%;

  /* True black page, #0a0a0a surfaces */
  --background: 0 0% 0%;
  --foreground: 0 0% 93%;

  --card: 0 0% 4%;
  --card-foreground: 0 0% 93%;

  --popover: 0 0% 7%;
  --popover-foreground: 0 0% 93%;

  --muted: 0 0% 10%;
  --muted-foreground: 0 0% 63%;   /* #a1a1a1 on true black = 8.2:1 */

  --border: 0 0% 15%;             /* #262626 */
  --input: 0 0% 20%;

  /* Inverted: near-white button, near-black label */
  --primary: 0 0% 93%;
  --primary-foreground: 0 0% 4%;

  --secondary: 0 0% 12%;
  --secondary-foreground: 0 0% 93%;

  --accent: 0 0% 12%;
  --accent-foreground: 0 0% 93%;

  --destructive: 358 75% 59%;
  --destructive-foreground: 0 0% 100%;

  --ring: 212 100% 55%;

  /* Inverted: on a dark tint, readable status text is the LIGHT end */
  --present: 152 50% 45%;
  --present-foreground: 0 0% 100%;
  --present-muted: 152 40% 14%;
  --present-ink: 152 50% 62%;

  --absent: 358 70% 58%;
  --absent-foreground: 0 0% 100%;
  --absent-muted: 358 45% 16%;
  --absent-ink: 358 80% 72%;

  --late: 38 90% 55%;
  --late-foreground: 0 0% 9%;
  --late-muted: 38 50% 15%;
  --late-ink: 38 90% 64%;
}
```

Note that dark mode is a **true inversion of the elevation model, not a tint
of it**: the card is one step *off* black and the border is `#262626`, so the
border-carries-the-elevation rule still holds on a surface where shadows are
invisible anyway.

### Primary is ink

`--primary` is near-black in light and near-white in dark. **There is no brand
colour in the primary token.** A primary button used to wear the active
module's hue, which meant "the button you should press" and "the system you are
in" were saying the same thing in the same colour — so neither said anything.
The primary button is now the only high-contrast object on the page, and it
means exactly one thing.

- `bg-primary` — primary buttons, the brand lockup mark, the skip link.
- Never a wide page background, never a hero fill.

### Module hue — signal only

Every module in `shared/config/modules.ts` declares an identity as **hue +
saturation only** (`hue: 224, sat: 62`), no lightness. `AppLayout` publishes the
active module's pair as inline `--accent-h` / `--accent-s` custom properties on
the workspace `<div>`; `index.css` supplies the per-theme `--accent-l` /
`--accent-ink-l`. So one hue resolves correctly in both themes and every
consumer reads the same two variables.

The hue does **not** paint large surfaces. There is no gradient hero band (the
`.hero-band` class was deleted) and no hue-filled primary button. It survives in
exactly four places:

| Where | What it looks like |
|---|---|
| The sidebar's **active nav row** | a 3px rail on the row's left edge + the row's icon |
| **Icon chips** | `StatCard`'s neutral-tone tile, the sidebar's active-system chip |
| The **page eyebrow** | a 3px rail + the kicker text (in `hue-ink`) |
| **Chart / data marks** | bar-chart columns, meter fills, category swatches |

Everything else on the page is gray.

### Tailwind exposure — `hue` and `hue-ink`

The hue is spelled as a **real Tailwind colour**, so it takes opacity modifiers
and reads like every other class:

```ts
hue: {
  DEFAULT: "hsl(var(--accent-h) var(--accent-s) var(--accent-l) / <alpha-value>)",
  ink:     "hsl(var(--accent-h) var(--accent-s) var(--accent-ink-l) / <alpha-value>)",
},
```

That gives you `bg-hue`, `text-hue`, `border-hue/25`, `bg-hue/12` — instead of
the unreadable `bg-[hsl(var(--accent-h)_var(--accent-s)_var(--accent-l)/0.12)]`
arbitrary-value strings that were spreading through the codebase.

- **`hue`** is for *marks*: chart bars, rails, glyphs, tinted chip backgrounds.
- **`hue-ink`** is for *text on a page or card surface*. It needs its own,
  darker lightness because `--accent-l` is tuned for a glyph sitting on a tint
  of itself — at that value the amber module's hue reads **2.29:1 on white**.
  `--accent-ink-l: 30%` clears AA for the worst hue in the registry (5.08:1).

Use `bg-hue` / `text-hue-ink` in new code. A few primitives (`Sidebar`'s rail,
`PageHero` / `PageHeader`'s eyebrow, `StatCard`'s chip) still spell the same
values long-hand as arbitrary values; they render identically — prefer the
named colour when you touch them.

### Status colours — three values, not two

`present` (green), `absent` (red), `late` (amber) signal **state**, never
identity. Each has three jobs and therefore three tokens:

| Token | Job |
|---|---|
| `--present` | the **solid** — dots, bars, filled chips, borders |
| `--present-muted` | the **tint** it sits on — chip and pill backgrounds |
| `--present-ink` | the colour of **text on that tint** |

**The third one is not padding.** Amber is intrinsically bright: the solid
`--late` at 48% lightness measures roughly **2.5:1 on its own tint**, so a "Not
subscribed" pill drawn in it was failing WCAG AA outright. Text therefore gets
its own value — *darker* in light mode, *lighter* in dark mode — while the dot
beside it keeps the vivid one. In dark mode `--present-ink` (62%) is lighter
than `--present` (45%), because on a dark tint the readable end is the light
end.

Tailwind exposes all three on each colour:

```ts
present: {
  DEFAULT:    "hsl(var(--present))",
  foreground: "hsl(var(--present-foreground))",
  muted:      "hsl(var(--present-muted))",
  ink:        "hsl(var(--present-ink))",
},
// absent + late have the same shape
```

**The canonical pairing is `bg-present-muted text-present-ink`** — never
`text-present` on `bg-present-muted`. `text-present` (the solid) is for icons,
dots, and bars only.

---

## 5. Design tokens — Typography

**Geist**, Vercel's typeface, in two families, loaded once at the top of
`src/app/styles/index.css`:

```css
@import url("https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap");
```

| Family | Role | Tailwind | Weights loaded |
|---|---|---|---|
| **Geist** | Body / UI / all paragraph text | `font-sans` (default) | 400, 500, 600, 700 |
| **Geist** | Display / headings (`h1`–`h6`) | `font-display` | (same file) |
| **Geist Mono** | **Figures** — money, counts, percentages, dates, IDs, code | `font-mono` | 400, 500, 600 |

One face, two roles. Geist is drawn for interfaces at 13–14px, so it carries
both body and headings; `display` stays as a separate token only so a future
brand face can be swapped in for headings alone without touching body copy.

### Tailwind config

```ts
fontFamily: {
  sans:    ["Geist", "Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
  display: ["Geist", "Inter", "system-ui", "-apple-system", "sans-serif"],
  mono:    ["Geist Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
}
```

Inter appears only as the **first fallback** if Geist fails to load. It is not a
face in the system; do not design against it.

### Geist has no italic axis

**Never apply `italic` to Geist.** The family ships upright only, so the browser
will synthesise a slant — a mechanically sheared roman, which looks exactly as
cheap as it sounds. Emphasis comes from weight (`font-medium`, `font-semibold`)
or from `text-muted-foreground`, not from slant. There is no serif face and no
`serif` key in the Tailwind config.

### Heading rule

Every `h1`–`h6` automatically gets the display face + `-0.02em` tracking via a
global base-layer rule. Geist is drawn tight; headings tighten further.

```css
@layer base {
  h1, h2, h3, h4, h5, h6 {
    @apply font-display;
    letter-spacing: -0.02em;
  }
}
```

Component-level `tracking-*` utilities still override this baseline.

### Body font-feature-settings

```css
body {
  @apply bg-background text-foreground font-sans;
  font-feature-settings: "rlig" 1, "calt" 1, "ss01" 1, "cv11" 1;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

`cv11` gives Geist the single-storey `a` used across Vercel's own UI. Keep it.

### Type scale (used patterns)

| Use | Class |
|---|---|
| Page title (`PageHero` / `PageHeader`) | `font-display text-[22px] font-semibold leading-tight tracking-tight sm:text-2xl` |
| Card title | `font-display text-base font-semibold leading-none tracking-tight text-foreground` |
| Big number / KPI value | `figure mt-1.5 text-2xl font-semibold text-foreground` |
| Page eyebrow | `text-[11px] font-medium uppercase tracking-[0.14em] text-hue-ink` (+ a 3px hue rail) |
| Table header | `text-xs font-medium text-muted-foreground` — **sentence case, not uppercase** |
| Body | `text-sm leading-relaxed` (default) |
| Caption / metadata | `text-xs text-muted-foreground` |
| Any number | `figure` (see § 7) |

Table headers are deliberately sentence case: at 11px with 0.08em tracking a
column head like `NET PAY` costs more width and more reading effort than the
value under it. The header is a label, not a banner.

---

## 6. Design tokens — Radii, Shadows, Spacing

### Border radius

```ts
borderRadius: {
  lg: "var(--radius)",             // 8px  — the base; buttons default to md
  md: "calc(var(--radius) - 2px)", // 6px  — buttons, inputs, icon chips
  sm: "calc(var(--radius) - 4px)", // 4px  — small chips
}
```

`--radius` is `0.5rem` — tighter than the old 12px. Cards use Tailwind's stock
`rounded-xl` (12px); badges and pills use `rounded-full`. `rounded-full` is also
used for avatars, status dots, and the hue rails.

### Shadow scale — and why it's nearly empty

```ts
boxShadow: {
  soft:     "0 1px 2px 0 rgb(0 0 0 / 0.04)",
  elevated: "0 8px 30px 0 rgb(0 0 0 / 0.12)",
  ring:     "0 0 0 3px hsl(var(--ring) / 0.25)",
}
```

**Elevation is carried by the border and the surface step, not by a shadow** —
a shadow is invisible on a true-black page anyway, which is how "shadowed"
designs quietly become flat ones in dark mode.

- **`shadow-soft`** — a whisper that keeps a white button or field from looking
  pasted onto `#fafafa`. Used on `Button` (default / destructive / outline),
  `Input`'s siblings (textarea, select, switch), and the auth cards.
- **`shadow-elevated`** — **reserved for things that genuinely float above the
  page**: `dialog`, `dropdown-menu`, `popover`, `select`, `tooltip`, `toast`,
  the command palette, and the mobile sidebar drawer. If it is not floating, it
  does not get this.
- **`shadow-ring`** — the focus halo, 3px at 25% alpha (see § 8).

**The `Card` has no shadow at all.** It is `rounded-xl border border-border
bg-card` — a white surface on a gray page inside a hairline. A drop shadow on
top of that reads as a second, competing signal.

### Responsive breakpoints

Tailwind defaults, with one override:

| Breakpoint | Min width |
|---|---|
| `sm` | 640px |
| `md` | 768px |
| `lg` | 1024px |
| `xl` | 1280px |
| `2xl` | **1440px** (custom — `container.screens` in the config) |

Container is centered with `1rem` padding.

**Watch the `lg → xl` band:** pages that split into multiple columns at `lg`
give each column ~half the width until `xl`. Design column content to read at
the narrower band.

---

## 7. Figures — every number wears the mono face

```css
@layer utilities {
  .figure {
    font-family: theme("fontFamily.mono");   /* Geist Mono */
    font-variant-numeric: tabular-nums;
    font-feature-settings: "tnum" 1;
    letter-spacing: -0.01em;
  }
}
```

**Apply `.figure` to every numeric display value** — money, counts,
percentages, deltas, ISO dates, IDs. Not to prose that happens to contain a
number.

Why: proportional digits are different widths, so a column of pesos *jitters*
as the values change and the decimal points stop lining up. In a KPI grid, one
tile reading `₱2,481,300` and the next reading `1,284` should line up on the
digit; a value that ticks in place should not reflow the tile around it. Geist
Mono plus `tabular-nums` fixes both.

```tsx
<p className="figure mt-1.5 text-2xl font-semibold text-foreground">{peso(total)}</p>
<TableCell className="figure text-right text-sm">{peso(row.net)}</TableCell>
<TableCell className="figure text-sm">{entry.date}</TableCell>
<Badge variant="absent" className="figure">{count}</Badge>
```

**`TableCell` also sets `tabular-nums` unconditionally.** It is inert on text
and it keeps any digit in a column — amounts, counts, dates — on the same
vertical grid even when a cell forgot its `.figure`. Adding `.figure` on top
switches the cell to the mono face as well.

Money formatting itself is `peso()` / `pesoK()` from `@/shared/lib/currency` —
a currency formatter is not payroll's domain, so it lives in `shared`. Don't
write a second one.

---

## 8. Focus — a fixed blue

```css
--ring: 212 100% 45%;   /* light */
--ring: 212 100% 55%;   /* dark  */
```

**The focus ring does not ride the module hue.** It has to be recognisable as
"you are focused here" in every one of the eight systems, and an amber ring on
an amber chip is not a ring. It is the one place a fixed blue survives in a
near-monochrome system.

Two focus idioms, both built on `--ring`:

**Buttons and links** — an offset ring, so it reads against the button's own
fill:

```
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
focus-visible:ring-offset-2 focus-visible:ring-offset-background
```

**Inputs** — recolour the border and lay a soft 3px ring *just outside it*,
**no offset**:

```
focus-visible:border-ring focus-visible:outline-none
focus-visible:ring-[3px] focus-visible:ring-ring/25
```

An offset ring floating away from a field reads as a separate object; this
reads as the field itself lighting up. (`shadow-ring` is the same halo — 3px at
25% alpha — expressed as a box-shadow for non-`ring` contexts.)

---

## 9. The `cn()` helper — required everywhere

```ts
// src/shared/lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

**Every** conditional class string goes through `cn()`. Conflicting Tailwind
classes (e.g. component-default `bg-primary` + override `bg-destructive`)
resolve to the last one. Don't manually concatenate template strings.

---

## 10. Component library (shadcn pattern)

All UI primitives live in `src/shared/ui/` and follow the shadcn convention:
**copy the source into the repo**, customise freely, no `@shadcn/ui` install.
They wrap Radix primitives with Tailwind classes and `cva` variants.

### Inventory

| File | Wraps | Notes |
|---|---|---|
| `button.tsx` | native `<button>` + Radix Slot | 7 variants × 5 sizes via `cva` |
| `card.tsx` | div composition | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` — **no shadow** |
| `badge.tsx` | span | 7 variants; status variants use the `-ink` text token |
| `input.tsx` | native `<input>` | h-9, `rounded-md`, border-recolour focus |
| `textarea.tsx` | native `<textarea>` | matches input styling |
| `select.tsx` | Radix Select | full subcomponents; `shadow-elevated` content |
| `table.tsx` | table composition | `TableCell` sets `tabular-nums`; sentence-case heads |
| `dialog.tsx` | Radix Dialog | overlay + content + header/footer/title/description |
| `dropdown-menu.tsx` | Radix DropdownMenu | full subcomponents |
| `popover.tsx` | Radix Popover | |
| `tooltip.tsx` | Radix Tooltip | `delayDuration={200}` set on the provider in `AppLayout` |
| `switch.tsx` | Radix Switch | |
| `separator.tsx` | Radix Separator | |
| `avatar.tsx` | Radix Avatar | with `AvatarFallback` |
| `InitialsAvatar.tsx` | span | hue-tinted initials disc |
| `AvatarStack.tsx` | composed | overlapping avatars with count badge |
| `toast.tsx` / `toaster.tsx` | Radix Toast | custom pub-sub `toast()` API in `shared/lib/toast.ts` |
| `skeleton.tsx` | div | `Skeleton`, `SkeletonText` |
| `TableSkeleton.tsx` | composed | preserves real column headers, shimmers rows |
| `CardSkeleton.tsx` | composed | `CardSkeleton`, `StatCardSkeleton` |
| `PageSkeleton.tsx` | composed | generic route fallback |
| `TopProgressBar.tsx` | div | thin refresh indicator |
| `StatCard.tsx` | composed | KPI tile — hue icon chip, `figure` value, delta |
| `PageHero.tsx` | composed | eyebrow + title + description + aside, hairline rule |
| `PageHeader.tsx` | composed | same vocabulary, actions slot instead of an aside |
| `EmptyState.tsx` | composed | canonical "no data yet" block; `compact` variant |
| `HelpHint.tsx` | Radix Popover | `?` contextual-help affordance — opens on tap/click/keyboard |
| `HoldToConfirmButton.tsx` | composed | press-and-hold destructive confirm |
| `AuthShell.tsx` | composed | centred ~400px column for the auth screens — logo, title, form, footer |
| `AuthField.tsx` | composed | `AuthField` / `AuthPasswordField` — the only auth inputs |
| `ThemeToggle.tsx` | composed | light / dark / system |
| `PoweredBy.tsx` | composed | "Powered by RAG IT Solutions" credit |
| `BrandPreloader.tsx` | composed | full-screen brand splash (auth bootstrap only) |
| `RichTextEditor.tsx` | TipTap wrapper | lazy-loaded |

### Button — canonical variant + size system

The primary button is **monochrome**. It carries no module hue.

```ts
buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:     "bg-primary text-primary-foreground shadow-soft hover:bg-primary/90 active:bg-primary/80",
        destructive: "bg-destructive text-destructive-foreground shadow-soft hover:bg-destructive/90",
        outline:     "border border-input bg-card text-foreground shadow-soft hover:border-foreground/25 hover:bg-muted",
        secondary:   "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:       "text-muted-foreground hover:bg-muted hover:text-foreground",
        subtle:      "bg-accent text-accent-foreground hover:bg-accent/80",
        link:        "text-foreground underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 py-2",
        sm:      "h-8 rounded-md px-3 text-[13px]",
        lg:      "h-10 px-5",
        xl:      "h-11 px-6 text-[15px]",
        icon:    "h-9 w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
```

Hover lifts the primary *toward the surface* (`/90`), which resolves correctly
in both directions: black → dark grey on light, white → light grey on dark. The
`outline` variant hovers by darkening its **border**, not by filling — again,
the border is the load-bearing element.

`asChild` slots the variants onto a child (`<Button asChild><Link
to="/path">Go</Link></Button>` produces an anchor with button styling).

### Badge — tint + hairline + ink text

```ts
badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:     "border-foreground/10 bg-muted text-foreground",
        secondary:   "border-transparent bg-muted text-muted-foreground",
        outline:     "border-border bg-transparent text-foreground",
        present:     "border-present/25 bg-present-muted text-present-ink",
        absent:      "border-absent/25 bg-absent-muted text-absent-ink",
        late:        "border-late/25 bg-late-muted text-late-ink",
        destructive: "border-destructive/25 bg-destructive/10 text-destructive",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
```

Two rules are doing work here. The **hairline of the same colour at low alpha**
is what stops a pale status pill from dissolving into the card behind it —
exactly what happens to fill-only pills on a `#0a0a0a` surface. And the text is
`-ink`, never the solid: `text-late` on `bg-late-muted` is the ~2.5:1 failure
that the third token exists to prevent.

### Card — the elevation model, stated once

```tsx
<div className="rounded-xl border border-border bg-card text-card-foreground" />
```

That is the entire `Card` root. `CardHeader` / `CardContent` / `CardFooter` are
`p-5` (content and footer `pt-0`); `CardTitle` is `font-display text-base
font-semibold leading-none tracking-tight text-foreground`.

Cards that are interactive hover their **border**, not their background:
`hover:border-foreground/15` (see `StatCard`).

### Input

```tsx
"flex h-9 w-full rounded-md border border-input bg-card px-3 py-2 text-sm transition-colors"
"placeholder:text-muted-foreground hover:border-foreground/25"
"focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25"
"disabled:cursor-not-allowed disabled:opacity-50"
"file:border-0 file:bg-transparent file:text-sm file:font-medium"
```

Note `bg-card`, not `bg-background`: a field sits on a card, and it should read
as an inset on that surface. `--input` is a stronger grey than `--border` for
the same reason — a field has to look enterable.

Native date/time inputs are polished in the base layer of `index.css`:
`color-scheme` is set per theme so the browser's popup calendar isn't a blinding
white slab in dark mode, and the `::-webkit-calendar-picker-indicator` glyph is
toned down to 55% opacity with a `hover:bg-muted` hit target.

### StatCard — the KPI tile

```tsx
<StatCard label="Gross payroll" value={peso(totals.gross)} icon={Wallet}
          tone="primary" hint="This cut-off" delta={{ value: "4.2%", up: true }} />
```

- `tone="primary"` is the **neutral** tone: it follows the active module —
  `bg-hue/12` behind a `text-hue-ink` glyph. The other three tones
  (`present` / `late` / `absent`) stay semantic and use `bg-*-muted
  text-*-ink`.
- The value is `.figure` (§ 7). The delta is `text-present-ink` /
  `text-absent-ink`, with an arrow icon so it is never colour-only.
- The label **wraps rather than truncates** — `New Hires (last 12 mon…` told
  the reader nothing, and the grid stretches the row anyway.

### PageHero / PageHeader — a flat header, not a band

`PageHero` is the shared page header: eyebrow, title, a line of context, the
page's actions in an `aside`, and **a hairline rule under all of it**:

```tsx
"mb-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6"
```

This used to be a full-bleed gradient band in the module's hue. It was the
loudest thing on every screen and it competed with the actual content: on a page
whose job is to show you a payroll register, a saturated slab is the first thing
your eye lands on and the last thing you need. The module's hue now shows up as
a **3px rail beside the eyebrow** — enough to tell you which system you're in at
a glance, small enough that the numbers win.

The eyebrow vocabulary (rail, then an uppercase 11px kicker in `hue-ink`) is
shared verbatim by `PageHeader`. `PageHero` also takes `live` — a pulsing green
`bg-present` dot next to the eyebrow. The rail carries **identity**, the dot
carries **status**: two different jobs, so they never merge into one coloured
thing.

### EmptyState — canonical "no data yet" block

Every collection that can render zero items uses `<EmptyState>` rather than a
bare blank screen.

```tsx
interface EmptyStateProps {
  icon?: LucideIcon;          // muted circle icon; omit for the icon-less variant
  title: string;              // what's empty, in plain language
  description?: string;       // one line: what to do, or what shows up here
  action?: React.ReactNode;   // optional CTA, usually <Button asChild><Link/></Button>
  compact?: boolean;          // tighter padding + smaller type for columns/popovers
  className?: string;
}
```

Anatomy: a **dashed-border** `bg-card` block (`rounded-xl border border-dashed
border-border`), centred, with a 12×12 muted-circle icon, a `font-display`
title, a `text-muted-foreground` description capped at `max-w-sm`, and an
optional action below.

```tsx
<EmptyState
  icon={FileText}
  title="No reports yet"
  description="Reports appear here once this system has data to summarise."
/>
```

Copy rules: the title is a noun phrase ("No employees match this filter"), not a
sentence; the description gives the next action or sets the expectation;
distinguish *empty-because-new* ("No runs yet") from *empty-because-filtered*
("No matching runs") when a search or filter is active.

`ReportsPage` relies on this: a module with no reports gets **its own case
rendering a real `EmptyState`** — never `null`, and never a borrowed branch from
another module. See the Guardrails section of `CLAUDE.md`.

### HelpHint — contextual help for irreducible jargon

A small `?` icon that reveals a short explanation. Use it **only** for domain
concepts a label genuinely cannot carry. It is **not** a band-aid for an unclear
label: if a tooltip is the only thing making a control understandable, fix the
label instead.

**Why Popover, not Tooltip:** a hover-only Radix Tooltip **never opens on
touch**. `HelpHint` is Popover-backed so it opens on tap, click, *and* keyboard
(`Enter`/`Space`, `Esc` to close), with a required `aria-label` on the trigger.
Reserve the bare `tooltip.tsx` primitive for non-essential hover affordances on
desktop-only surfaces.

---

## 11. Charts and data marks

There is **no charting library**. Bars, meters, and progress fills are plain
`div`s:

```tsx
<div className="w-full max-w-[42px] rounded-t-md bg-hue transition-all"
     style={{ height: `${pct}%` }} />
```

- **A data mark wears `bg-hue`** — this is the one place the module's colour is
  allowed to cover area, because the area *is* the datum.
- Multi-series categories mix `bg-hue` with the status colours (`bg-present`,
  `bg-late`, `bg-absent`) — never with a fourth invented colour.
- Axis labels and value callouts are `.figure text-muted-foreground`.
- `style={{ height }}` / `style={{ width }}` is the one sanctioned use of an
  inline style (§ 15).

---

## 12. Animations & motion

### Tailwind keyframes (from `tailwind.config.ts`)

```ts
keyframes: {
  "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
  "accordion-up":   { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
  "fade-in":        { from: { opacity: "0", transform: "translateY(2px)" }, to: { opacity: "1", transform: "translateY(0)" } },
  shimmer:          { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
  "indeterminate-progress": { "0%": { transform: "translateX(-100%)" }, "100%": { transform: "translateX(400%)" } },
}
animation: {
  "accordion-down": "accordion-down 0.2s ease-out",
  "accordion-up":   "accordion-up 0.2s ease-out",
  "fade-in":        "fade-in 200ms ease-out",
  shimmer:          "shimmer 1.6s linear infinite",
  "indeterminate-progress": "indeterminate-progress 1.4s ease-in-out infinite",
}
```

`animate-fade-in` is applied once, on the routed page container in `AppLayout`.

### CSS-only utilities (from `index.css`)

| Utility | What it does |
|---|---|
| `.figure` | Geist Mono + `tabular-nums` (§ 7) |
| `.animate-fade-up` | `fade-up 700ms cubic-bezier(0.22, 1, 0.36, 1) both` — staggered page-load reveal |
| `.animate-bell-ring` | damped ±18° swing, pivoting from the top of the bell |
| `.animate-ping-once` | expanding ring that plays exactly once (unlike `animate-ping`) |
| `.brand-preloader-bar` | sliding indeterminate bar for `BrandPreloader` |
| `.scrollbar-thin` | thin, muted scrollbar (Firefox + WebKit) |
| `.text-balance` | `text-wrap: balance` |
| `.skip-link` | off-screen until `:focus-visible` |

### Motion rules

- **`transition-colors duration-150`** is the default for interactive elements.
  Don't animate shadows or layout.
- **Stagger reveal** for page-load: `[animation-delay:Xms]` on
  `animate-fade-up` items, in increments of 80–120ms.
- **`prefers-reduced-motion`** is honored globally:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

`Skeleton` also carries a `motion-reduce:animate-none motion-reduce:bg-muted/60`
fallback.

---

## 13. Loading & refresh UX

### Hierarchy

| Wait duration | UX | Why |
|---|---|---|
| < 200 ms | Render nothing extra | Below perception threshold |
| 200 ms – 1 s | **Skeleton screen** | Preserves layout, no spinner anxiety |
| 1 s – 5 s | Skeleton + shimmer | Confirms progress |
| > 5 s | Progress + status text | "Importing 1,240 of 5,000…" |
| Action feedback | Inline spinner inside button + disable | Localises the wait |

### Skeleton primitives (`src/shared/ui/skeleton.tsx`)

```tsx
<Skeleton className="h-4 w-32" />                        // single bar
<SkeletonText lines={3} />                               // paragraph
<TableSkeleton columns={[...]} rows={8} />               // table with real headers
<CardSkeleton bodyLines={3} showTitle showDescription /> // generic card
<StatCardSkeleton />                                     // KPI tile
```

Built on the `shimmer` animation over a `--muted` gradient. Every bar is
`aria-hidden`; the loading state is announced once at the container level
(`aria-busy="true"`), not by dozens of shimmer bars.

### Route skeletons

`src/app/route-skeletons.tsx` maps a pathname to the skeleton shown as the
Suspense fallback while that route's lazy chunk downloads. Because module
workspace routes are static subtrees (`/m/<module>/<segment>`), **the dispatch
key is the last path segment, not the full pathname** — the same segment (e.g.
`payslips`) belongs to more than one module.

```ts
export function getRouteSkeleton(pathname: string): ReactNode {
  const segment = pathname.split("/").filter(Boolean).pop() ?? "";
  switch (segment) {
    default:
      return <PageSkeleton />;
  }
}
```

Today every route falls through to the generic `PageSkeleton`. When a page grows
a distinctive layout, add a shape-matching case here — a route skeleton should
**mirror its real layout exactly** (column widths, card chrome, header text), so
the only thing that changes when data arrives is the rows.

It is wired at the layout level:

```tsx
<Suspense fallback={getRouteSkeleton(location.pathname)}>
  <Outlet />
</Suspense>
```

`TopProgressBar` is the thin top-of-viewport indicator for a background refresh
that leaves the current page mounted and interactive. It ships as a primitive
but is **not currently wired into `AppLayout`** — the app's data is local, so
there is no in-flight refresh to signal yet. Wire it in when a real API refresh
lands:

- `active: boolean` — visibility
- `delay?: number = 150` — guard against flashing on cache hits (anything that
  finishes inside the delay window stays invisible)
- `fadeMs?: number = 200` — fade-out duration

It honors `prefers-reduced-motion` with a static fallback.

---

## 14. Routing, guards, and the module registry

The router is **generated from `shared/config/modules.ts`**, not hand-written:
`app/App.tsx` maps over the `modules` registry and emits one route subtree per
module. The sidebar, the command palette, and the module selector are derived
from the same registry. **Never add a route by hand for a new system.**

- **Every page is `lazy()`-imported** so the initial paint stays light.
- **`React.lazy` + `Suspense`**, not React Router data routers.
- **In-app navigation uses `<Link>` / `<NavLink>`**, never a raw `<a href>`.
  The only `<a>` allowed is for external URLs and the skip link.
- **One Suspense boundary** at the layout level, with the route-aware skeleton.
- **Three guards** (`app/guards/`): `RequireAuth` redirects to `/sign-in` when
  there's no token; `RequireModule` and `RequireFeature` render their denial
  page (`NotSubscribedPage` / `NoAccessPage`) **in place at the requested URL**.
  Neither ever redirects — a permission problem must not masquerade as a broken
  link.

Adding a page or a system is a registry edit plus an entry in each of the three
total `Record`s (`feature-pages.tsx`, `DashboardPage`, `ReportsPage`). See
**Guardrails** in `CLAUDE.md` — those `Record`s are load-bearing, and weakening
them has previously leaked one module's financial data into another.

---

## 15. Conventions

### Dates

Use **`toISODate()`** from `shared/lib/date.ts` for `yyyy-mm-dd` strings —
**never raw `toISOString().slice(0, 10)`** (it returns the UTC date and can land
a day off in non-UTC timezones). Render the result with `.figure`.

### Money / numbers

`peso()` / `pesoK()` from `@/shared/lib/currency`, rendered in a `.figure`
element (§ 7). Don't write a second formatter.

### Document titles

`useDocumentTitle("Page name")` from `shared/lib/use-document-title.ts` on every
page.

### Icons

**lucide-react** only. Default `h-4 w-4` at stroke width 2; nav and StatCard
glyphs are `h-[18px] w-[18px]`. For small glyphs inside coloured chips, bump to
`strokeWidth={2.2}` for crispness.

### Inline styles

Forbidden except for **computed dynamic values** — `style={{ width: `${pct}%` }}`,
`style={{ animationDelay: "120ms" }}`, and the `--accent-h` / `--accent-s`
publication in `AppLayout`. Otherwise use Tailwind.

---

## 16. Accessibility

Hard requirements — not optional polish.

- **Icon-only controls** must have an `aria-label`.
- **Toggle / tab groups** use `role="radiogroup"` + `role="radio"` +
  `aria-checked` on the items.
- **Decorative elements** carry `aria-hidden` — including every hue rail, status
  dot, and shimmer bar.
- **Loading containers** use `aria-busy="true"` and an `aria-label`.
- **Focus styles** are universal and blue (§ 8). Never remove an outline without
  replacing it.
- **Skip link** in `AppLayout`: `<a href="#main" className="skip-link …">Skip to
  main content</a>`, visible only on keyboard focus.
- **`prefers-reduced-motion`** is honored globally + per-component.
- **Colour is never the sole signal.** The active nav row changes fill, text
  contrast, *and* icon colour — not just colour. A status pill has a label. A
  delta has an arrow. A locked nav item has a padlock.
- **Text on a tint uses the `-ink` token, always.** The three-value status
  system (§ 4) exists because the two-value one shipped a 2.5:1 pill.

---

## 17. File organization checklist

When standing up a sibling product on this template:

- [ ] Copy `tailwind.config.ts` verbatim
- [ ] Copy `src/app/styles/index.css` (font import, CSS variables, base layer, utilities)
- [ ] Copy `src/shared/lib/utils.ts` (the `cn()` helper, `initials`, `timeAgo`)
- [ ] Copy `src/shared/lib/date.ts` (`toISODate`) and `currency.ts` (`peso`, `pesoK`)
- [ ] Copy the whole `src/shared/ui/` folder
- [ ] Copy `src/shared/lib/api/{client,index,types}.ts` and update the base URL
      and the `TOKEN_KEY`
- [ ] Copy `src/shared/lib/toast.ts` + `command-palette.ts` + `theme.ts` +
      `use-document-title.ts`
- [ ] Copy `src/app/route-skeletons.tsx`, `src/app/App.tsx`, `src/app/guards/`
- [ ] Copy `src/app/layouts/AppLayout.tsx` (keep the `--accent-h` / `--accent-s`
      publication — every hue consumer depends on it)
- [ ] Rewrite `src/shared/config/modules.ts` for the new product's systems
- [ ] Update `index.html` + `public/images/favicon.png`
- [ ] Set `package.json` name and the Vite port
- [ ] Set `VITE_API_BASE_URL` in `.env`

---

## 18. What this system intentionally does NOT have

Things you might expect but won't find — and shouldn't add:

- ❌ **A brand colour on the primary button** — the primary is ink. A hue-filled
  button makes "press this" and "you are in Fleet" the same signal.
- ❌ **A gradient hero band** — deleted. `PageHero` is a flat header with a
  hairline rule.
- ❌ **Shadows on cards** — the border and the surface step are the elevation.
  `shadow-elevated` is only for things that float.
- ❌ **Italics** — Geist has no italic axis; a synthesised slant is not a design.
- ❌ **A charting library** — bars are `div`s with `bg-hue`.
- ❌ **Redux / Zustand / Jotai** — pub-sub stores cover every shared-state case.
- ❌ **react-query / SWR / RTK Query** — `apiGet`/`apiPost` with the
  null-on-failure contract is sufficient.
- ❌ **React Context for cross-route state** — pub-sub stores instead.
- ❌ **styled-components / Emotion / CSS Modules** — Tailwind + `cn()` only.
- ❌ **CSS variables for spacing / type scale** — Tailwind utilities are the
  scale. CSS variables are for *colour* (and the module hue) only.
- ❌ **react-hook-form / formik** — native React state for forms.
- ❌ **Storybook** — components are co-located with their consumers and covered
  by Vitest + React Testing Library.
- ❌ **i18n** — single-locale (en-PH-leaning); add `react-i18next` only when a
  second locale is funded.
- ❌ **A CSS reset beyond Tailwind preflight** — preflight is enough.

---

## 19. Reference snippets

### Standard page shell

```tsx
import { PageHero } from "@/shared/ui/PageHero";
import { Button } from "@/shared/ui/button";
import { useDocumentTitle } from "@/shared/lib/use-document-title";

export default function MyPage() {
  useDocumentTitle("My page");

  return (
    <>
      <PageHero
        eyebrow="Payroll"
        title="My page title"
        description="One short sentence about what this page is for."
        aside={
          <Button>
            <Icon />
            Primary action
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* … */}
      </div>
    </>
  );
}
```

### Card layout

```tsx
<Card>
  <CardHeader className="flex flex-row items-center justify-between">
    <div className="space-y-1.5">
      <CardTitle>Title</CardTitle>
      <CardDescription>Sub-headline</CardDescription>
    </div>
    <Button variant="ghost" size="sm">View all</Button>
  </CardHeader>
  <CardContent>
    {/* content */}
  </CardContent>
</Card>
```

### Money table

```tsx
<div className="overflow-x-auto">
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Employee</TableHead>
        <TableHead className="text-right">Net pay</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map((r) => (
        <TableRow key={r.id}>
          <TableCell className="font-medium">{r.name}</TableCell>
          <TableCell className="figure text-right">{peso(r.net)}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
</div>
```

### Status chip (when a `<Badge>` isn't the right shape)

```tsx
<span
  className={cn(
    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
    tone === "good"     && "bg-present-muted text-present-ink",
    tone === "warning"  && "bg-late-muted text-late-ink",
    tone === "critical" && "bg-absent-muted text-absent-ink",
  )}
>
  <Icon className="h-3 w-3" aria-hidden />
  {label}
</span>
```

### Inline button with spinner

```tsx
<Button onClick={submit} disabled={!canSubmit || submitting}>
  {submitting ? (
    <>
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground" />
      Saving…
    </>
  ) : (
    <>
      <CheckCircle2 />
      Save
    </>
  )}
</Button>
```

---

## 20. Versioning / change policy

When you change a design token (colour, type, radius, shadow):

1. Update **both** `index.css` and `tailwind.config.ts` if the token is exposed
   as a Tailwind colour.
2. Scan for hardcoded references that bypass the variable:
   - `grep -rn "hsl(var(--accent-h)" src` — finds long-hand hue usages that
     should be `bg-hue` / `text-hue-ink`
   - `grep -rnE "#[0-9A-Fa-f]{6}" src` — finds raw hex
   - `grep -rn "text-present\b\|text-late\b\|text-absent\b" src` — finds solid
     status colours used as text, which is the AA failure the `-ink` tokens
     exist to prevent
3. Update `DESIGN_SYSTEM.md` in the same commit.
4. Verify: `npx tsc -b && npx vite build && npx vitest run`.

When you add a new pattern (a new skeleton variant, a new Button variant):

1. Add the source to the appropriate primitive file.
2. Document it in § 10 (Component library).
3. If it's a system-level concept (a token, a motion rule, an accessibility
   rule), add it to the relevant section here too.

---

## Appendix A — Files to read first when learning the system

In order:

1. `src/app/styles/index.css` — the tokens, and the rationale in the comments
2. `tailwind.config.ts` — token exposure, `hue` / `hue-ink`, the shadow scale
3. `src/shared/config/modules.ts` — the registry everything is derived from
4. `src/shared/lib/utils.ts` — `cn()`
5. `src/shared/ui/button.tsx` — the variant pattern, and why primary is ink
6. `src/shared/ui/card.tsx` + `badge.tsx` — the elevation model and the `-ink` rule
7. `src/shared/ui/PageHero.tsx` + `widgets/sidebar/ui/Sidebar.tsx` — where the
   module hue is allowed to appear
8. `src/shared/ui/StatCard.tsx` + `table.tsx` — figures and `tabular-nums`
9. `src/app/layouts/AppLayout.tsx` — how the hue is published to the whole tree
10. `src/shared/ui/skeleton.tsx` + `src/app/route-skeletons.tsx` — the loading
    philosophy

Reading those ten files in order is the fastest path to internalising the
system.

---

*This document is the source of truth for the EMS design system. When in
doubt, copy the existing pattern — the system rewards consistency over
cleverness.*
