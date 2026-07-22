# Subscription-Gated Module Access — Design

**Date:** 2026-07-13
**Status:** Approved, ready for planning

---

## 1. What we are building

Today `subscription_payroll` is a single-shell app: sign in, land on one flat sidebar
holding every payroll page. Everything is one system.

We are turning it into a **module-first suite**, modelled on the EMS project's
architecture: sign in, land on a **module selector**, pick a system, and work inside
that system's isolated workspace with its own sidebar.

The difference from EMS: access is not granted by an admin alone. It is gated by
**what the customer's company has subscribed to**.

We adopt EMS's *pattern* (a config-driven module registry that derives cards, routes,
sidebar, and guards from one file). We do **not** fork EMS's code — this is built in
place in `subscription_payroll`, keeping its existing stack (React 18, Vite 6,
Tailwind 3, Feature-Sliced Design) and its existing payroll pages and design system.

---

## 2. The module map

Four subscribable systems, each owning sub-modules. Today's pages regroup as:

| System (card) | Key | Sub-modules |
|---|---|---|
| Payroll | `payroll` | Payroll runs, Payslips, Loans, Compliance, Reports |
| HR | `hr` | Employees, Company Profile, Reports |
| Time & Projects | `time` | Attendance, Projects, Reports |
| Employee Self-Service | `ess` | My payslips, My attendance, Requests |

**Admin / Settings is always-on.** It is not a card, is not subscribable, and is exempt
from both access gates — so a company admin can never lock themselves out.

Reports and Dashboard are cross-cutting: each system renders its own scoped view rather
than there being one global Reports page.

**Feature keys are scoped to their module.** Because "Reports" appears under three systems,
a bare `reports` key would be ambiguous. Feature keys are therefore namespaced —
`payroll.reports`, `hr.reports`, `time.reports` — and all three may resolve to the same
`ReportsPage` component, which reads the active module from the route and scopes its data
accordingly. `ModuleKey` and `FeatureKey` are both string-literal unions derived from the
registry, so a typo is a type error rather than a silent 404.

The registry lives in **`src/shared/config/modules.ts`** (FSD-idiomatic; EMS's
equivalent is `src/config/modules.ts`). Each entry declares: key, name, description,
icon, default landing path, and a `nav` array of sub-modules. Adding, renaming, or
removing a system is an edit to this one file — the selector cards, routes, sidebar,
and access checks all derive from it. No system detail is hardcoded anywhere else.

---

## 3. Data model

Three concepts, deliberately separate.

### Company (new — `src/entities/company`)

The tenant. What the customer *bought*.

```ts
type Company = {
  id: string
  name: string
  subscribedModules: ModuleKey[]
  subscribedFeatures: FeatureKey[]   // feature-level layer, one level down
}
```

### User (extend `src/entities/user`)

What the admin *granted* this person.

```ts
type AuthUser = {
  // ...existing fields
  companyId: string
  grantedModules: ModuleKey[]
}
```

### Access rule (new — `src/entities/subscription/lib/access.ts`)

One pure function, `getEffectiveAccess(user, company)`:

```
canOpen(module) = company.subscribedModules.includes(module)
               && user.grantedModules.includes(module)
```

**Two gates, two distinct denial reasons.** "Your company hasn't subscribed to Payroll"
and "You don't have access to Payroll" are different problems with different fixes; a
user shown the wrong one will go bother the wrong person. The function therefore returns
a reason, not just a boolean:

```ts
type ModuleAccess =
  | { state: 'open' }
  | { state: 'not-subscribed' }
  | { state: 'no-access' }
```

Precedence when both fail: **`not-subscribed` wins**. The company-level fact is the
upstream blocker — telling a user to contact their admin is useless when the admin
cannot grant a module the company never bought.

### Feature-level gating

Uses the same shape one level down. A nav item whose feature is not in
`company.subscribedFeatures` renders **locked in the sidebar** rather than disappearing,
so the upsell stays visible.

Because billing is out of scope (§6), seed data grants **all** features of any subscribed
system. The plumbing exists; nothing is half-locked on day one.

---

## 4. Routing and screens

