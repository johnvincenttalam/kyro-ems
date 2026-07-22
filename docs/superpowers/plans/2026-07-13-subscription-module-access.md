# Subscription-Gated Module Access — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the single-shell payroll app into a module-first suite where signing in lands on a module selector, and a system opens only if the user's company subscribed to it *and* the admin granted it.

**Architecture:** One config-driven module registry (`shared/config/modules.ts`) is the single source of truth — the selector cards, the routes, the sidebar, and the access guard are all derived from it. Access is a pure function over two independent facts: what the company bought (`Company.subscribedModules`) and what the admin granted (`AuthUser.grantedModules`). Existing payroll pages are re-parented under `/m/:moduleKey/*`, not rewritten.

**Tech Stack:** React 18, Vite 6, TypeScript 5.7 (strict), React Router 7, TailwindCSS 3.4, lucide-react. Adds Vitest 3 + @testing-library/react 16 + jsdom (no test runner exists today).

**Spec:** `docs/superpowers/specs/2026-07-13-subscription-module-access-design.md`

## Global Constraints

- **Feature-Sliced Design layering.** Imports point *downward only*: `app → pages → widgets → features → entities → shared`. Never import upward. Convention-only (no ESLint boundaries plugin) — the reviewer enforces it.
- **Path alias `@/*` → `src/*`.** Always use it; never deep relative paths that climb layers.
- **Styling:** Tailwind utilities only. Merge classes with `cn()` from `@/shared/lib/utils`. Variants use `cva`. No inline styles except dynamic values.
- **Cross-route state uses the singleton pub-sub store pattern** — module-level value + `Set` of listeners + `notify()` + a `useX()` hook. No React Context. Copy `src/entities/user/model.ts` when adding one.
- **Routing:** always `<Link>`/`<NavLink>` from react-router-dom, never raw `<a>` for in-app navigation.
- **Accessibility:** icon-only controls need `aria-label`; decorative elements get `aria-hidden`; focus rings are `focus-visible:ring-2 focus-visible:ring-ring`.
- **Never fail open.** A missing company, unknown module key, or malformed storage must deny access, never grant it.
- **Verification gate for every task:** `npx tsc -b` then `npx vite build` must both pass, run from the project root (from `src/`, `tsc -b` fails with TS5083). From Task 1 onward `npx vitest run` must also pass.
- **No comments explaining *what* code does.** Only explain *why*, and only when non-obvious.

---

### Task 1: Module registry

The single source of truth. Every later task reads from this file. Pure data + two lookups, no React.

**Files:**
- Create: `src/shared/config/modules.ts`
- Create: `src/shared/config/modules.test.ts`
- Modify: `package.json` (add Vitest)
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `ModuleKey`, `FeatureKey`, `ModuleNavItem`, `ModuleDef`, `modules: ModuleDef[]`, `getModule(key: string): ModuleDef | undefined`, `modulePath(key: ModuleKey, path?: string): string`, `moduleKeyFromPath(pathname: string): ModuleKey | undefined`.

- [ ] **Step 1: Install the test runner**

```bash
npm install -D vitest@^3 @testing-library/react@^16 @testing-library/jest-dom@^6 @testing-library/user-event@^14 jsdom@^25
```

- [ ] **Step 2: Add the test scripts to `package.json`**

In the `"scripts"` block, add:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 3: Create `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
  },
});
```

- [ ] **Step 4: Create `src/test/setup.ts`**

```ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 5: Write the failing test — `src/shared/config/modules.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { modules, getModule, modulePath } from "@/shared/config/modules";

