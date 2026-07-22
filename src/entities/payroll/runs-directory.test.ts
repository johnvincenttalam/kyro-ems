import { describe, it, expect, beforeEach, vi } from "vitest";

const STATUS_KEY = "app_run_status";
const EDITS_KEY = "app_run_line_edits";

describe("payroll runs store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("lists the current run plus every past cutoff, each with a register", async () => {
    const { allRuns } = await import("./index");
    const runs = allRuns();
    expect(runs.length).toBeGreaterThan(1);
    // Every run — not just the current one — has viewable lines now.
    for (const run of runs) expect(run.lines.length).toBeGreaterThan(0);
  });

  it("advances a run one step along the workflow when approved", async () => {
    const { allRuns, approveRun, runById } = await import("./index");
    const forApproval = allRuns().find((r) => r.status === "For Approval")!;

    const next = approveRun(forApproval.id);

    expect(next).toBe("Approved");
    expect(runById(forApproval.id)!.status).toBe("Approved");
  });

  it("does not advance past Paid", async () => {
    const { allRuns, approveRun } = await import("./index");
    const paid = allRuns().find((r) => r.status === "Paid")!;
    expect(approveRun(paid.id)).toBe("Paid");
  });

  // The whole point of editing: the change is real and the row re-foots.
  it("edits a line and re-derives gross, deductions, and net", async () => {
    const { allRuns, updateRunLine, runById } = await import("./index");
    const run = allRuns().find((r) => r.status === "For Approval")!;
    const line = run.lines[0];

    updateRunLine(run.id, line.employeeId, {
      overtimePay: line.overtimePay + 1000,
      loans: line.loans + 500,
    });

    const edited = runById(run.id)!.lines.find(
      (l) => l.employeeId === line.employeeId,
    )!;
    const expectedGross =
      line.basic +
      line.allowance +
      (line.overtimePay + 1000) +
      line.holidayPay +
      line.nightDiff;
    expect(edited.grossPay).toBeCloseTo(expectedGross, 2);
    expect(edited.netPay).toBeCloseTo(edited.grossPay - edited.totalDeductions, 2);
    // 500 more in loans than the baseline line.
    expect(edited.loans).toBeCloseTo(line.loans + 500, 2);
  });

  it("recompute discards edits and drops an approved run back to For Approval", async () => {
    const { allRuns, updateRunLine, approveRun, recomputeRun, runById } =
      await import("./index");
    const run = allRuns().find((r) => r.status === "For Approval")!;
    const line = run.lines[0];

    updateRunLine(run.id, line.employeeId, { tax: line.tax + 9999 });
    approveRun(run.id); // → Approved
    expect(runById(run.id)!.status).toBe("Approved");

    const reset = recomputeRun(run.id);

    expect(reset).toBe(1);
    expect(runById(run.id)!.status).toBe("For Approval");
    const restored = runById(run.id)!.lines.find(
      (l) => l.employeeId === line.employeeId,
    )!;
    expect(restored.tax).toBeCloseTo(line.tax, 2); // baseline restored
  });

  it("persists status and edits across a reload", async () => {
    const first = await import("./index");
    const run = first.allRuns().find((r) => r.status === "For Approval")!;
    const line = run.lines[0];
    first.updateRunLine(run.id, line.employeeId, { loans: line.loans + 250 });
    first.approveRun(run.id);

    vi.resetModules();
    const reloaded = await import("./index");
    const after = reloaded.runById(run.id)!;
    expect(after.status).toBe("Approved");
    expect(
      after.lines.find((l) => l.employeeId === line.employeeId)!.loans,
    ).toBeCloseTo(line.loans + 250, 2);
  });

  it("falls back to the seed when storage holds malformed JSON", async () => {
    localStorage.setItem(STATUS_KEY, "{not json");
    localStorage.setItem(EDITS_KEY, "also not json");
    const { allRuns } = await import("./index");
    // The current run is still For Approval; nothing crashed.
    expect(allRuns().some((r) => r.status === "For Approval")).toBe(true);
  });

  // Dynamic cutoffs: a company that pays weekly (or on any dates) can add a run.
  it("creates a run for an arbitrary period as a Draft, seeded from the register", async () => {
    const { allRuns, createRun, runById } = await import("./index");
    const before = allRuns().length;

    const created = createRun({
      periodStart: "2026-08-03",
      periodEnd: "2026-08-09",
      payDate: "2026-08-14",
      cutoff: "Weekly · Wk 32",
      schedule: "Weekly",
    });

    expect(allRuns()).toHaveLength(before + 1);
    expect(created.status).toBe("Draft");
    expect(created.period).toContain("Aug"); // label derived from ISO bounds
    expect(created.lines.length).toBeGreaterThan(0); // starts from the register
    expect(runById(created.id)!.cutoff).toBe("Weekly · Wk 32");
  });

  it("sorts a newly created later-dated run to the top", async () => {
    const { allRuns, createRun } = await import("./index");
    const created = createRun({
      periodStart: "2026-09-01",
      periodEnd: "2026-09-15",
      payDate: "2026-09-20",
      cutoff: "1st Cutoff",
      schedule: "Semi-monthly",
    });
    expect(allRuns()[0].id).toBe(created.id); // newest period first
  });

  it("edits a run's dates and re-derives the labels", async () => {
    const { createRun, updateRunMeta, runById } = await import("./index");
    const created = createRun({
      periodStart: "2026-08-01",
      periodEnd: "2026-08-15",
      payDate: "2026-08-20",
      cutoff: "1st Cutoff",
      schedule: "Semi-monthly",
    });

    updateRunMeta(created.id, {
      periodStart: "2026-08-01",
      periodEnd: "2026-08-31",
      payDate: "2026-09-05",
      cutoff: "Monthly",
      schedule: "Monthly",
    });

    const after = runById(created.id)!;
    expect(after.cutoff).toBe("Monthly");
    expect(after.schedule).toBe("Monthly");
    expect(after.periodEnd).toBe("2026-08-31");
    expect(after.period).toContain("Aug 31");
  });

  it("edits a SEED run's dates through an overlay without losing it", async () => {
    const { allRuns, updateRunMeta, runById } = await import("./index");
    const seed = allRuns().find((r) => r.status === "For Approval")!;
    updateRunMeta(seed.id, {
      periodStart: "2026-07-02",
      periodEnd: "2026-07-16",
      payDate: "2026-07-21",
      cutoff: "Adjusted",
      schedule: "Semi-monthly",
    });
    expect(runById(seed.id)!.cutoff).toBe("Adjusted");
  });

  it("deletes a created run but refuses to delete a seed run", async () => {
    const { allRuns, createRun, deleteRun, isCreatedRun } = await import("./index");
    const created = createRun({
      periodStart: "2026-08-01",
      periodEnd: "2026-08-15",
      payDate: "2026-08-20",
      cutoff: "1st Cutoff",
      schedule: "Semi-monthly",
    });
    const seedId = allRuns().find((r) => !isCreatedRun(r.id))!.id;

    expect(deleteRun(seedId)).toBe(false);
    expect(deleteRun(created.id)).toBe(true);
    expect(allRuns().some((r) => r.id === created.id)).toBe(false);
  });

  it("persists a created run and its edits across a reload", async () => {
    const first = await import("./index");
    const created = first.createRun({
      periodStart: "2026-08-01",
      periodEnd: "2026-08-15",
      payDate: "2026-08-20",
      cutoff: "1st Cutoff",
      schedule: "Semi-monthly",
    });
    first.updateRunLine(created.id, created.lines[0].employeeId, { loans: 111 });
    first.approveRun(created.id); // Draft → For Approval

    vi.resetModules();
    const reloaded = await import("./index");
    const after = reloaded.runById(created.id)!;
    expect(after.status).toBe("For Approval");
    expect(
      after.lines.find((l) => l.employeeId === created.lines[0].employeeId)!.loans,
    ).toBe(111);
  });
});
