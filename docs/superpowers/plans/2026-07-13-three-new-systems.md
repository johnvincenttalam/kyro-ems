# Accounting, Fleet Maintenance, Inventory & Purchasing — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Take the module-first suite from four systems to seven, adding Accounting, Fleet Maintenance, and Inventory & Purchasing as fully-built modules with their own pages, mock data, dashboards, and reports.

**Architecture:** `src/shared/config/modules.ts` is the single source of truth — the selector, routes, sidebar, palette, and both access gates all derive from it. Adding a system = a registry edit + one line per page in `src/app/feature-pages.tsx`. **No router edit, ever.**

**Tech Stack:** React 18, Vite 6, TypeScript 5.7 (strict), React Router 7, Tailwind 3, lucide-react, Vitest + @testing-library/react.

**Spec:** `docs/superpowers/specs/2026-07-13-three-new-systems-design.md`

## Global Constraints

- **FSD layering.** Imports point downward only: `app → pages → widgets → features → entities → shared`. Never upward.
- **Path alias `@/*` → `src/*`.** Always.
- **Styling:** Tailwind utilities only; merge with `cn()` from `@/shared/lib/utils`. Reuse the existing primitives — `PageHero`, `StatCard`, `Card`, `Table`, `Badge`, `EmptyState`. **No new UI vocabulary, no redesign.** Match `src/pages/PayrollPage.tsx` and `src/pages/EmployeesPage.tsx` for look and structure.
- **Routing:** React Router `<Link>`/`<NavLink>`, never a raw `<a>`. Never hardcode a `/m/...` path — always `modulePath(key, path)`.
- **Denials render in place, never redirect. Never fail open.**
- **No `any`.** No `@ts-ignore`.
- **No comments explaining *what* code does.** Only *why*, when non-obvious.
- **Verification gate, every task**, from the project root `D:\Workspace\subscription_payroll`: `npx tsc -b`, `npx vite build`, `npx vitest run` must ALL pass. Existing tests must not regress; update one only when its expected behavior legitimately changed, and never weaken it.

## The guardrails you will meet

`src/pages/DashboardPage.tsx` and `src/pages/ReportsPage.tsx` are each an **exhaustive** `Record<ModuleKey, …>`. `src/app/feature-pages.tsx` is an exhaustive `Record<FeatureKey, ReactElement>`. The instant Task 1 adds three module keys and sixteen feature keys, **`tsc` will fail** until every new module has its own dashboard content, its own reports content, and a page bound to every feature key.

This is by design. Earlier in this project, every dashboard silently rendered identical numbers, and `ReportsPage` leaked Payroll's financials into HR and Time **across a denied access gate**. The compiler now makes that impossible. Do not defeat it — no `Partial<>`, no fallback `default:`, no `null` stub.

**Task 1 will therefore leave the build RED.** That is expected and correct: Task 1 defines the contract, Tasks 2-4 satisfy it. Task 1's own verification gate is relaxed accordingly (see its steps). Tasks 2-4 each restore the build to green for their own module.

---

### Task 1: Registry, seed, and entity layers

Defines the contract the next three tasks satisfy. Also builds all three mock-data layers up front, so the page tasks are pure UI work and can't disagree about the domain model.

**Files:**
- Modify: `src/shared/config/modules.ts`
- Modify: `src/shared/config/modules.test.ts`
- Modify: `mock/mock-auth.ts`
- Create: `src/entities/accounting/{model.ts,data.ts,index.ts}`
- Create: `src/entities/fleet/{model.ts,data.ts,index.ts}`
- Create: `src/entities/inventory/{model.ts,data.ts,index.ts}`

**Interfaces:**
- Consumes: existing `ModuleKey`, `FeatureKey`, `ModuleDef`, `ModuleNavItem`.
- Produces: `ModuleKey` gains `"accounting" | "fleet" | "inventory"`; 16 new `FeatureKey`s; the three entity barrels.

- [ ] **Step 1: Read the existing registry and one entity layer**