describe("module registry", () => {
  it("declares the four subscribable systems", () => {
    expect(modules.map((m) => m.key)).toEqual(["payroll", "hr", "time", "ess"]);
  });

  it("gives every module a non-empty nav", () => {
    for (const m of modules) expect(m.nav.length).toBeGreaterThan(0);
  });

  it("namespaces every feature key under its module", () => {
    for (const m of modules) {
      for (const item of m.nav) {
        expect(item.feature.startsWith(`${m.key}.`)).toBe(true);
      }
    }
  });

  it("points defaultPath at a real nav item", () => {
    for (const m of modules) {
      expect(m.nav.some((i) => i.path === m.defaultPath)).toBe(true);
    }
  });

  it("looks a module up by key", () => {
    expect(getModule("payroll")?.name).toBe("Payroll");
    expect(getModule("nope")).toBeUndefined();
  });

  it("builds workspace paths", () => {
    expect(modulePath("payroll")).toBe("/m/payroll");
    expect(modulePath("hr", "employees")).toBe("/m/hr/employees");
  });

  it("reads the active module key back out of a pathname", () => {
    expect(moduleKeyFromPath("/m/hr/employees")).toBe("hr");
    expect(moduleKeyFromPath("/m/payroll")).toBe("payroll");
    expect(moduleKeyFromPath("/modules")).toBeUndefined();
    expect(moduleKeyFromPath("/m/nonsense/x")).toBeUndefined();
  });
});
```

Update the import line of the test to include it:

```ts
import { modules, getModule, modulePath, moduleKeyFromPath } from "@/shared/config/modules";
```

- [ ] **Step 6: Run it and confirm it fails**

Run: `npx vitest run src/shared/config/modules.test.ts`
Expected: FAIL — `Failed to resolve import "@/shared/config/modules"`.

- [ ] **Step 7: Create `src/shared/config/modules.ts`**

```ts
import {
  BarChart3,
  Banknote,
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  FolderKanban,
  Landmark,
  Receipt,
  UserCircle,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type ModuleKey = "payroll" | "hr" | "time" | "ess";

export type FeatureKey =
  | "payroll.runs"
  | "payroll.payslips"
  | "payroll.loans"
  | "payroll.compliance"
  | "payroll.reports"
  | "hr.employees"
  | "hr.company"
  | "hr.reports"
  | "time.attendance"
  | "time.projects"
  | "time.reports"
  | "ess.payslips"
  | "ess.attendance"
  | "ess.requests";

export interface ModuleNavItem {
  feature: FeatureKey;
  label: string;
  /** Relative to `/m/:moduleKey`. */
  path: string;
  icon: LucideIcon;
}

export interface ModuleDef {
  key: ModuleKey;
  name: string;
  description: string;
  icon: LucideIcon;
  /** Which nav item to land on when the module is opened. */
  defaultPath: string;
  nav: ModuleNavItem[];
}

export const modules: ModuleDef[] = [
  {
    key: "payroll",
    name: "Payroll",
    description: "Run payroll, issue payslips, track loans and compliance.",
    icon: Wallet,
    defaultPath: "runs",
    nav: [
      { feature: "payroll.runs", label: "Payroll Processing", path: "runs", icon: Wallet },
      { feature: "payroll.payslips", label: "Payslips", path: "payslips", icon: Receipt },
      { feature: "payroll.loans", label: "Loans & Advances", path: "loans", icon: Banknote },
      { feature: "payroll.compliance", label: "Gov't Compliance", path: "compliance", icon: Landmark },
      { feature: "payroll.reports", label: "Reports", path: "reports", icon: BarChart3 },
    ],
  },
  {
    key: "hr",
    name: "HR",
    description: "Employee records and company profile.",
    icon: Users,
    defaultPath: "employees",
    nav: [
      { feature: "hr.employees", label: "Employees", path: "employees", icon: Users },
      { feature: "hr.company", label: "Company Profile", path: "company", icon: Building2 },
      { feature: "hr.reports", label: "Reports", path: "reports", icon: BarChart3 },
    ],
  },
  {
    key: "time",
    name: "Time & Projects",
    description: "Attendance, timekeeping, and project assignment.",
    icon: CalendarClock,
    defaultPath: "attendance",
    nav: [
      { feature: "time.attendance", label: "Time & Attendance", path: "attendance", icon: CalendarClock },
      { feature: "time.projects", label: "Projects", path: "projects", icon: FolderKanban },
      { feature: "time.reports", label: "Reports", path: "reports", icon: BarChart3 },
    ],
  },
  {
    key: "ess",
    name: "Employee Self-Service",
    description: "Payslips, attendance, and requests for your own account.",
    icon: UserCircle,
    defaultPath: "payslips",
    nav: [
      { feature: "ess.payslips", label: "My Payslips", path: "payslips", icon: Receipt },
      { feature: "ess.attendance", label: "My Attendance", path: "attendance", icon: CalendarDays },
      { feature: "ess.requests", label: "Requests", path: "requests", icon: ClipboardList },
    ],
  },
];

export function getModule(key: string): ModuleDef | undefined {
  return modules.find((m) => m.key === key);
}

export function modulePath(key: ModuleKey, path?: string): string {
  return path ? `/m/${key}/${path}` : `/m/${key}`;
}

/** The active module for a `/m/<key>/...` pathname. Undefined anywhere else. */
export function moduleKeyFromPath(pathname: string): ModuleKey | undefined {
  const [prefix, key] = pathname.split("/").filter(Boolean);
  if (prefix !== "m" || !key) return undefined;
  return getModule(key)?.key;
}
```

- [ ] **Step 8: Run tests and confirm they pass**

Run: `npx vitest run`
Expected: PASS — 7 passed.

- [ ] **Step 9: Verify the build**

Run: `npx tsc -b` then `npx vite build`
Expected: both exit 0.

- [ ] **Step 10: Commit**

```bash
git add package.json package-lock.json vitest.config.ts src/test/setup.ts src/shared/config/modules.ts src/shared/config/modules.test.ts
git commit -m "feat: add module registry and Vitest test runner"
```

---

### Task 2: Company entity and the access rule

The two-gate rule from the spec, as a pure function, plus the tenant store it reads.

**Files:**
- Modify: `src/shared/lib/api/types.ts` (add the `Company` wire type)
- Create: `src/entities/company/model.ts`
- Create: `src/entities/company/index.ts`
- Create: `src/entities/subscription/lib/access.ts`
- Create: `src/entities/subscription/lib/access.test.ts`
- Create: `src/entities/subscription/index.ts`
- Modify: `src/shared/lib/api/client.ts:177-182` (extend `AuthUser`)
- Modify: `src/entities/user/model.ts:14-19` (extend `PLACEHOLDER`)

**Interfaces:**
- Consumes: `ModuleKey`, `FeatureKey` from Task 1.
- Produces: `Company` (defined in `shared/lib/api/types.ts`, re-exported from `entities/company`), `getCurrentCompany()`, `setCurrentCompany()`, `clearCurrentCompany()`, `useCurrentCompany()`, `ModuleAccess`, `getModuleAccess(user, company, key)`, `isFeatureSubscribed(company, feature)`.

> **Layering — read this before you start.** `Company` is an API response shape, so it is
> declared in `shared/lib/api/types.ts` alongside `ApiEnvelope`. `entities/company`
> imports it, adds the pub-sub store, and **re-exports the type**, so every consumer
> outside `shared` writes `import type { Company } from "@/entities/company"`.
> This keeps FSD imports pointing downward — `shared` must never import from `entities`.

- [ ] **Step 0: Declare the `Company` wire type in `src/shared/lib/api/types.ts`**

```ts
import type { FeatureKey, ModuleKey } from "@/shared/config/modules";

/** The tenant that holds subscriptions. Returned by login alongside the user. */
export interface Company {
  id: string;
  name: string;
  /** Systems the company bought. */
  subscribedModules: ModuleKey[];
  /** Sub-modules the company bought, namespaced (`payroll.runs`). */
  subscribedFeatures: FeatureKey[];
}
```

Export it from the `src/shared/lib/api/index.ts` barrel alongside the existing types.

- [ ] **Step 1: Extend `AuthUser` in `src/shared/lib/api/client.ts`**

Replace the interface at lines 177-182 with:

```ts
/** The signed-in account returned by a successful login or registration. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  companyId: string;
  /** Modules the admin granted this user. Gated further by the company's subscription. */
  grantedModules: ModuleKey[];
}
```

And add the import at the top of the file:

```ts
import type { ModuleKey } from "@/shared/config/modules";
```

- [ ] **Step 2: Extend the placeholder user in `src/entities/user/model.ts`**

Replace `PLACEHOLDER` (lines 14-19) with:

```ts
/** Placeholder shown before a real session is wired in (demo/dev convenience). */
const PLACEHOLDER: AuthUser = {
  id: "demo",
  name: "Demo User",
  email: "demo@example.com",
  role: "Member",
  companyId: "",
  grantedModules: [],
};
```

An empty `grantedModules` is the fail-closed default: a user with no real session can open nothing.

- [ ] **Step 3: Write the failing test — `src/entities/subscription/lib/access.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import type { AuthUser } from "@/shared/lib/api";
import type { Company } from "@/entities/company";
import { getModuleAccess, isFeatureSubscribed } from "@/entities/subscription";

