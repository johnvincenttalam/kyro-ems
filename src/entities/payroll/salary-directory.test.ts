import { describe, it, expect, beforeEach, vi } from "vitest";
import type { NewSalaryStructureInput } from "./salary-directory";

const STORAGE_KEY = "app_salary_structures";

const INPUT: NewSalaryStructureInput = {
  employeeId: "EMP-001",
  basicSalary: 60000,
  schedule: "Monthly",
  cola: 1000,
  transportAllowance: 800,
  mealAllowance: 700,
  deMinimis: 2500,
  taxStatus: "Married",
  bank: "BPI",
  bankAccount: "**** 9911",
  effectiveDate: "2026-08-01",
};

describe("salary structure store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("starts as exactly the seed", async () => {
    const { allSalaryStructures, salaryStructures } = await import("./index");
    expect(allSalaryStructures()).toHaveLength(salaryStructures.length);
  });

  it("derives daily/hourly rate and the statutory bases from basic pay", async () => {
    const {
      upsertSalaryStructure,
      dailyRateOf,
      hourlyRateOf,
      sssBaseOf,
      philhealthBaseOf,
      pagibigBaseOf,
    } = await import("./index");
    const saved = upsertSalaryStructure(INPUT);

    expect(saved.dailyRate).toBe(dailyRateOf(60000));
    expect(saved.hourlyRate).toBe(hourlyRateOf(60000));
    expect(saved.sssBase).toBe(sssBaseOf(60000));
    expect(saved.philhealthBase).toBe(philhealthBaseOf(60000));
    expect(saved.pagibigBase).toBe(pagibigBaseOf(60000));
  });

  // Saving for an employee who already has a structure REPLACES it — one active
  // structure each, not a growing pile.
  it("replaces an existing structure rather than appending a duplicate", async () => {
    const { upsertSalaryStructure, allSalaryStructures, salaryStructures } =
      await import("./index");
    upsertSalaryStructure(INPUT);

    const list = allSalaryStructures();
    expect(list).toHaveLength(salaryStructures.length);
    const row = list.find((s) => s.employeeId === "EMP-001")!;
    expect(row.basicSalary).toBe(60000);
    expect(row.bank).toBe("BPI");
    // The seed itself is untouched.
    expect(salaryStructures.find((s) => s.employeeId === "EMP-001")!.basicSalary).not.toBe(60000);
  });

  it("adds a structure for an employee who had none (appended after the seed)", async () => {
    const { upsertSalaryStructure, allSalaryStructures, salaryStructures } =
      await import("./index");
    upsertSalaryStructure({ ...INPUT, employeeId: "EMP-999" });

    const list = allSalaryStructures();
    expect(list).toHaveLength(salaryStructures.length + 1);
    expect(list[list.length - 1].employeeId).toBe("EMP-999");
  });

  it("reports whether an employee has a structure", async () => {
    const { hasSalaryStructure } = await import("./index");
    expect(hasSalaryStructure("EMP-001")).toBe(true); // seeded
    expect(hasSalaryStructure("EMP-999")).toBe(false);
  });

  it("persists a saved structure across a reload", async () => {
    const first = await import("./index");
    first.upsertSalaryStructure(INPUT);

    vi.resetModules();
    const reloaded = await import("./index");
    const row = reloaded
      .allSalaryStructures()
      .find((s) => s.employeeId === "EMP-001")!;
    expect(row.basicSalary).toBe(60000);
  });

  it("falls back to the seed when storage holds malformed JSON", async () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const { allSalaryStructures, salaryStructures } = await import("./index");
    expect(allSalaryStructures()).toHaveLength(salaryStructures.length);
  });
});