Read `src/shared/config/modules.ts` in full, and `src/entities/payroll/{model.ts,data.ts,index.ts}` — the latter is your template for the three new entity layers. Match its shape: typed interfaces in `model.ts`, plain mock arrays + derived helpers in `data.ts`, named re-exports in `index.ts`.

- [ ] **Step 2: Add the three modules to the registry**

Add to the `ModuleKey` union: `"accounting" | "fleet" | "inventory"`.

Add these 16 `FeatureKey`s:

```ts
| "accounting.dashboard" | "accounting.accounts" | "accounting.journal" | "accounting.invoices" | "accounting.reports"
| "fleet.dashboard" | "fleet.vehicles" | "fleet.workorders" | "fleet.fuel" | "fleet.reports"
| "inventory.dashboard" | "inventory.items" | "inventory.movements" | "inventory.requests" | "inventory.suppliers" | "inventory.reports"
```

Append three `ModuleDef`s to `modules`, each with `defaultPath: "dashboard"` and a Dashboard as its FIRST nav item (matching every existing module):

| Module | key | name | nav (label → path) |
|---|---|---|---|
| Accounting | `accounting` | `Accounting` | Dashboard→`dashboard` · Chart of Accounts→`accounts` · Journal Entries→`journal` · Invoices→`invoices` · Reports→`reports` |
| Fleet | `fleet` | `Fleet Maintenance` | Dashboard→`dashboard` · Vehicles→`vehicles` · Work Orders→`workorders` · Fuel & Trips→`fuel` · Reports→`reports` |
| Inventory | `inventory` | `Inventory & Purchasing` | Dashboard→`dashboard` · Items→`items` · Stock Movements→`movements` · Purchase Requests→`requests` · Suppliers→`suppliers` · Reports→`reports` |

Pick sensible lucide icons (e.g. `Calculator`/`BookOpen`/`FileText`, `Truck`/`Wrench`/`Fuel`, `Package`/`ArrowLeftRight`/`ShoppingCart`/`Contact`). Give each module a one-line `description` for its selector card.

- [ ] **Step 3: Update the registry test**

`src/shared/config/modules.test.ts` asserts the exact module list. Update it to the seven keys in order: `["payroll","hr","time","ess","accounting","fleet","inventory"]`. Do **not** weaken the assertion into a tautology — the other invariant tests (every feature namespaced under its module; every `defaultPath` points at a real nav item; every `FeatureKey` in exactly one nav) must still pass and now cover the new modules for free.

- [ ] **Step 4: Build `src/entities/accounting/`**

`model.ts`:
```ts
export type AccountType = "asset" | "liability" | "equity" | "income" | "expense";

export interface Account {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  balance: number;
}

export interface JournalLine {
  accountId: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  reference: string;
  memo: string;
  lines: JournalLine[];
  status: "draft" | "posted";
}

export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";

export interface Invoice {
  id: string;
  number: string;
  customer: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  status: InvoiceStatus;
}
```

`data.ts`: a realistic chart of accounts (~12-16 accounts across all five types), ~8 journal entries, ~10 invoices across all four statuses.

**Every journal entry MUST balance — sum of debits equals sum of credits.** Books that don't balance are worse than no accounting demo. Export a derived helper `journalTotals(entry)` returning `{ debit, credit }`, and derived aggregates the dashboard/reports will need (e.g. `trialBalance()`, `arAging()`, `totalReceivable`).

- [ ] **Step 5: Write a test proving the books balance**

Create `src/entities/accounting/data.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { journalEntries, journalTotals } from "@/entities/accounting";

describe("accounting seed data", () => {
  it("balances every journal entry (debits === credits)", () => {
    for (const entry of journalEntries) {
      const { debit, credit } = journalTotals(entry);
      expect(debit).toBeCloseTo(credit, 2);
    }
  });

  it("gives every journal entry at least two lines", () => {
    for (const entry of journalEntries) {
      expect(entry.lines.length).toBeGreaterThanOrEqual(2);
    }
  });
});
```

