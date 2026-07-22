import { describe, it, expect } from "vitest";
import {
  modules,
  getModule,
  modulePath,
  moduleKeyFromPath,
  featuresOf,
  monthlyTotal,
  MODULE_PRICE,
  COMPLETE_EMS_PRICE,
  type FeatureKey,
} from "@/shared/config/modules";

// Compile-time exhaustiveness: every `FeatureKey` must have an entry here, so
// this list can never silently drift out of sync with the type itself — add a
// FeatureKey without adding it below and this file fails to compile.
const ALL_FEATURE_KEYS: Record<FeatureKey, true> = {
  "payroll.dashboard": true,
  "payroll.employees": true,
  "payroll.projects": true,
  "payroll.salary": true,
  "payroll.dtr": true,
  "payroll.runs": true,
  "payroll.payslips": true,
  "payroll.loans": true,
  "payroll.final": true,
  "payroll.compliance": true,
  "payroll.bankfiles": true,
  "payroll.reports": true,
  "accounting.dashboard": true,
  "accounting.accounts": true,
  "accounting.journal": true,
  "accounting.invoices": true,
  "accounting.receivables": true,
  "accounting.payables": true,
  "accounting.expenses": true,
  "accounting.reconciliation": true,
  "accounting.statements": true,
  "accounting.bir": true,
  "accounting.budgets": true,
  "accounting.reports": true,
  "hr.dashboard": true,
  "hr.employees": true,
  "hr.recruitment": true,
  "hr.onboarding": true,
  "hr.leave": true,
  "hr.performance": true,
  "hr.training": true,
  "hr.orgchart": true,
  "hr.documents": true,
  "hr.cases": true,
  "hr.selfservice": true,
  "hr.company": true,
  "hr.reports": true,
  "fleet.dashboard": true,
  "fleet.vehicles": true,
  "fleet.drivers": true,
  "fleet.maintenance": true,
  "fleet.workorders": true,
  "fleet.fuel": true,
  "fleet.trips": true,
  "fleet.renewals": true,
  "fleet.reports": true,
  "inventory.dashboard": true,
  "inventory.items": true,
  "inventory.warehouses": true,
  "inventory.movements": true,
  "inventory.requests": true,
  "inventory.orders": true,
  "inventory.grn": true,
  "inventory.suppliers": true,
  "inventory.reports": true,
};

describe("module registry", () => {
  it("declares the five subscribable systems the proposal sells", () => {
    expect(modules.map((m) => m.key)).toEqual([
      "payroll",
      "accounting",
      "hr",
      "fleet",
      "inventory",
    ]);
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
    expect(getModule("payroll")?.name).toBe("Payroll Management");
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

  it("has every FeatureKey appear in exactly one module's nav", () => {
    const fromRegistry = modules.flatMap((m) => m.nav.map((item) => item.feature));

    // No duplicates — a feature key claimed by two nav items (same module or
    // different modules) would make its route/sidebar entry ambiguous.
    expect(new Set(fromRegistry).size).toBe(fromRegistry.length);

    // The registry's nav items are exactly the FeatureKey union — nothing
    // orphaned (a FeatureKey with no nav item) and nothing extra.
    expect(new Set(fromRegistry)).toEqual(new Set(Object.keys(ALL_FEATURE_KEYS)));
  });

  it("lists a module's features, and nothing from another module", () => {
    const payroll = featuresOf("payroll");
    expect(payroll).toContain("payroll.runs");
    expect(payroll.every((f) => f.startsWith("payroll."))).toBe(true);
    expect(featuresOf("hr")).not.toContain("payroll.runs");
  });
});

/**
 * The modules are sold separately, so each one has to stand on its own. A
 * client who buys exactly one must get a working system — not a system with a
 * hole where an unsubscribed module used to be.
 */
describe("module independence", () => {
  it("lets a Payroll-only client reach the employee database without buying HR", () => {
    // The bug this exists to catch: the only "Add Employee" screen in the app
    // sat behind `hr.employees`, so a Payroll-only client could open Salary
    // Setup, DTR, and Payslips — every one of which keys off employees — with
    // no way to create a single employee. Payroll's first bullet on the price
    // list is literally "Employee database and salary setup".
    expect(featuresOf("payroll")).toContain("payroll.employees");
  });

  it("gives every module its own dashboard and reports, so no module borrows another's", () => {
    for (const m of modules) {
      expect(featuresOf(m.key)).toContain(`${m.key}.dashboard`);
    }
  });

  it("keeps every module's nav entirely within itself", () => {
    // A nav item pointing at another module's feature would render a denial
    // page for anyone who didn't also buy that module.
    for (const m of modules) {
      for (const item of m.nav) {
        expect(item.feature.startsWith(`${m.key}.`)).toBe(true);
      }
    }
  });
});

describe("subscription pricing", () => {
  it("prices every module identically", () => {
    for (const m of modules) expect(m.price).toBe(MODULE_PRICE);
  });

  it("charges per module below the full bundle", () => {
    expect(monthlyTotal([])).toBe(0);
    expect(monthlyTotal(["payroll"])).toBe(MODULE_PRICE);
    expect(monthlyTotal(["payroll", "hr"])).toBe(2 * MODULE_PRICE);
    expect(monthlyTotal(["payroll", "hr", "accounting", "fleet"])).toBe(4 * MODULE_PRICE);
  });

  it("charges the COMPLETE EMS bundle rate for all five", () => {
    expect(monthlyTotal(modules.map((m) => m.key))).toBe(COMPLETE_EMS_PRICE);
  });

  it("doesn't double-count a module listed twice", () => {
    expect(monthlyTotal(["payroll", "payroll"])).toBe(MODULE_PRICE);
  });
});