const user = (grantedModules: AuthUser["grantedModules"]): AuthUser => ({
  id: "u1",
  name: "Test",
  email: "t@example.com",
  role: "Member",
  companyId: "c1",
  grantedModules,
});

const company = (
  subscribedModules: Company["subscribedModules"],
  subscribedFeatures: Company["subscribedFeatures"] = [],
): Company => ({
  id: "c1",
  name: "Acme",
  subscribedModules,
  subscribedFeatures,
});

describe("getModuleAccess", () => {
  it("opens when the company subscribed AND the user was granted", () => {
    expect(getModuleAccess(user(["payroll"]), company(["payroll"]), "payroll")).toEqual({
      state: "open",
    });
  });

  it("denies with no-access when subscribed but not granted", () => {
    expect(getModuleAccess(user([]), company(["payroll"]), "payroll")).toEqual({
      state: "no-access",
    });
  });

  it("denies with not-subscribed when granted but the company did not subscribe", () => {
    expect(getModuleAccess(user(["payroll"]), company([]), "payroll")).toEqual({
      state: "not-subscribed",
    });
  });

  it("prefers not-subscribed when BOTH gates fail", () => {
    expect(getModuleAccess(user([]), company([]), "payroll")).toEqual({
      state: "not-subscribed",
    });
  });

  it("denies when there is no company — never fails open", () => {
    expect(getModuleAccess(user(["payroll"]), null, "payroll")).toEqual({
      state: "not-subscribed",
    });
  });
});

describe("isFeatureSubscribed", () => {
  it("is true when the feature is in the company's list", () => {
    expect(isFeatureSubscribed(company(["payroll"], ["payroll.runs"]), "payroll.runs")).toBe(true);
  });

  it("is false when the feature is absent", () => {
    expect(isFeatureSubscribed(company(["payroll"], []), "payroll.runs")).toBe(false);
  });

  it("is false when there is no company", () => {
    expect(isFeatureSubscribed(null, "payroll.runs")).toBe(false);
  });
});
```

- [ ] **Step 4: Run it and confirm it fails**

Run: `npx vitest run src/entities/subscription`
Expected: FAIL — `Failed to resolve import "@/entities/company"`.

- [ ] **Step 5: Create `src/entities/company/model.ts`**

Follows the pub-sub store pattern of `entities/user/model.ts` exactly.

```ts
/**
 * The signed-in user's company (tenant) — the thing that holds subscriptions.
 *
 * Same pub-sub store pattern as `entities/user`. Unlike the user store this one
 * has NO placeholder fallback: a missing company must deny access, not grant it.
 */
import { useEffect, useState } from "react";
import type { Company } from "@/shared/lib/api";

export type { Company };

const STORAGE_KEY = "app_current_company";

function read(): Company | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Company;
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return null;
}

let current: Company | null = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function getCurrentCompany(): Company | null {
  return current;
}

export function setCurrentCompany(company: Company): void {
  current = company;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(company));
  } catch {
    /* ignore */
  }
  notify();
}

export function clearCurrentCompany(): void {
  current = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  notify();
}