Run it. If the seed data doesn't balance, fix the DATA, not the test.

- [ ] **Step 6: Build `src/entities/fleet/`**

`model.ts`:
```ts
export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  type: string;
  status: "active" | "maintenance" | "retired";
  assignedDriver: string;
  odometer: number;
}

export interface WorkOrder {
  id: string;
  vehicleId: string;
  description: string;
  status: "pending" | "ongoing" | "completed";
  scheduledDate: string;
  completedDate: string | null;
  cost: number;
}

export interface FuelLog {
  id: string;
  vehicleId: string;
  date: string;
  litres: number;
  cost: number;
  odometer: number;
}

export interface Trip {
  id: string;
  vehicleId: string;
  driver: string;
  startTime: string;
  endTime: string;
  distanceKm: number;
}
```

`data.ts`: ~10 vehicles across all three statuses, ~12 work orders across all three statuses, ~15 fuel logs, ~12 trips. Drivers must be **real employee names from `@/entities/payroll`** — one workforce across the suite, not a separate people list. Export derived aggregates (e.g. `fleetStatusCounts()`, `openWorkOrders`, `fuelCostThisMonth`).

- [ ] **Step 7: Build `src/entities/inventory/`**

`model.ts`:
```ts
export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  contactNumber: string;
  email: string;
}

export interface Item {
  id: string;
  sku: string;
  name: string;
  category: string;
  uom: string;
  quantity: number;
  reorderLevel: number;
  unitCost: number;
  warehouse: string;
}

export interface StockMovement {
  id: string;
  itemId: string;
  type: "in" | "out" | "transfer" | "adjustment";
  quantity: number;
  reason: string;
  date: string;
}

export interface PurchaseRequestLine {
  itemId: string;
  quantity: number;
}

export interface PurchaseRequest {
  id: string;
  requester: string;
  department: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  lines: PurchaseRequestLine[];
}
```

`data.ts`: ~18 items (several **below reorder level** — the dashboard needs a low-stock story), ~20 stock movements across all four types, ~10 purchase requests across all three statuses, ~8 suppliers. Requesters must be real employee names from `@/entities/payroll`. Export derived aggregates (e.g. `lowStockItems()`, `stockValue()`, `pendingRequests`).

- [ ] **Step 8: Seed the subscriptions in `mock/mock-auth.ts`**

Read the file first. Update `DEMO_COMPANY`:
- `subscribedModules`: `["payroll","hr","time","inventory","fleet"]` — **NOT** `accounting`, **NOT** `ess`.
- `subscribedFeatures`: every feature of every subscribed module — so add all 6 `inventory.*` and all 5 `fleet.*` keys. Do **NOT** add any `accounting.*` or `ess.*` key.

Update `DEMO_GRANTS`: `owner@demo.com` gets all **seven** module keys. `hr@demo.com` stays `["hr"]`. `staff@demo.com` stays `[]`. The fallback for any other email gets all seven.

**This file is untyped JSON served by a Vite middleware — `tsc` will NOT catch a typo.** Cross-check every key string character-by-character against `modules.ts`. A typo silently grants nothing.

- [ ] **Step 9: Verify the contract is defined and the build is RED for the expected reason**

Run: `npx tsc -b`
Expected: **FAILS**, with `Property 'accounting'/'fleet'/'inventory' is missing` errors pointing at `src/pages/DashboardPage.tsx` and `src/pages/ReportsPage.tsx`, plus missing-key errors on `src/app/feature-pages.tsx` for the 16 new feature keys.

**This is success for Task 1** — the guardrails are demanding the content Tasks 2-4 will supply. Record the exact error list in your report.

Run: `npx vitest run` — the entity data tests must pass. Other suites may fail to typecheck; note which.

- [ ] **Step 10: Commit**

```bash
git add src/shared/config/modules.ts src/shared/config/modules.test.ts mock/mock-auth.ts src/entities/accounting src/entities/fleet src/entities/inventory
git commit -m "feat: add accounting, fleet, and inventory registry entries and mock data"
```

