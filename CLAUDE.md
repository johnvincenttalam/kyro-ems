# EMS — Enterprise Management System

A module-first subscription suite of **five systems** — Payroll, Accounting,
Human Resource, Fleet Maintenance, and Inventory & Purchasing — sold at
**₱8,000/module/month**, or ₱40,000 for all five ("COMPLETE EMS"). Sign in →
land on `/modules` → pick a system → work inside that system's own workspace
and sidebar. Which systems a user can open is governed by a two-gate
subscription model (see **Modules & subscriptions** below).

**`EMS_Proposal.docx` (in the parent directory) is the specification.** The
module registry is a deliberate 1:1 mirror of its "Module Features" section:
every bullet a client pays for is a nav item they can click, and nothing is in
the sidebar that isn't on the price list. When the app and the proposal drift,
**the proposal wins** — it is the document the client signed.

An earlier revision shipped *eight* modules, breaking Time & Projects, Employee
Self-Service, and Smart Document Management out as systems of their own. The
proposal sells none of those separately — it folds DTR/biometrics into Payroll,
and self-service + leave into Human Resource — so they were merged back into
their paying parent rather than sold as phantom SKUs. Don't re-add a module
without a line on the price list to back it.

Derived from a reusable base template; the auth shell, theming, command
palette, and shadcn-style design system are template scaffolding, but the
module suite, subscription model, and all domain pages are this product.

## Stack

