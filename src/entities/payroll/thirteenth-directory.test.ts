import { describe, it, expect, beforeEach, vi } from "vitest";

const STORAGE_KEY = "app_13th_releases";

describe("13th-month release store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("returns a row per employee with a release status", async () => {
    const { allThirteenth, thirteenthMonth } = await import("./index");
    const rows = allThirteenth();
    expect(rows).toHaveLength(thirteenthMonth.length);
    for (const r of rows) {
      expect(["Unpaid", "Partial", "Released"]).toContain(r.status);
    }
  });

  // The "half in July, half in December" split.
  it("splits a release across two dates and tracks Partial → Released", async () => {
    const { allThirteenth, releaseThirteenth, bulkReleaseThirteenth } =
      await import("./index");
    const target = allThirteenth().find((r) => r.status === "Unpaid")!;
    const due = target.amountDue;

    // Half in July.
    releaseThirteenth(target.employeeId, "2026-07-15", due / 2);
    let row = (await import("./index"))
      .allThirteenth()
      .find((r) => r.employeeId === target.employeeId)!;
    expect(row.status).toBe("Partial");
    expect(row.released).toBeCloseTo(due / 2, 2);
    expect(row.remaining).toBeCloseTo(due / 2, 2);

    // The rest in December, via a full-remaining bulk release.
    bulkReleaseThirteenth([target.employeeId], "2026-12-20", 100);
    row = (await import("./index"))
      .allThirteenth()
      .find((r) => r.employeeId === target.employeeId)!;
    expect(row.status).toBe("Released");
    expect(row.remaining).toBeCloseTo(0, 2);
    expect(row.releases).toHaveLength(2);
    expect(row.lastReleaseDate).toBe("2026-12-20");
  });

  it("caps a release at the remaining balance — never over-pays", async () => {
    const { allThirteenth, releaseThirteenth, thirteenthMonth } =
      await import("./index");
    const target = allThirteenth().find((r) => r.status === "Unpaid")!;
    releaseThirteenth(target.employeeId, "2026-07-15", target.amountDue * 5);
    const row = allThirteenth().find((r) => r.employeeId === target.employeeId)!;
    expect(row.released).toBeCloseTo(target.amountDue, 2);
    expect(row.remaining).toBeCloseTo(0, 2);
    // Seed untouched.
    expect(thirteenthMonth.find((r) => r.employeeId === target.employeeId)).toBeTruthy();
  });

  it("bulk-releases 50% to many, capped per employee", async () => {
    const { allThirteenth, bulkReleaseThirteenth } = await import("./index");
    const unpaid = allThirteenth()
      .filter((r) => r.status === "Unpaid")
      .slice(0, 3);
    const ids = unpaid.map((r) => r.employeeId);

    const count = bulkReleaseThirteenth(ids, "2026-07-15", 50);

    expect(count).toBe(ids.length);
    for (const u of unpaid) {
      const row = allThirteenth().find((r) => r.employeeId === u.employeeId)!;
      expect(row.released).toBeCloseTo(u.amountDue / 2, 2);
      expect(row.status).toBe("Partial");
    }
  });

  it("edits accrued amount and other benefits, recomputing the excess", async () => {
    const { allThirteenth, updateThirteenth } = await import("./index");
    const target = allThirteenth()[0];

    updateThirteenth(target.employeeId, { amountDue: 120000, otherBenefits: 0 });

    const row = allThirteenth().find((r) => r.employeeId === target.employeeId)!;
    expect(row.amountDue).toBe(120000);
    // 120,000 - 90,000 cap = 30,000 taxable.
    expect(row.taxableExcess).toBeCloseTo(30000, 2);
  });

  it("persists releases across a reload", async () => {
    const first = await import("./index");
    const target = first.allThirteenth().find((r) => r.status === "Unpaid")!;
    first.releaseThirteenth(target.employeeId, "2026-07-15", 1000);

    vi.resetModules();
    const reloaded = await import("./index");
    const row = reloaded
      .allThirteenth()
      .find((r) => r.employeeId === target.employeeId)!;
    expect(row.released).toBeCloseTo(1000, 2);
  });

  it("falls back to the seed when storage holds malformed JSON", async () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const { allThirteenth, thirteenthMonth } = await import("./index");
    expect(allThirteenth()).toHaveLength(thirteenthMonth.length);
  });
});