export function useCurrentCompany(): Company | null {
  const [company, setCompany] = useState(current);
  useEffect(() => {
    const update = () => setCompany(current);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return company;
}
```

- [ ] **Step 6: Create `src/entities/company/index.ts`**

```ts
export type { Company } from "./model";
export {
  getCurrentCompany,
  setCurrentCompany,
  clearCurrentCompany,
  useCurrentCompany,
} from "./model";
```

- [ ] **Step 7: Create `src/entities/subscription/lib/access.ts`**

```ts
import type { Company } from "@/entities/company";
import type { AuthUser } from "@/shared/lib/api";
import type { FeatureKey, ModuleKey } from "@/shared/config/modules";

export type ModuleAccess =
  | { state: "open" }
  | { state: "not-subscribed" }
  | { state: "no-access" };

/**
 * Two independent gates: the company must have bought the module, and the admin
 * must have granted it to this user.
 *
 * When both fail, `not-subscribed` wins — the company-level fact is the upstream
 * blocker, and telling a user to contact their admin is useless when the admin
 * cannot grant a module the company never bought.
 */
export function getModuleAccess(
  user: AuthUser,
  company: Company | null,
  key: ModuleKey,
): ModuleAccess {
  if (!company?.subscribedModules.includes(key)) return { state: "not-subscribed" };
  if (!user.grantedModules.includes(key)) return { state: "no-access" };
  return { state: "open" };
}

export function isFeatureSubscribed(
  company: Company | null,
  feature: FeatureKey,
): boolean {
  return company?.subscribedFeatures.includes(feature) ?? false;
}
```

- [ ] **Step 8: Create `src/entities/subscription/index.ts`**

```ts
export type { ModuleAccess } from "./lib/access";
export { getModuleAccess, isFeatureSubscribed } from "./lib/access";
```

- [ ] **Step 9: Run tests and confirm they pass**

Run: `npx vitest run`
Expected: PASS — 15 passed (7 from Task 1, 8 here).

- [ ] **Step 10: Verify the build**

Run: `npx tsc -b` then `npx vite build`
Expected: both exit 0.

> The build will surface every call site that constructs an `AuthUser` without the two new required fields. Only `PLACEHOLDER` should — it was fixed in Step 2. If anything else errors, fix it by supplying `companyId: ""` and `grantedModules: []`.

- [ ] **Step 11: Commit**

```bash
git add src/entities/company src/entities/subscription src/shared/lib/api/client.ts src/entities/user/model.ts
git commit -m "feat: add company entity and two-gate module access rule"
```

---

### Task 3: Seed the demo tenants through mock auth

Without this, every account looks identical and no denial state is reachable in the running app.

**Files:**
- Modify: `mock/mock-auth.ts:69-110` (the `/login` and `/register` handlers)
- Modify: `src/pages/SignInPage.tsx` (persist the company on sign-in)
- Modify: `src/entities/user/index.ts` (re-export nothing new — verify barrel is intact)

**Interfaces:**
- Consumes: `Company` (Task 2), `setCurrentCompany` (Task 2), `AuthUser.companyId` / `.grantedModules` (Task 2).
- Produces: a `/api/login` response of shape `{ token, user: AuthUser, company: Company }`; `UserSession` gains `company: Company`.

**Demo accounts** — the company subscribes to Payroll + HR + Time, but NOT Self-Service. That one gap makes `not-subscribed` reachable for every account:

| Email | grantedModules | Resulting selector states |
|---|---|---|
| `owner@demo.com` | payroll, hr, time, ess | Payroll/HR/Time **open**; ESS **not-subscribed** |
| `hr@demo.com` | hr | HR **open**; Payroll/Time **no-access**; ESS **not-subscribed** |
| `staff@demo.com` | *(none)* | all denied → the **zero-modules empty state** |

Any other email behaves like `owner@demo.com`.

- [ ] **Step 1: Add the seed data to `mock/mock-auth.ts`**

Insert above `export function mockAuth()`:

```ts
const DEMO_COMPANY = {
  id: "c_acme",
  name: "Acme Corporation",
  subscribedModules: ["payroll", "hr", "time"],
  subscribedFeatures: [
    "payroll.runs",
    "payroll.payslips",
    "payroll.loans",
    "payroll.compliance",
    "payroll.reports",
    "hr.employees",
    "hr.company",
    "hr.reports",
    "time.attendance",
    "time.projects",
    "time.reports",
  ],
};

/** Which modules the admin granted each demo account. */
const DEMO_GRANTS: Record<string, string[]> = {
  "owner@demo.com": ["payroll", "hr", "time", "ess"],
  "hr@demo.com": ["hr"],
  "staff@demo.com": [],
};

function grantsFor(email: string): string[] {
  return DEMO_GRANTS[email.toLowerCase()] ?? ["payroll", "hr", "time", "ess"];
}
```

- [ ] **Step 2: Return the company and grants from `/login`**

Replace the `send(res, 200, …)` call inside the `/login` handler with:

```ts
return send(res, 200, {
  success: true,
  data: {
    token: makeToken(email),
    user: {
      id: "u_mock",
      name: nameFromEmail(email),
      email,
      role: "Member",
      companyId: DEMO_COMPANY.id,
      grantedModules: grantsFor(email),
    },
    company: DEMO_COMPANY,
  },
});
```

- [ ] **Step 3: Do the same for `/register`**

Replace the `send(res, 200, …)` call inside the `/register` handler with:

```ts
return send(res, 200, {
  success: true,
  data: {
    token: makeToken(email),
    user: {
      id: "u_mock",
      name,
      email,
      role: "Member",
      companyId: DEMO_COMPANY.id,
      grantedModules: grantsFor(email),
    },
    company: DEMO_COMPANY,
  },
});
```

- [ ] **Step 4: Widen `UserSession` in `src/shared/lib/api/client.ts`**

```ts
export interface UserSession {
  token: string;
  user: AuthUser;
  company: Company;
}
```

Add the import — from `./types`, the sibling module inside `shared`, **not** from `@/entities/company`:

```ts
import type { Company } from "./types";
```

- [ ] **Step 5: Persist the company on sign-in**

In `src/pages/SignInPage.tsx`, find where the successful session calls `setCurrentUser(session.user)` and add, immediately after:

```ts
setCurrentCompany(session.company);
```

Import it:

```ts
import { setCurrentCompany } from "@/entities/company";
```

Do the same in `src/pages/RegisterPage.tsx`.

- [ ] **Step 6: Clear the company on sign-out**

Find every `clearCurrentUser()` call site (`src/widgets/header/ui/Header.tsx` is the likely one — grep for it) and add `clearCurrentCompany()` alongside. A stale company outliving a sign-out would leak one tenant's subscriptions into the next session.

- [ ] **Step 7: Verify the build**

Run: `npx tsc -b` then `npx vite build` then `npx vitest run`
Expected: all three exit 0.

- [ ] **Step 8: Manually confirm the seed lands**

Run `npm run dev`, sign in as `hr@demo.com` with any password, then in the browser console:

```js
JSON.parse(localStorage.getItem("app_current_company"))
JSON.parse(localStorage.getItem("app_current_user"))
```

Expected: the company shows `subscribedModules: ["payroll","hr","time"]`; the user shows `grantedModules: ["hr"]`.

- [ ] **Step 9: Commit**

```bash
git add mock/mock-auth.ts src/shared/lib/api/client.ts src/pages/SignInPage.tsx src/pages/RegisterPage.tsx src/widgets/header/ui/Header.tsx
git commit -m "feat: seed demo tenant subscriptions and per-user module grants"
```

---

### Task 4: Denial pages and the RequireModule guard

The guard renders denial **in place** at the requested URL. It must not redirect — a redirect makes a permission problem look like a broken link.

**Files:**
- Create: `src/pages/NotSubscribedPage.tsx`
- Create: `src/pages/NoAccessPage.tsx`
- Create: `src/app/guards/RequireModule.tsx`
- Create: `src/app/guards/RequireModule.test.tsx`

**Interfaces:**
- Consumes: `ModuleDef`, `getModuleAccess`, `useCurrentCompany`, `useCurrentUser`.
- Produces: `<RequireModule module={m}>{children}</RequireModule>`.

> **Why a `module` prop and not `useParams()`:** Task 7 generates one *static* route per module (`m/payroll`, `m/hr`, …), not one dynamic `m/:moduleKey`. So there is no `:moduleKey` param to read, and an unknown key can never reach this guard — it falls through to the router's `*` not-found. The guard's only job is the two-gate check.

- [ ] **Step 1: Write the failing test — `src/app/guards/RequireModule.test.tsx`**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { setCurrentUser, clearCurrentUser } from "@/entities/user";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";
import { getModule } from "@/shared/config/modules";
import { RequireModule } from "@/app/guards/RequireModule";

const payroll = getModule("payroll")!;

const baseUser = {
  id: "u1",
  name: "Test",
  email: "t@example.com",
  role: "Member",
  companyId: "c1",
};

function renderGuard() {
  return render(
    <MemoryRouter>
      <RequireModule module={payroll}>
        <div>WORKSPACE</div>
      </RequireModule>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentUser();
  clearCurrentCompany();
});

describe("RequireModule", () => {
  it("renders the workspace when subscribed and granted", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: [],
    });
    renderGuard();
    expect(screen.getByText("WORKSPACE")).toBeInTheDocument();
  });

  it("renders not-subscribed instead of the workspace", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: [],
      subscribedFeatures: [],
    });
    renderGuard();
    expect(screen.queryByText("WORKSPACE")).not.toBeInTheDocument();
    expect(screen.getByText(/hasn't subscribed/i)).toBeInTheDocument();
  });

  it("renders no-access instead of the workspace", () => {
    setCurrentUser({ ...baseUser, grantedModules: [] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: [],
    });
    renderGuard();
    expect(screen.queryByText("WORKSPACE")).not.toBeInTheDocument();
    expect(screen.getByText(/administrator/i)).toBeInTheDocument();
  });

  it("denies when there is no company at all", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    renderGuard();
    expect(screen.queryByText("WORKSPACE")).not.toBeInTheDocument();
    expect(screen.getByText(/hasn't subscribed/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/app/guards`
Expected: FAIL — `Failed to resolve import "@/app/guards/RequireModule"`.

- [ ] **Step 3: Create `src/pages/NotSubscribedPage.tsx`**

```tsx
import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/EmptyState";

interface NotSubscribedPageProps {
  moduleName: string;
}

export function NotSubscribedPage({ moduleName }: NotSubscribedPageProps) {
  return (
    <EmptyState
      icon={Lock}
      title={`${moduleName} isn't part of your plan`}
      description={`Your company hasn't subscribed to ${moduleName}. Ask your account owner to add it.`}
      action={
        <Button asChild variant="outline">
          <Link to="/modules">Back to systems</Link>
        </Button>
      }
    />
  );
}
```

> Check `src/shared/ui/EmptyState.tsx` for its real prop names before writing this — if they differ (`icon`/`title`/`description`/`action`), adapt to the actual signature rather than changing `EmptyState`.

- [ ] **Step 4: Create `src/pages/NoAccessPage.tsx`**

```tsx
import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/EmptyState";

