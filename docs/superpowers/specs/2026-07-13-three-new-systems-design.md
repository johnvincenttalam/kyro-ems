# Accounting, Fleet Maintenance, Inventory & Purchasing — Design

**Date:** 2026-07-13
**Status:** Approved, ready for planning
**Builds on:** `2026-07-13-subscription-module-access-design.md` (the module-first suite)

---

## 1. What we are building

The app is a module-first subscription suite with four systems (Payroll, HR, Time & Projects,
Employee Self-Service). This adds **three more**, taking it to seven:

| Key | System | Pages |
|---|---|---|
| `accounting` | Accounting | Dashboard · Chart of Accounts · Journal Entries · Invoices (AR) · Reports |
| `fleet` | Fleet Maintenance | Dashboard · Vehicles · Work Orders · Fuel & Trips · Reports |
| `inventory` | Inventory & Purchasing | Dashboard · Items / Stock · Stock Movements · Purchase Requests · Suppliers · Reports |

They are **built fresh**, native to this codebase's stack (React 18, Tailwind 3, Feature-Sliced
Design) and design system. The EMS project (`D:\Workspace\MY APPS\ems`) has working Inventory,
Procurement, Fleet, and Maintenance pages, but on an incompatible stack (React 19 / Tailwind v4 /
different folder convention). **We model Fleet and Inventory on EMS's domain spec — we do not port
its code.** Accounting has no prior art anywhere and is new domain modelling.

---

## 2. Why this is mostly a registry change

The module system already derives everything from `src/shared/config/modules.ts`: the selector
cards, the routes, the sidebar, the command palette, and both access gates. Adding a system is a
registry edit plus one line per new page in `src/app/feature-pages.tsx`. **No router edit.** That
claim is enforced by an existing test.

So the work is not the plumbing. The work is **16 pages and 3 entity layers**.

---

## 3. The two guardrails, doing their job

Two shared pages are typed as **exhaustive** `Record<ModuleKey, …>`:

- `src/pages/DashboardPage.tsx`
- `src/pages/ReportsPage.tsx`

The moment three `ModuleKey`s are added, **`tsc` fails** until each new module has its own
dashboard content and its own reports content. This is deliberate: it was built precisely because
earlier in this project every dashboard silently showed identical numbers, and `ReportsPage`
leaked Payroll's financials into HR and Time — across a denied access gate.

**Consequence for this work: each of the three new modules MUST have genuinely distinct dashboard
and reports content.** Not a retitled clone. The compiler will not let us skip it, and the tests
must assert it with negative assertions (module A's dashboard does NOT render module B's content).

`src/app/feature-pages.tsx` is likewise a total `Record<FeatureKey, ReactElement>` — a new feature
key without a page is a compile error, not a blank screen.

---

## 4. Domain model

New mock-data entity layers under `src/entities/`, matching the existing `entities/payroll` shape
(plain typed mock arrays + derived helpers, no API layer).

### `entities/accounting`
- **Account** — id, code, name, type (`asset | liability | equity | income | expense`), balance
- **JournalEntry** — id, date, reference, memo, lines[], status (`draft | posted`)
- **JournalLine** — accountId, debit, credit
- **Invoice** — id, number, customer, issueDate, dueDate, amount, status (`draft | sent | paid | overdue`)

Invariant worth honouring in the mock data: **journal entries balance** (sum of debits = sum of
credits). An accounting demo whose books don't balance is worse than no accounting demo.

### `entities/fleet`
- **Vehicle** — id, plateNumber, model, type, status (`active | maintenance | retired`), assignedDriver, odometer
- **WorkOrder** — id, vehicleId, description, status (`pending | ongoing | completed`), scheduledDate, completedDate, cost
- **FuelLog** — id, vehicleId, date, litres, cost, odometer
- **Trip** — id, vehicleId, driver, startTime, endTime, distanceKm

### `entities/inventory`
- **Item** — id, sku, name, categoryId, uom, quantity, reorderLevel, unitCost, warehouseId
- **StockMovement** — id, itemId, type (`in | out | transfer | adjustment`), quantity, reason, date
- **PurchaseRequest** — id, requester, department, status (`pending | approved | rejected`), createdAt, lines[]
- **Supplier** — id, name, contactPerson, contactNumber, email

Employees for Fleet drivers and PR requesters reuse the existing `entities/payroll` employee data —
one workforce across the suite, not three disconnected people lists.

---

## 5. Subscription seed

`mock/mock-auth.ts` — the demo company (`Acme Corporation`) subscribes to:

**Payroll · HR · Time & Projects · Inventory & Purchasing · Fleet Maintenance**

It does **NOT** subscribe to **Accounting** or **Employee Self-Service**. Two unsubscribed systems
on a seven-card grid keeps the "not subscribed" upsell state visible — which is the state the
selector exists to communicate.

Demo accounts (any password):

| Account | Granted | Sees |
|---|---|---|
| `owner@demo.com` | all 7 | 5 open · Accounting + ESS **not-subscribed** |
| `hr@demo.com` | `hr` | HR open · Payroll/Time/Inventory/Fleet **no-access** · Accounting + ESS **not-subscribed** |
| `staff@demo.com` | none | "No systems available" empty state |

Feature keys: the company subscribes to **all** features of each subscribed module (no half-locked
modules by default), matching the existing seed's convention.

---

## 6. Scope boundary — NOT included

- **No backend.** Mock data only, same as every existing module.
- **No billing / checkout / pricing.** Unchanged from the base design.
- **No cross-module workflows.** Notably: an approved Purchase Request does **not** create a Stock
  Movement, and a completed Work Order does **not** post a journal entry. EMS wires
  Procurement → Inventory; we do not. Each system stands alone. Wiring them is future work and
  should be its own spec.
- **No double-entry enforcement engine.** Journal entries balance *in the seed data*; there is no
  validation preventing an unbalanced entry, because there is no entry-creation form.
- **No new UI vocabulary.** Reuse `PageHero`, `StatCard`, and the existing table/card/badge
  primitives. No new design system.

---

## 7. Testing

Extending the established patterns — every one of these exists today for the current four modules
and must hold for all seven:

1. **Registry invariants** — every `FeatureKey` appears in exactly one module's `nav`; every
   `defaultPath` points at a real nav item; the module list matches expectation.
2. **Dashboard distinctness** — each new module's dashboard renders ITS content and **not** another
   module's. Negative assertions required. This is the test that catches "all seven dashboards are
   identical".
3. **Reports distinctness** — likewise. Specifically: Accounting's reports must not surface in
   Fleet or Inventory, and Payroll's financial figures must not surface in any of the three new
   modules.
4. **Feature gate, all routes** — for every `FeatureKey` (now ~34): with the module subscribed and
   granted but that one feature unsubscribed, deep-linking its route renders the denial **in place**
   (URL unchanged) and never the page. Fails closed with no company.
5. **Registry-derived routing** — a synthetic module added to the registry is reachable with no
   router edit.

## 8. Success criteria

- The selector shows **seven** cards in correct states per the seed.
- Each new system opens to its own sidebar and its own distinct dashboard.
- No new module's Reports page shows another module's data.
- `npx tsc -b`, `npx vite build`, and the full Vitest suite all pass.
- Adding an eighth system still requires no router edit.