---

### Task 2: Accounting pages

**Files:**
- Create: `src/pages/AccountingAccountsPage.tsx`, `src/pages/AccountingJournalPage.tsx`, `src/pages/AccountingInvoicesPage.tsx`
- Create: `src/pages/AccountingAccountsPage.test.tsx` (or one combined accounting test file)
- Modify: `src/app/feature-pages.tsx` (bind the 5 `accounting.*` keys)
- Modify: `src/pages/DashboardPage.tsx` (add the `accounting` dashboard)
- Modify: `src/pages/ReportsPage.tsx` (add `accounting` reports content)

**Interfaces:**
- Consumes: `@/entities/accounting` (Task 1), `modulePath`, `moduleKeyFromPath`, `isFeatureSubscribed`, `useCurrentCompany`.
- Produces: three page components (default exports), plus accounting entries in the two exhaustive Records.

- [ ] **Step 1: Read your references**

Read `src/pages/PayrollPage.tsx` (page structure, `PageHero` + `StatCard` + table usage) and `src/pages/EmployeesPage.tsx` (list/table page). Read `src/pages/DashboardPage.tsx` and `src/pages/ReportsPage.tsx` in full — you are adding an entry to each one's exhaustive `Record<ModuleKey, …>`. Match their established internal pattern exactly; do not restructure them.

- [ ] **Step 2: Build the three pages**

- **Chart of Accounts** (`accounting.accounts`): a table of accounts — code, name, type (as a `Badge`), balance. Group or filter by type. Show total per type.
- **Journal Entries** (`accounting.journal`): a list of entries — date, reference, memo, status badge, and the debit/credit total (which balances). Expanding or a detail panel showing the lines is welcome but optional; a clear table is enough.
- **Invoices / AR** (`accounting.invoices`): a table — number, customer, issue date, due date, amount, status badge (draft/sent/paid/overdue, colour-coded per the existing status-colour convention). Stat tiles for total receivable and overdue count.

Use the peso formatting the existing pages use (check how `PayrollPage`/`ReportsPage` format currency and reuse that helper — do not invent a second one).

- [ ] **Step 3: Add Accounting's dashboard content**

In `DashboardPage.tsx`, add the `accounting` entry to the exhaustive Record. Its content must be **genuinely Accounting's** — e.g. stat tiles for Total Receivable, Overdue Invoices, Cash/Asset balance, Net Income; a trial-balance or account-type breakdown panel; a recent journal entries list. **It must NOT show payroll figures, headcount, attendance, vehicles, or stock.**

Quick links must go through `modulePath("accounting", …)` and be filtered by `isFeatureSubscribed` — copy exactly how the existing dashboards do it. A link that lands on a denial page is a bug.

- [ ] **Step 4: Add Accounting's reports content**

In `ReportsPage.tsx`, add the `accounting` entry. Accounting reports: Trial Balance, General Ledger, Income Statement, Balance Sheet, AR Aging. Content must be Accounting's own — **no payroll register, no remittances, no headcount, no attendance.**

- [ ] **Step 5: Bind the feature keys**

In `src/app/feature-pages.tsx`, add all five `accounting.*` keys: `accounting.dashboard` → `<DashboardPage />`, `accounting.reports` → `<ReportsPage />`, and the three new pages for the rest.

- [ ] **Step 6: Write the tests**

Cover, with **negative assertions** (this is the point):
- At `/m/accounting/dashboard`, the dashboard renders Accounting's content and does **NOT** render Payroll's (`"Net Payroll (this cutoff)"`), HR's (`"Headcount"`), Fleet's, or Inventory's markers.
- At `/m/accounting/reports`, reports renders Accounting's reports and **NOT** `"Payroll Register"`, `"Remittance"`, or `"Total net payroll"`.
- Each of the three pages renders its own core content.
- A dashboard quick link points at `/m/accounting/...`, never a flat path.