```
/sign-in                    existing auth, unchanged
/modules                    NEW — module selector (post-login landing)
/m/:moduleKey               module workspace; redirects to its default sub-module
/m/:moduleKey/<feature>     a sub-module page, inside that module's sidebar
/admin/settings             always-on, outside the module system
```

After sign-in the user lands on `/modules`, **not** a dashboard.

### Selector card states

| State | Condition | Rendering |
|---|---|---|
| Open | subscribed **and** granted | Normal card, clickable |
| Not subscribed | company lacks the module | Dimmed, lock icon, "Your company hasn't subscribed" |
| No access | subscribed but not granted | Dimmed, "Contact your administrator" |

Clicking a locked card raises a toast with the matching reason. A user with **zero**
accessible systems gets a dedicated empty state with a sign-out action — not an empty grid.

### Layout

`AppLayout` stops owning a hardcoded sidebar. It reads `:moduleKey` from the route, looks
the module up in the registry, and renders that module's `nav`. The header gains a
"Switch system" control back to `/modules`.

### Guard

A new `RequireModule` guard wraps every `/m/:moduleKey/*` route. On denial it **renders the
matching denial page in place — it does not redirect.** A redirect makes a permission
problem look like a broken link. An unknown `:moduleKey` renders not-found.

`RequireAuth` (existing) is unchanged and still wraps everything authed.

### The existing pages

`EmployeesPage`, `PayrollPage`, `PayslipsPage`, `LoansPage`, `CompliancePage`,
`AttendancePage`, `ProjectsPage`, `ReportsPage`, `CompanyProfilePage` **keep their current
markup and design system**. They are not rewritten. The only change is which sidebar they
render under and which route path reaches them. `SelfServicePage` (currently unrouted)
becomes the ESS module's landing page.

---

## 5. Error handling

- **Unknown `:moduleKey`** → not-found page (not a redirect).
- **Denied module** → `NotSubscribedPage` or `NoAccessPage`, rendered in place.
- **No company loaded for a user** → treat as zero subscriptions; the selector shows the
  empty state. **Never fail open** — a missing company must not be read as "unrestricted."
- **Stale access after a subscription changes** → the guard evaluates on every render from
  the live user/company stores, so a revoked module denies on the next navigation rather
  than only at next sign-in.
- **Zero accessible modules** → dedicated empty state with sign-out.

---

## 6. Scope boundary — explicitly NOT included

- No billing, checkout, pricing page, plan tiers, seat counts, or invoices.
- No payment provider.
- No self-serve upgrade path. Locked cards inform; they do not sell.
- No backend. Subscriptions are **seed data in the mock layer**, flipped by hand to demo
  each state. Rides the existing mock/localStorage auth.
- No per-action permissions (read-only vs. write) inside a module. Access is binary.

---

## 7. Testing

The repo has **no test runner today** — this work adds **Vitest** (+ `@testing-library/react`,
jsdom), matching the setup EMS uses.

Coverage:

1. **`getEffectiveAccess`** — unit tests over all four combinations:
   subscribed+granted → `open`; subscribed only → `no-access`; granted only →
   `not-subscribed`; neither → `not-subscribed` (precedence assertion).
2. **`RequireModule`** — render test asserting a denied module shows the denial page and
   **not** the workspace, for each denial reason.
3. **Selector** — render test asserting the three card states given seeded company/user pairs.
4. **Registry-derived routing** — a module added to the registry produces a reachable route
   without touching the router.

---

## 8. Success criteria

- Signing in lands on `/modules` with four cards in correct states per seed data.
- Entering a subscribed+granted module shows only that module's sidebar.
- Deep-linking a denied module renders the correct denial page, in place, at that URL.
- Adding a fifth system built from **existing** pages requires editing **only**
  `shared/config/modules.ts`. A system introducing a genuinely new page also needs one
  line in `app/feature-pages.tsx` binding the new feature key to its component — that
  binding is type-checked (`Record<FeatureKey, ReactElement>` is total), so a missing
  entry is a compile error, not a blank screen. **No router edit, ever.**
- `npx tsc -b` and `npx vite build` pass; Vitest suite green.