interface NoAccessPageProps {
  moduleName: string;
}

export function NoAccessPage({ moduleName }: NoAccessPageProps) {
  return (
    <EmptyState
      icon={ShieldAlert}
      title={`You don't have access to ${moduleName}`}
      description={`Your company subscribes to ${moduleName}, but your account hasn't been granted access. Contact your administrator.`}
      action={
        <Button asChild variant="outline">
          <Link to="/modules">Back to systems</Link>
        </Button>
      }
    />
  );
}
```

- [ ] **Step 5: Create `src/app/guards/RequireModule.tsx`**

```tsx
import type { ReactElement } from "react";
import type { ModuleDef } from "@/shared/config/modules";
import { useCurrentUser } from "@/entities/user";
import { useCurrentCompany } from "@/entities/company";
import { getModuleAccess } from "@/entities/subscription";
import { NotSubscribedPage } from "@/pages/NotSubscribedPage";
import { NoAccessPage } from "@/pages/NoAccessPage";

/**
 * Gates a module workspace. Denials render in place at the requested URL rather
 * than redirecting — a redirect would make a permission problem look like a
 * broken link.
 */
export function RequireModule({
  module,
  children,
}: {
  module: ModuleDef;
  children: ReactElement;
}) {
  const user = useCurrentUser();
  const company = useCurrentCompany();

  const access = getModuleAccess(user, company, module.key);
  if (access.state === "not-subscribed") {
    return <NotSubscribedPage moduleName={module.name} />;
  }
  if (access.state === "no-access") {
    return <NoAccessPage moduleName={module.name} />;
  }

  return children;
}
```

- [ ] **Step 6: Run tests and confirm they pass**

Run: `npx vitest run`
Expected: PASS — 19 passed.

- [ ] **Step 7: Verify the build**

Run: `npx tsc -b` then `npx vite build`
Expected: both exit 0.

- [ ] **Step 8: Commit**

```bash
git add src/pages/NotSubscribedPage.tsx src/pages/NoAccessPage.tsx src/app/guards
git commit -m "feat: add RequireModule guard and the two denial pages"
```

---

### Task 5: The module selector

The post-login landing page. Cards derive entirely from the registry.

**Files:**
- Create: `src/pages/ModuleSelectorPage.tsx`
- Create: `src/pages/ModuleSelectorPage.test.tsx`

**Interfaces:**
- Consumes: `modules`, `modulePath`, `getModuleAccess`, `useCurrentUser`, `useCurrentCompany`, `clearCurrentUser`, `clearCurrentCompany`, `clearToken`, `toast`.
- Produces: `ModuleSelectorPage` (default export, matching the other pages' convention).

- [ ] **Step 1: Write the failing test — `src/pages/ModuleSelectorPage.test.tsx`**

```tsx
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { setCurrentUser, clearCurrentUser } from "@/entities/user";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";
import ModuleSelectorPage from "@/pages/ModuleSelectorPage";

const baseUser = {
  id: "u1",
  name: "Test",
  email: "t@example.com",
  role: "Member",
  companyId: "c1",
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ModuleSelectorPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentUser();
  clearCurrentCompany();
});