Render the pages inside `<MemoryRouter initialEntries={["/m/accounting/dashboard"]}>` and set the company store so features are subscribed (the quick links are feature-gated — an unset company denies everything and would make the assertion vacuous).

- [ ] **Step 7: Verify**

Run: `npx tsc -b` — the `accounting` missing-key errors must be GONE (fleet/inventory errors remain; that's Tasks 3-4).
Run: `npx vitest run` — your new tests pass; no existing test regresses.

- [ ] **Step 8: Commit**

```bash
git add src/pages/Accounting*.tsx src/pages/Accounting*.test.tsx src/app/feature-pages.tsx src/pages/DashboardPage.tsx src/pages/ReportsPage.tsx
git commit -m "feat: add the Accounting module's pages, dashboard, and reports"
```

---

### Task 3: Fleet Maintenance pages

Same shape as Task 2. **Read `src/pages/PayrollPage.tsx`, `DashboardPage.tsx`, and `ReportsPage.tsx` first** — you are adding an entry to each exhaustive Record and must match their pattern.

**Files:**
- Create: `src/pages/FleetVehiclesPage.tsx`, `src/pages/FleetWorkOrdersPage.tsx`, `src/pages/FleetFuelPage.tsx`, plus a test file
- Modify: `src/app/feature-pages.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/ReportsPage.tsx`

**Interfaces:** consumes `@/entities/fleet` (Task 1). Produces three pages + the `fleet` entries in both Records.

- [ ] **Step 1: Build the three pages**
- **Vehicles** (`fleet.vehicles`): table — plate number, model, type, status badge (active/maintenance/retired, colour-coded), assigned driver, odometer. Stat tiles: total vehicles, in maintenance, active.
- **Work Orders** (`fleet.workorders`): table — vehicle, description, status badge (pending/ongoing/completed), scheduled date, cost. Stat tiles: open work orders, overdue, total maintenance cost.
- **Fuel & Trips** (`fleet.fuel`): two sections — fuel logs (vehicle, date, litres, cost, odometer) and trips (vehicle, driver, start/end, distance). Stat tiles: fuel cost this month, litres consumed, distance travelled.

- [ ] **Step 2: Add Fleet's dashboard content** to `DashboardPage.tsx`'s Record. Fleet's own KPIs — vehicles active / in maintenance, open work orders, fuel cost, distance. **Not** payroll figures, headcount, or stock. Quick links via `modulePath("fleet", …)`, filtered by `isFeatureSubscribed`.

- [ ] **Step 3: Add Fleet's reports content** to `ReportsPage.tsx`'s Record. Fleet reports: Vehicle Utilization, Maintenance Cost, Fuel Consumption, Trip Log, Work Order Summary. **No payroll data.**

- [ ] **Step 4: Bind the five `fleet.*` feature keys** in `feature-pages.tsx`.

- [ ] **Step 5: Tests** — same negative-assertion pattern as Task 2: Fleet's dashboard/reports render Fleet's content and NOT Payroll's, HR's, Accounting's, or Inventory's. Quick links point at `/m/fleet/...`.

- [ ] **Step 6: Verify** — `npx tsc -b` (fleet errors gone; inventory errors remain), `npx vitest run` all green except the known inventory gap.

- [ ] **Step 7: Commit**

```bash
git add src/pages/Fleet*.tsx src/pages/Fleet*.test.tsx src/app/feature-pages.tsx src/pages/DashboardPage.tsx src/pages/ReportsPage.tsx
git commit -m "feat: add the Fleet Maintenance module's pages, dashboard, and reports"
```

---

### Task 4: Inventory & Purchasing pages — and the build goes GREEN

The last task. `tsc` must be fully clean when you're done.

**Files:**
- Create: `src/pages/InventoryItemsPage.tsx`, `src/pages/InventoryMovementsPage.tsx`, `src/pages/InventoryRequestsPage.tsx`, `src/pages/InventorySuppliersPage.tsx`, plus a test file
- Modify: `src/app/feature-pages.tsx`, `src/pages/DashboardPage.tsx`, `src/pages/ReportsPage.tsx`

**Interfaces:** consumes `@/entities/inventory` (Task 1). Produces four pages + the `inventory` entries in both Records.

- [ ] **Step 1: Build the four pages**
- **Items / Stock** (`inventory.items`): table — SKU, name, category, UOM, quantity, reorder level, unit cost, warehouse. **Visually flag items below reorder level** (a badge or row treatment — this is the page's whole point). Stat tiles: total items, low-stock count, total stock value.
- **Stock Movements** (`inventory.movements`): table — item, type badge (in/out/transfer/adjustment, colour-coded), quantity, reason, date.
- **Purchase Requests** (`inventory.requests`): table — requester, department, status badge (pending/approved/rejected), created date, line count / total. Stat tiles: pending requests, approved this month.
- **Suppliers** (`inventory.suppliers`): table — name, contact person, number, email.

- [ ] **Step 2: Add Inventory's dashboard content** to `DashboardPage.tsx`'s Record. Its own KPIs — total stock value, low-stock items, pending purchase requests, movements today. **Not** payroll, headcount, or fleet data. Quick links via `modulePath("inventory", …)`, filtered by `isFeatureSubscribed`.

- [ ] **Step 3: Add Inventory's reports content** to `ReportsPage.tsx`'s Record. Inventory reports: Stock On Hand, Low Stock / Reorder, Stock Movement Ledger, Purchase Request Summary, Supplier Spend. **No payroll data.**

- [ ] **Step 4: Bind the six `inventory.*` feature keys** in `feature-pages.tsx`.

- [ ] **Step 5: Tests** — same negative-assertion pattern. Inventory's dashboard/reports render Inventory's content and NOT any other module's.

- [ ] **Step 6: Verify — the full green gate**

Run: `npx tsc -b` — **must now exit 0.** Every module key and feature key is satisfied.
Run: `npx vite build` — must exit 0.
Run: `npx vitest run` — **every test must pass**, including all pre-existing ones.

- [ ] **Step 7: Walk the app — the real acceptance test**

`npm run dev`, then sign in as each account (any password):
1. **`owner@demo.com`** → the selector shows **seven** cards: Payroll, HR, Time & Projects, Inventory & Purchasing, Fleet Maintenance open; **Accounting** and **Employee Self-Service** locked with "not subscribed". Open Inventory → its own sidebar (6 items) → Items page shows low-stock flags. Open Fleet → its own sidebar. "Switch system" returns to `/modules`.
2. **`hr@demo.com`** → only HR open; Payroll/Time/Inventory/Fleet show "contact your administrator"; Accounting + ESS show "not subscribed".
3. Type `/m/accounting/journal` directly → the **not-subscribed** page renders at that URL (no redirect).

- [ ] **Step 8: Commit**

```bash
git add src/pages/Inventory*.tsx src/pages/Inventory*.test.tsx src/app/feature-pages.tsx src/pages/DashboardPage.tsx src/pages/ReportsPage.tsx
git commit -m "feat: add the Inventory & Purchasing module's pages, dashboard, and reports"
```

---

### Task 5: Docs

- [ ] **Step 1: Update `CLAUDE.md`** — it documents four modules and their routes. Update to seven: the module table, the route table, and the demo-account access matrix (which now has two unsubscribed systems). Keep it accurate and concise; do not pad.

- [ ] **Step 2: Verify** — `npx tsc -b`, `npx vite build`, `npx vitest run` all pass.

- [ ] **Step 3: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: document the seven-module suite"
```

---

## Out of scope — do not build

- No backend, no billing, no checkout.
- **No cross-module workflows.** An approved Purchase Request must NOT create a Stock Movement; a completed Work Order must NOT post a journal entry. Each system stands alone.
- No entry-creation forms; no double-entry validation engine (the seed data balances, that's all).
- No new UI primitives or design system changes.