- **Vite 6** + **React 18** + **TypeScript 5.7** (strict)
- **React Router 7** — route-based code splitting via `React.lazy` + `Suspense`
- **TailwindCSS 3.4** — HSL CSS-variable design tokens
- **shadcn/ui pattern** — Radix primitives + `class-variance-authority` + `cn`
- **lucide-react** — icons · **@tiptap** — the optional `RichTextEditor`
- **Vitest** + **React Testing Library** — unit/component tests

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server (http://127.0.0.1:5174) |
| `npm run build` | `tsc -b` (type-check) then `vite build` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite once (`npx vitest run` also works) |

**Always verify changes with `npx tsc -b`, `npx vite build`, `npx vitest run`,
and `npm run lint` before considering a task done.** Run them from the project
root — if the shell working directory has drifted into `src/`, `tsc -b` fails
with TS5083.

Lint is not a style checker here; it is the only thing that catches what
`tsc` structurally cannot. `react-hooks/exhaustive-deps` sees a stale closure
that type-checks perfectly, `react-hooks/refs` sees a ref read during render
(which is a value that will never re-render), and `react-hooks/purity` sees a
`Date.now()` in a component body. All three of those were real bugs sitting in
this codebase the day linting was first switched on. **Lint is clean — keep it
that way**, and prefer fixing the finding over silencing the rule.

## Architecture — Feature-Sliced Design (FSD)

`src/` is organized into layers. **Imports may only point downward.** This rule
is convention-only — there is no ESLint boundaries plugin installed.

```
app/       Router (App.tsx — generates module routes from the registry),
           guards/ (RequireAuth, RequireModule, RequireFeature), feature-pages.tsx
           (binds each FeatureKey to a page — see **Guardrails** below),
           layouts/ (AppLayout), styles/, route-skeletons
  ↓
pages/     Route components — one per FeatureKey, plus ModuleSelectorPage,
           the denial pages (NotSubscribedPage, NoAccessPage), auth screens,
           settings/ (incl. Billing, Users & Roles, Audit Log), placeholder.
           DashboardPage.tsx and ReportsPage.tsx are shared across all five
           modules — see **Guardrails**.
  ↓
widgets/   Composite UI blocks — sidebar/, header/, command-palette/ (each has ui/)
  ↓
features/  User-facing capabilities — EMPTY; add yours here
  ↓
entities/  Domain objects — user/ (signed-in account), company/ (the tenant
           that holds subscriptions), subscription/ (the two-gate access rule),
           platform/ (the SaaS layer itself: users, roles, audit events,
           billing invoices), payroll/ (the EMPLOYEE MASTER — `employees` /
           `employeeById` live here and every other module references those ids
           rather than keeping its own roster), plus accounting/, hr/, fleet/,
           inventory/ (per-module mock data + selectors, all the same shape)
  ↓
shared/    config/ (modules.ts — the module/feature registry AND the pricing
           helpers; settings.ts — the settings pseudo-module), ui/ (shadcn
           primitives + AuthShell, PageHero, …), lib/ (utils, api, theme,
           toast, command-palette, date, currency — peso/pesoK formatters)
```

Path alias: **`@/*` → `src/*`** (configured in `tsconfig.app.json` + `vite.config`).

## Auth & API

- **API client** — `src/shared/lib/api/`. A thin fetch wrapper (`apiGet`,
  `apiPost`) over a `{ success, data }` envelope, with a bearer token persisted
  in `localStorage`. A 401 on any authed request auto-signs-out.
- **Auth helpers** — `loginUser`, `registerUser`, `requestPasswordReset`. They
  POST to `/login`, `/register`, `/forgot-password`. In dev these are answered
  by the mock auth plugin (`mock/mock-auth.ts`); wire them to a real backend
  via `VITE_API_BASE_URL` / the dev proxy in `vite.config.ts`.
- **Current user** — `src/entities/user`. A pub-sub store holding the signed-in
  `AuthUser` (includes `grantedModules`), persisted to `localStorage`. Read it
  live with `useCurrentUser()`; set it on sign-in with `setCurrentUser()`;
  clear it on sign-out. Falls back to a placeholder user until a real session
  lands.
- **Current company** — `src/entities/company`. Same pub-sub pattern, holding
  the signed-in `Company` (`subscribedModules`, `subscribedFeatures`). Unlike
  the user store it has **no placeholder fallback** — a missing company must
  deny access, not grant it.
- **Route guards** — `RequireAuth` in `app/App.tsx` redirects to `/sign-in`
  when there's no token. `RequireModule` gates each module workspace behind
  `getModuleAccess`; `RequireFeature` gates each individual nav item behind
  `isFeatureSubscribed` (both in `app/guards/`) — see **Modules &
  subscriptions** below. Public routes: `/sign-in`, `/register`,
  `/forgot-password`.

## Modules & subscriptions

- **`src/shared/config/modules.ts` is the single source of truth.** It defines
  `ModuleKey` (the five systems: `payroll`, `accounting`, `hr`, `fleet`,
  `inventory`), `FeatureKey` (namespaced `"<module>.<page>"`, e.g.
  `"payroll.payslips"`), and `modules: ModuleDef[]` — each module's name, icon,
  `price`, `defaultPath`, and `nav: ModuleNavItem[]`. It also owns the pricing
  helpers (`MODULE_PRICE`, `COMPLETE_EMS_PRICE`, `monthlyTotal`, `featuresOf`).
  The routes (`app/App.tsx`), the sidebar (`widgets/sidebar`), the command
  palette (`widgets/command-palette`), the module selector
  (`pages/ModuleSelectorPage`), and the Billing page are all **derived** from
  this registry — none of them hardcodes a module or page list.

  | Module key | Name | Nav items (`path` → feature) |
  |---|---|---|
  | `payroll` | Payroll | dashboard, employees, salary, dtr, runs, payslips, loans, final-pay, compliance, bank-files, reports |

  **Payroll and HR both carry an "Employees" item, and that is deliberate — do
  not de-duplicate it.** The modules are sold separately, so a Payroll-only
  client is paying for "Employee database and salary setup" (the proposal's
  first Payroll bullet) and must be able to add staff without buying HR. Both
  render the same `EmployeesPage` over the same single employee master in
  `entities/payroll` — one record, two doors. HR is not a second roster; it is
  the deeper file on the same people (201 documents, cases, appraisals).
  | `accounting` | Accounting | dashboard, accounts, journal, invoices, receivables, payables, expenses, reconciliation, statements, bir, budgets, reports |
  | `hr` | Human Resource | dashboard, employees, recruitment, onboarding, leave, performance, training, org-chart, documents, cases, self-service, company, reports |
  | `fleet` | Fleet Maintenance | dashboard, vehicles, drivers, maintenance, workorders, fuel, trips, renewals, reports |
  | `inventory` | Inventory & Purchasing | dashboard, items, warehouses, movements, requests, orders, grn, suppliers, reports |

- **Two independent gates**, checked by `entities/subscription`
  (`lib/access.ts`):
  - `getModuleAccess(user, company, key)` → `"open"` only if the company
    bought the module (`company.subscribedModules`) **and** the admin granted
    it to the user (`user.grantedModules`); otherwise `"not-subscribed"` or
    `"no-access"`.
  - `isFeatureSubscribed(company, feature)` gates individual nav items the
    same way via `company.subscribedFeatures`.
  - **When both gates fail, `"not-subscribed"` wins.** The company-level fact
    is the upstream blocker — telling a user to contact their admin is
    useless when the admin cannot grant a module the company never bought.
- **`src/app/feature-pages.tsx`** is the one place a `FeatureKey` binds to a
  page. It's typed `Record<FeatureKey, ReactElement>` — a **total** record, so
  adding a `FeatureKey` without adding its page here is a compile error, not a
  blank screen at runtime.
- **`src/app/guards/RequireModule.tsx`** gates a module workspace; **`src/app/guards/RequireFeature.tsx`**
  gates a single nav item inside an already-open module (a module can be
  `"open"` while one of its features still isn't on the company's plan). Both
  render their denial page (`NotSubscribedPage` / `NoAccessPage`) **in place
  at the requested URL** — neither ever redirects, so a permission problem
  doesn't masquerade as a broken link.

## Roles — the other axis

Grants answer *which systems may this person open*. A **role** answers *what may
they do to the account itself*, and the two are independent: an Owner granted
zero modules still administers billing, and a Member granted all five still
cannot invite anyone.

- **`src/shared/config/roles.ts`** owns `Role` (`Owner` > `Admin` > `Manager` >
  `Member`), `hasRoleAtLeast`, and `asRole` — which narrows an untrusted string
  to `Member`, the *least* privileged role, because an unreadable role must deny
  rather than grant. It lives in `shared/` (not `entities/platform`, which
  re-exports it) because the settings registry and the router guard both enforce
  it from below the `entities/` layer.
- **A settings section declares its own gate** via `minRole` in `settingsNav`
  (`shared/config/settings.ts`): Billing is `Owner`, Users & Roles and Audit Log
  are `Admin`, and everything that administers *your own* account (profile,
  appearance, notifications, security) is deliberately ungated — a role must
  never be able to lock someone out of their own password.
- **`src/app/guards/RequireRole.tsx`** enforces it on the route; the sidebar and
  command palette filter with `settingsNavFor(role)`. Hiding a row is
  presentation, not a gate — `/settings/users` typed into the address bar is
  denied by the guard (`NoPermissionPage`), in place, like every other denial in
  this app.

This was missing for a while, and the hole was exactly as bad as it sounds: the
mock backend stamped **every** login `role: "Member"` (including the owner's) and
nothing read the field, so the HR officer could open Users & Roles and Billing.
If you add a settings section that administers the tenant, give it a `minRole`.

## Guardrails — exhaustive Records, not switches

Three places bind a `ModuleKey`/`FeatureKey` to real content, and all three
are typed as **total `Record`s**, not a `switch` with a `default:`:

- `src/app/feature-pages.tsx` — `Record<FeatureKey, ReactElement>`.
- `src/pages/DashboardPage.tsx` — `moduleDashboards: Record<ModuleKey, () => ReactElement>`.
- `src/pages/ReportsPage.tsx` — `reportsContentByModule: Record<ModuleKey, () => ReactElement>`.

This isn't stylistic. Earlier in this project, before these were `Record`s,
**every module's dashboard silently rendered the same hardcoded numbers**
(nobody noticed a new module had no dashboard of its own), and worse,
`ReportsPage` **leaked Payroll's financial data into HR and Time — across a
denied access gate**: a user explicitly denied the Payroll module could open
HR → Reports or Time → Reports and read the payroll register anyway, because
all three modules fell through to the same shared branch.

A total `Record<ModuleKey, …>` / `Record<FeatureKey, …>` makes that class of
bug a **compile error**: TypeScript refuses to build until every key in the
union has its own entry, so adding an 8th module or a new `FeatureKey`
*forces* you to write its dashboard/reports/page before `tsc -b` will pass —
there is no runtime path where it silently reuses someone else's markup.

**Do not defeat this** by changing any of the three to:
- `Partial<Record<...>>` (brings back the missing-key blank screen),
- a `switch` with a `default:` fallback (brings back the shared-branch leak),
- a `null` / empty stub "just to make it compile" (ships a page nobody wrote),
- or `@ts-ignore` / `as any` on the assignment (defeats the whole point).

If a module genuinely has no reports yet, give it its own case that renders a
real `EmptyState`, not `null` and not a borrowed branch. (All five have real
reports today, so no such case currently exists — write one rather than
reaching for a `default:`.)

## Adding a page / adding a system

- **New page inside an existing module** — add a `FeatureKey`, its
  `ModuleNavItem` (`path`/`label`/`icon`) to that module's `nav` in
  `shared/config/modules.ts`, and its entry in `feature-pages.tsx`. The
  sidebar, palette, and routes update themselves.
- **New system** — add a `ModuleDef` to `modules` in
  `shared/config/modules.ts` (key, name, description, icon, `defaultPath`,
  `nav`), then bind each of its `FeatureKey`s to a page in `feature-pages.tsx`,
  and give it its own case in `moduleDashboards` (`DashboardPage.tsx`) and
  `reportsContentByModule` (`ReportsPage.tsx`). **Never edit the router for
  this** — `app/App.tsx` generates one route subtree per module by mapping
  over `modules`. Skip any of the three `Record`s above and `tsc -b` fails
  with exactly the missing key — that error message is the checklist.

## The pub-sub store pattern

Cross-route state uses a **singleton pub-sub store** — no React Context. Each is
one module with a module-level value, a `Set` of listeners + `notify()`, mutator
functions, and a `useX()` hook that subscribes/unsubscribes. Used by
`shared/lib/toast.ts`, `shared/lib/command-palette.ts`, `entities/user`, and
`entities/company`. Copy an existing one when adding state.

## Conventions

- **Styling** — Tailwind utilities only; merge classes with `cn()` from
  `@/shared/lib/utils`. Variants use `cva`. No inline styles except dynamic
  values.
- **Design tokens** — Colors are HSL CSS variables in `src/app/styles/index.css`,
  consumed as `hsl(var(--token))`. The system is near-monochrome (Vercel/Geist):
  `--primary` is **ink**, not a brand colour — near-black in light, near-white in
  dark — so the primary button is monochrome. See `DESIGN_SYSTEM.md`.
- **Colour is signal, never decoration.** The module hue
  (`--accent-h`/`--accent-s`, published by `AppLayout` from the registry) is used
  *only* where it carries information: the rail on the active sidebar row, icon
  chips, the page eyebrow, and chart/data marks. Use the `hue` / `hue-ink`
  Tailwind colours (`bg-hue`, `text-hue-ink`, `border-hue/25`) — don't hand-write
  `bg-[hsl(var(--accent-h)_...)]`. There is **no hero band**; `PageHero` is a flat
  header with a hairline rule.
- **Elevation is a border, not a shadow.** `Card` has no shadow — a surface step
  plus a hairline reads as elevation, and a shadow is invisible on the true-black
  dark page anyway. `shadow-elevated` is only for things that genuinely float
  (dialog, dropdown, popover, tooltip, toast, mobile drawer).
- **Status colours have three values, not one.** `--present`/`--absent`/`--late`
  are the *solid* (dots, bars, filled chips); `--*-muted` is the tint; and
  **`--*-ink` is text on that tint**. Text must use the `ink` variant
  (`text-late-ink`, not `text-late`): the solid amber measures ~2.5:1 as text and
  fails AA outright. This bug shipped once already.
- **Numbers wear `.figure`** (Geist Mono + `tabular-nums`). Every money value,
  count, percentage, and ISO date. Proportional digits make a peso column jitter
  as values change and stop the digits lining up down the column.
- **Never apply `italic`.** Geist ships no italic axis, so it renders as a
  synthesised slant.
- **Theming** — `useTheme()` (`shared/lib/theme.ts`) toggles light/dark/system
  and persists to `localStorage`. Switch from the header or the command palette.
- **Routing** — Always use React Router `<Link>`/`<NavLink>`, never raw `<a>`,
  for in-app navigation.
- **Accessibility** — Icon-only controls need an `aria-label`; toggle/tab groups
  use `role="radiogroup"`/`role="radio"`/`aria-checked`; decorative elements get
  `aria-hidden`. Focus: `focus-visible:ring-2 focus-visible:ring-ring`.
- **Currency** — `peso()` / `pesoK()` live in `@/shared/lib/currency`. They
  used to live inside `entities/payroll`, but a currency formatter isn't
  payroll's domain — Accounting, Fleet, and Inventory need peso formatting
  too. Import from `shared/lib/currency`; don't write a second formatter.

## Testing

Vitest + React Testing Library: `npm test` (or `npx vitest run`). Component
tests live next to the component (`Foo.tsx` / `Foo.test.tsx`).

- **Every module dashboard/reports test must assert what it renders AND what
  it must not render.** Because `DashboardPage`/`ReportsPage` are shared
  across all five modules (see **Guardrails** above), a test that only
  checks its own module's content would pass even if the exhaustive-`Record`
  guard were weakened back into a shared branch. Pair every positive
  assertion with a negative one from a *different* module, e.g. rendering
  `/m/hr/reports` and asserting `queryByText("Payroll Register")` is
  `not.toBeInTheDocument()`.
- **The negative-assertion string must be an exact match for what the other
  module actually renders.** `screen.queryByText()` matches exactly by
  default — a near-miss string (wrong case, extra word, paraphrase) silently
  matches nothing and the assertion passes for the wrong reason, giving no
  protection at all. This exact bug — a negative assertion that didn't match
  the real foreign-module markup — was found and fixed **twice** in this
  codebase. When writing one, copy the literal string from the other
  module's source, don't retype it from memory.

## Branding

Branded as **EMS** — Enterprise Management System. The wordmark is the short
form "EMS" (AuthShell, Sidebar, PlainHeader, `use-document-title.ts`); the
expanded name appears in the `<title>` in `index.html`.
The app mark is `public/images/logo-mark.svg` — the same lucide `ShieldCheck`
glyph the in-app lockup draws, on the monochrome ink tile (ink, not a brand
hue). `favicon.png` (512) and `apple-touch-icon.png` (180) are rasterized
**from** that SVG, so re-render both if you change it, and bump the `?v=`
query in `index.html` so browsers drop the cached icon. `theme-color` there
tracks the tile fill. The auth screens keep a "Powered by RAG IT Solutions"
credit (`shared/ui/PoweredBy`, `public/images/rag.png`).

## Demo accounts

The dev mock auth (`mock/mock-auth.ts`) accepts any password and seeds a
shared tenant, Acme Corporation, subscribed to **four of the five** systems at
₱8,000 each (₱32,000/month): Payroll, Accounting, Human Resource, and
Inventory & Purchasing. It deliberately does **not** subscribe to Fleet
Maintenance — that gap is what keeps the `not-subscribed` upsell state
reachable by every demo account, not just the ones missing a grant, and it
gives Billing & Subscription something real to sell. **Always leave at least
one system unsubscribed**, or that whole denial branch becomes unreachable in
dev.

Fleet is one click away: open `/settings/billing` and toggle it on. That writes
a new company through `setCurrentCompany`, and because every gate reads the
store live, Fleet appears in the module selector and sidebar immediately — the
best demo of the subscription model in the app. (The mock backend reseeds the
company on sign-in, so the toggle lasts until the next sign-in.)

Per-account access is `getModuleAccess(user, company, key)` applied to that
seed, module by module:

| Email | Role | Granted modules | payroll | accounting | hr | fleet | inventory |
|---|---|---|---|---|---|---|---|
| `owner@demo.com` | Owner | all 5 | open | open | open | not-subscribed | open |
| `hr@demo.com` | Manager | hr only | no-access | no-access | open | not-subscribed | no-access |
| `staff@demo.com` | Member | *(none)* | no-access | no-access | no-access | not-subscribed | no-access |

**These three are the whole roster.** `platformUsers` (`entities/platform/data.ts`)
seeds exactly them — Users & Roles lists the accounts that can actually sign in
and nothing else. It used to list fourteen invented logins, which made that page
a lie: revoke every module from "Mateo Ramos" and nothing anywhere changed,
because no such credential existed. Don't re-add decorative users; a row there
is a promise that the switches next to it do something.

- **`owner@demo.com`** — the 4 subscribed-and-granted systems open normally;
  Fleet shows `not-subscribed` (Acme never bought it, so no grant can open it).
- **`hr@demo.com`** — only Human Resource is both subscribed and granted, so
  only it opens. Payroll/Accounting/Inventory are subscribed by the company but
  not granted to this user → `no-access` ("contact your administrator"). Fleet
  is still `not-subscribed` regardless of grants.
- **`staff@demo.com`** — granted nothing, so every module is denied: the 4
  subscribed ones as `no-access`, Fleet as `not-subscribed`. The module
  selector shows every card locked → the "No systems available" empty state.

Any other email falls back to the same grants **and role** as `owner@demo.com`
(`grantsFor()` / `roleFor()` in `mock/mock-auth.ts` default to all modules and
`Owner` for unrecognized emails — a demo tenant of one who must be able to reach
Billing).

**Grants edited in Users & Roles are real.** `/settings/users` writes through
`entities/platform/roster.ts` (a localStorage-backed pub-sub store keyed by
email), and `SignInPage` reads it back over whatever the mock returned. So
revoking Human Resource from `hr@demo.com` and signing in as them actually locks
them out — the page is the control, not a picture of one. Editing your *own* row
also updates the live session immediately, since the sidebar and module selector
read the session, not the store. A real backend deletes `roster.ts` and stores
grants on the user row.

## Routes

| Path | Renders |
|---|---|
| `/` | Redirects to `/modules` |
| `/modules` | `ModuleSelectorPage` — pick a system |
| `/m/:key` | Redirects to that module's `defaultPath` |
| `/m/:key/:page` | The workspace page for that module's nav item, e.g. `/m/payroll/payslips`. Renders `NotSubscribedPage` or `NoAccessPage` in place (no redirect) if the two-gate check fails |
| `/settings` | `SettingsPage` |
| `/sign-in` · `/register` · `/forgot-password` | Public auth screens |
| `*` | Not-found placeholder |

`:key` and `:page` aren't real router params — `app/App.tsx` generates one
static route per entry in the `modules` registry, so an unknown module key
falls through to `*` rather than reaching a guard.