describe("ModuleSelectorPage", () => {
  it("renders an open card as a link, and locked cards as non-links", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll", "hr"],
      subscribedFeatures: [],
    });
    renderPage();

    expect(screen.getByRole("link", { name: /payroll/i })).toHaveAttribute(
      "href",
      "/m/payroll/runs",
    );
    expect(screen.queryByRole("link", { name: /^hr/i })).not.toBeInTheDocument();
    expect(screen.getByText(/contact your administrator/i)).toBeInTheDocument();
    expect(screen.getAllByText(/not subscribed/i).length).toBeGreaterThan(0);
  });

  it("shows the empty state when no module is accessible", () => {
    setCurrentUser({ ...baseUser, grantedModules: [] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: [],
      subscribedFeatures: [],
    });
    renderPage();

    expect(screen.getByText(/no systems available/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign out/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run it and confirm it fails**

Run: `npx vitest run src/pages/ModuleSelectorPage.test.tsx`
Expected: FAIL — module not found.

- [ ] **Step 3: Create `src/pages/ModuleSelectorPage.tsx`**

```tsx
import { Link, useNavigate } from "react-router-dom";
import { Lock, LogOut, ShieldAlert } from "lucide-react";
import { modules, modulePath, type ModuleDef } from "@/shared/config/modules";
import { useCurrentUser, clearCurrentUser } from "@/entities/user";
import { useCurrentCompany, clearCurrentCompany } from "@/entities/company";
import { getModuleAccess, type ModuleAccess } from "@/entities/subscription";
import { clearToken } from "@/shared/lib/api";
import { toast } from "@/shared/lib/toast";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

const DENIAL_COPY: Record<Exclude<ModuleAccess["state"], "open">, string> = {
  "not-subscribed": "Not subscribed — your company hasn't added this system.",
  "no-access": "Contact your administrator to request access.",
};

function OpenCard({ module: m }: { module: ModuleDef }) {
  const Icon = m.icon;
  return (
    <Link
      to={modulePath(m.key, m.defaultPath)}
      className={cn(
        "group flex flex-col gap-3 rounded-xl border border-border bg-card p-5 text-left transition-colors",
        "hover:border-primary/40 hover:bg-muted/40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      )}
    >
      <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-primary-foreground">
        <Icon className="h-5 w-5" strokeWidth={2.1} aria-hidden />
      </span>
      <span className="font-display text-base font-semibold text-foreground">
        {m.name}
      </span>
      <span className="text-sm text-muted-foreground">{m.description}</span>
    </Link>
  );
}

function LockedCard({
  module: m,
  state,
}: {
  module: ModuleDef;
  state: Exclude<ModuleAccess["state"], "open">;
}) {
  const Icon = state === "not-subscribed" ? Lock : ShieldAlert;
  return (
    <div
      role="button"
      tabIndex={0}
      aria-disabled
      onClick={() => toast.warning({ title: m.name, description: DENIAL_COPY[state] })}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toast.warning({ title: m.name, description: DENIAL_COPY[state] });
        }
      }}
      className={cn(
        "flex cursor-not-allowed flex-col gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-5 text-left opacity-70",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      )}
    >
      <span className="grid h-10 w-10 place-items-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-5 w-5" strokeWidth={2.1} aria-hidden />
      </span>
      <span className="font-display text-base font-semibold text-muted-foreground">
        {m.name}
      </span>
      <span className="text-sm text-muted-foreground">{DENIAL_COPY[state]}</span>
    </div>
  );
}

export default function ModuleSelectorPage() {
  const user = useCurrentUser();
  const company = useCurrentCompany();
  const navigate = useNavigate();

  const cards = modules.map((m) => ({
    module: m,
    access: getModuleAccess(user, company, m.key),
  }));
  const hasAny = cards.some((c) => c.access.state === "open");

  function signOut() {
    clearToken();
    clearCurrentUser();
    clearCurrentCompany();
    navigate("/sign-in", { replace: true });
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12">
      <header className="mb-8">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          Choose a system
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {company ? company.name : "No company on this account"}
        </p>
      </header>

      {hasAny ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ module: m, access }) =>
            access.state === "open" ? (
              <OpenCard key={m.key} module={m} />
            ) : (
              <LockedCard key={m.key} module={m} state={access.state} />
            ),
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden />
          <h2 className="mt-4 font-display text-lg font-semibold text-foreground">
            No systems available
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Your account hasn't been granted access to any system your company
            subscribes to. Contact your administrator.
          </p>
          <Button onClick={signOut} variant="outline" className="mt-6">
            <LogOut className="mr-2 h-4 w-4" aria-hidden />
            Sign out
          </Button>
        </div>
      )}
    </div>
  );
}
```

> Confirm `toast.warning({ title, description })` matches the real signature in `src/shared/lib/toast.ts` before writing. Adapt the call, not the toast module.

- [ ] **Step 4: Run tests and confirm they pass**

Run: `npx vitest run`
Expected: PASS — 21 passed.

- [ ] **Step 5: Verify the build**

Run: `npx tsc -b` then `npx vite build`
Expected: both exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/pages/ModuleSelectorPage.tsx src/pages/ModuleSelectorPage.test.tsx
git commit -m "feat: add the module selector page"
```

---

### Task 6: Make the layout and sidebar module-aware

The sidebar stops being a hardcoded list and becomes a projection of the active module's `nav`.

**Files:**
- Modify: `src/widgets/sidebar/ui/Sidebar.tsx` (replace `navGroups` entirely)
- Modify: `src/app/layouts/AppLayout.tsx` (no structural change; it already renders `<Sidebar />`)
- Modify: `src/widgets/header/ui/Header.tsx` (add "Switch system")

**Interfaces:**
- Consumes: `getModule`, `modulePath`, `moduleKeyFromPath`, `isFeatureSubscribed`, `useCurrentCompany`.
- Produces: a `Sidebar` that derives the active module from `useLocation().pathname`.

> The sidebar cannot use `useParams()` — Task 7's routes are static per module, so there is no `:moduleKey` param. It reads the pathname instead, which is why Task 1 produces `moduleKeyFromPath`.

- [ ] **Step 1: Rewrite `src/widgets/sidebar/ui/Sidebar.tsx`**

Delete the `NavItem` / `NavGroup` types and the entire `navGroups` constant (lines 18-58). Keep `navLinkClass` and the shell markup. Replace the imports and body:

```tsx
import { NavLink, useLocation } from "react-router-dom";
import { Lock, LayoutGrid, Settings, ShieldCheck } from "lucide-react";
import { getModule, modulePath, moduleKeyFromPath } from "@/shared/config/modules";
import { useCurrentCompany } from "@/entities/company";
import { isFeatureSubscribed } from "@/entities/subscription";
import { cn } from "@/shared/lib/utils";
```

`navLinkClass` stays exactly as it is (lines 61-69).

The component body becomes:

```tsx
interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { pathname } = useLocation();
  const company = useCurrentCompany();
  const moduleKey = moduleKeyFromPath(pathname);
  const module = moduleKey ? getModule(moduleKey) : undefined;

  return (
    <aside
      className="flex h-full w-full flex-col bg-card lg:border-r lg:border-border"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="flex flex-col gap-2.5 px-5 pb-3 pt-5">
        <NavLink
          to="/modules"
          onClick={onNavigate}
          className="inline-flex items-center gap-2.5 self-start rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-soft">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-foreground">
            PayrollPro
          </span>
        </NavLink>
        {module && (
          <span className="inline-flex w-fit items-center rounded-md border border-primary/15 bg-primary/[0.07] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
            {module.name}
          </span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-1 scrollbar-thin">
        <ul className="flex flex-col gap-1 pt-2">
          {module?.nav.map((item) => {
            const Icon = item.icon;
            const locked = !isFeatureSubscribed(company, item.feature);

            if (locked) {
              return (
                <li key={item.feature}>
                  <span
                    aria-disabled
                    title="Not included in your plan"
                    className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground/60"
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </span>
                </li>
              );
            }

            return (
              <li key={item.feature}>
                <NavLink
                  to={modulePath(module.key, item.path)}
                  onClick={onNavigate}
                  className={navLinkClass}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
                  <span className="flex-1">{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-1 border-t border-border px-3 py-3">
        <NavLink to="/modules" onClick={onNavigate} className={navLinkClass}>
          <LayoutGrid className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
          <span className="flex-1">Switch system</span>
        </NavLink>
        <NavLink to="/settings" onClick={onNavigate} className={navLinkClass}>
          <Settings className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
          <span className="flex-1">Settings</span>
        </NavLink>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Verify the build**

Run: `npx tsc -b` then `npx vite build` then `npx vitest run`
Expected: all exit 0.

> `tsc` will now flag the unused lucide imports the old `navGroups` needed (`BarChart3`, `Building2`, `CalendarClock`, `FolderKanban`, `Landmark`, `LayoutDashboard`, `Receipt`, `Users`, `Wallet`, `Banknote`). Remove them — the import block above is the complete correct one.

- [ ] **Step 3: Commit**

```bash
git add src/widgets/sidebar/ui/Sidebar.tsx
git commit -m "feat: derive the sidebar from the active module's nav"
```

---

### Task 7: Rewire the router

The last structural task. Routes are **generated by mapping over the registry** — there are no hand-written per-page `<Route>` declarations. This is what makes the spec's success criterion true: adding a system is a registry edit, not a router edit.

Because each module gets its own static route subtree (`m/payroll/*`, `m/ess/*`), two modules may reuse the same relative path with no collision — ESS keeps `payslips` and `attendance` alongside Payroll's and Time's.

**Files:**
- Create: `src/app/feature-pages.tsx`
- Modify: `src/app/App.tsx` (rewrite the authed route block)
- Modify: `src/app/route-skeletons.tsx` (its path matching assumes flat routes)

**Interfaces:**
- Consumes: everything from Tasks 1-6.
- Produces: `featurePages: Record<FeatureKey, ReactElement>` — the one place a feature key binds to a page component.

**Feature → page mapping.** Several keys deliberately share a component: the three `*.reports` keys all render `ReportsPage` (which scopes itself by the active module), and all three ESS keys render the existing, currently-unrouted `SelfServicePage`. Dedicated ESS pages are out of scope.

- [ ] **Step 1: Create `src/app/feature-pages.tsx`**

```tsx
import { lazy, type ReactElement } from "react";
import type { FeatureKey } from "@/shared/config/modules";

const PayrollPage = lazy(() => import("@/pages/PayrollPage"));
const PayslipsPage = lazy(() => import("@/pages/PayslipsPage"));
const LoansPage = lazy(() => import("@/pages/LoansPage"));
const CompliancePage = lazy(() => import("@/pages/CompliancePage"));
const ReportsPage = lazy(() => import("@/pages/ReportsPage"));
const EmployeesPage = lazy(() => import("@/pages/EmployeesPage"));
const CompanyProfilePage = lazy(() => import("@/pages/CompanyProfilePage"));
const AttendancePage = lazy(() => import("@/pages/AttendancePage"));
const ProjectsPage = lazy(() => import("@/pages/ProjectsPage"));
const SelfServicePage = lazy(() => import("@/pages/SelfServicePage"));

/**
 * The one place a feature key binds to a page. Typing it as a total
 * Record<FeatureKey, …> means adding a feature key without a page is a type
 * error, not a blank screen at runtime.
 */
export const featurePages: Record<FeatureKey, ReactElement> = {
  "payroll.runs": <PayrollPage />,
  "payroll.payslips": <PayslipsPage />,
  "payroll.loans": <LoansPage />,
  "payroll.compliance": <CompliancePage />,
  "payroll.reports": <ReportsPage />,

  "hr.employees": <EmployeesPage />,
  "hr.company": <CompanyProfilePage />,
  "hr.reports": <ReportsPage />,

  "time.attendance": <AttendancePage />,
  "time.projects": <ProjectsPage />,
  "time.reports": <ReportsPage />,

  "ess.payslips": <SelfServicePage />,
  "ess.attendance": <SelfServicePage />,
  "ess.requests": <SelfServicePage />,
};
```

- [ ] **Step 2: Rewrite the authed block of `src/app/App.tsx`**

Keep the public routes (lines 42-53), `RequireAuth`, `lazyPage`, and both fallbacks exactly as they are. Delete the now-unused per-page `lazy()` imports at lines 13-21 — they live in `feature-pages.tsx` now. `SettingsPage` stays.

New imports:

```tsx
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { modules } from "@/shared/config/modules";
import { featurePages } from "@/app/feature-pages";
import { RequireModule } from "@/app/guards/RequireModule";

const ModuleSelectorPage = lazy(() => import("@/pages/ModuleSelectorPage"));
```

Replace the authed shell block with:

```tsx
{/* Authenticated app shell */}
<Route
  element={
    <RequireAuth>
      <AppLayout />
    </RequireAuth>
  }
>
  {/* Post-login landing: pick a system */}
  <Route index element={<Navigate to="/modules" replace />} />
  <Route path="modules" element={lazyPage(<ModuleSelectorPage />)} />

  {/* One workspace subtree per module, generated from the registry. */}
  {modules.map((m) => (
    <Route
      key={m.key}
      path={`m/${m.key}`}
      element={
        <RequireModule module={m}>
          <Outlet />
        </RequireModule>
      }
    >
      <Route index element={<Navigate to={m.defaultPath} replace />} />
      {m.nav.map((item) => (
        <Route
          key={item.feature}
          path={item.path}
          element={lazyPage(featurePages[item.feature])}
        />
      ))}
    </Route>
  ))}

  <Route path="settings" element={lazyPage(<SettingsPage />)} />
  <Route
    path="*"
    element={
      <PlaceholderPage
        title="Page not found"
        description="The page you were looking for doesn't exist."
      />
    }
  />
</Route>
```

An unknown module key (`/m/nonsense`) matches no generated route and falls through to `*` — which is why the guard has no not-found branch.

- [ ] **Step 3: Fix `src/app/route-skeletons.tsx`**

Read it first. `getRouteSkeleton(pathname)` matches flat paths like `/employees`. Those paths are now `/m/hr/employees`. Change its matching to test the *last* segment:

```ts
const segment = pathname.split("/").filter(Boolean).pop() ?? "";
```

then match on `segment` instead of the full pathname. Keep the existing skeleton-per-page mapping; only the key extraction changes.

- [ ] **Step 4: Run all tests**

Run: `npx vitest run`
Expected: PASS — 21 passed.

- [ ] **Step 5: Verify the build**

Run: `npx tsc -b` then `npx vite build`
Expected: both exit 0.

> `tsc` will flag any `FeatureKey` missing from `featurePages` — the `Record<FeatureKey, ReactElement>` type is total on purpose.

- [ ] **Step 6: Walk the flow manually — this is the real acceptance test**

Run `npm run dev`, then for each account (password: anything):

1. **`owner@demo.com`** → lands on `/modules`. Payroll, HR, Time are open cards; Self-Service is locked with "Not subscribed". Click Payroll → sidebar shows only the 5 payroll items → click Payslips → renders at `/m/payroll/payslips`. Click "Switch system" → back to `/modules`.
2. **`hr@demo.com`** → HR open; Payroll and Time show "Contact your administrator"; ESS shows "Not subscribed". Type `/m/payroll/runs` directly into the URL bar → the **No access** page renders **at that URL** (it does not redirect). Type `/m/nonsense` → not-found.
3. **`staff@demo.com`** → "No systems available" empty state with a working Sign out button.

- [ ] **Step 7: Commit**

```bash
git add src/app/App.tsx src/app/feature-pages.tsx src/app/route-skeletons.tsx
git commit -m "feat: generate module workspace routes from the registry"
```

---

### Task 8: Update the command palette and the docs

The palette still points at dead flat routes; `CLAUDE.md` still describes the old architecture. Both are now wrong, and wrong docs are worse than none.

**Files:**
- Modify: `src/widgets/command-palette/ui/CommandPalette.tsx`
- Modify: `src/shared/lib/command-palette.ts` (if the command list lives here — check both)
- Modify: `CLAUDE.md`

- [ ] **Step 1: Point the palette at the registry**

Read both files, find the hardcoded command list with `/employees`, `/payroll` etc., and derive it from `modules` instead — one command per nav item, labelled `"<Module> · <Item>"`, navigating to `modulePath(m.key, item.path)`. Filter out modules the user can't open with `getModuleAccess`, and features that aren't subscribed with `isFeatureSubscribed`: offering a command that lands on a denial page is a bug.

Add one command for "Switch system" → `/modules`.

- [ ] **Step 2: Rewrite the affected sections of `CLAUDE.md`**

Replace the **Routes** section (lines 112-116) with the new table from Task 7, and add a short **Modules & subscriptions** section covering: the registry is the source of truth; the two-gate access rule; `not-subscribed` beats `no-access`; how to add a system (edit `shared/config/modules.ts`, add a route in `App.tsx`, add the feature key). Update the **Adding a page** checklist to match the module structure. Update the **Architecture** section to mention `shared/config/` and `app/guards/`.

- [ ] **Step 3: Verify everything**

Run: `npx tsc -b`, `npx vite build`, `npx vitest run`
Expected: all exit 0.

- [ ] **Step 4: Re-walk the three demo accounts** from Task 7 Step 7, this time also opening the command palette (Cmd/Ctrl-K) in each and confirming it only offers reachable destinations.

- [ ] **Step 5: Commit**

```bash
git add src/widgets/command-palette CLAUDE.md
git commit -m "feat: scope the command palette to accessible modules; update docs"
```

---

## Out of scope — do not build

Stated in the spec, restated here because they are the obvious places to over-build:

- Billing, checkout, pricing pages, plan tiers, seat counts, invoices, payment provider.
- A self-serve upgrade path. Locked cards **inform**; they do not sell.
- A real backend. Subscriptions stay seed data in `mock/mock-auth.ts`.
- Per-action permissions (read-only vs. write) inside a module. Access is binary.
- Dedicated ESS pages. All three ESS nav items render the existing `SelfServicePage`.
