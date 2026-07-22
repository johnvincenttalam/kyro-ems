import { describe, it, expect, beforeEach, vi } from "vitest";
import type { DtrEntryInput } from "./dtr-directory";

const STORAGE_KEY = "app_dtr_entries";

const INSERT: DtrEntryInput = {
  employeeId: "EMP-001",
  date: "2026-07-20", // not in the seed cutoff
  status: "Present",
  timeIn: "08:00",
  timeOut: "17:00",
  hoursWorked: 8,
  lateMinutes: 0,
  undertimeMinutes: 0,
  overtimeHours: 2,
  nightDiffHours: 0,
};

describe("dtr directory store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("starts as exactly the seed", async () => {
    const { allDtrEntries, dtrEntries } = await import("./index");
    expect(allDtrEntries()).toHaveLength(dtrEntries.length);
  });

  it("inserts a manual record on a date outside the seed cutoff", async () => {
    const { upsertDtrEntry, allDtrEntries, dtrEntries } = await import("./index");
    upsertDtrEntry(INSERT);

    const list = allDtrEntries();
    expect(list).toHaveLength(dtrEntries.length + 1);
    const row = list.find(
      (e) => e.employeeId === "EMP-001" && e.date === "2026-07-20",
    )!;
    expect(row.overtimeHours).toBe(2);
    // Day type is derived from the date, not typed.
    expect(row.dayType).toBe("Regular");
    // Empty punches normalize to null, not "".
    expect(row.timeIn).toBe("08:00");
  });

  it("normalizes blank punches to null", async () => {
    const { upsertDtrEntry } = await import("./index");
    const saved = upsertDtrEntry({
      ...INSERT,
      status: "Absent",
      timeIn: "",
      timeOut: "",
      hoursWorked: 0,
    });
    expect(saved.timeIn).toBeNull();
    expect(saved.timeOut).toBeNull();
  });

  // Editing an existing (employee, date) REPLACES it — the same upsert, keyed by
  // person and day, so a correction never spawns a duplicate row.
  it("edits an existing seed record in place without adding a row", async () => {
    const { upsertDtrEntry, allDtrEntries, dtrEntries, dtrEntriesFor } =
      await import("./index");
    const seedRow = dtrEntriesFor("2026-07-14")[0];

    upsertDtrEntry({
      employeeId: seedRow.employeeId,
      date: seedRow.date,
      status: "Late",
      timeIn: "09:30",
      timeOut: "17:00",
      hoursWorked: 6.5,
      lateMinutes: 90,
      undertimeMinutes: 0,
      overtimeHours: 0,
      nightDiffHours: 0,
    });

    const list = allDtrEntries();
    expect(list).toHaveLength(dtrEntries.length); // replaced, not appended
    const edited = list.find(
      (e) => e.employeeId === seedRow.employeeId && e.date === seedRow.date,
    )!;
    expect(edited.status).toBe("Late");
    expect(edited.lateMinutes).toBe(90);
  });

  it("persists across a reload", async () => {
    const first = await import("./index");
    first.upsertDtrEntry(INSERT);

    vi.resetModules();
    const reloaded = await import("./index");
    expect(
      reloaded
        .allDtrEntries()
        .some((e) => e.employeeId === "EMP-001" && e.date === "2026-07-20"),
    ).toBe(true);
  });

  it("exposes all distinct dates including the inserted one, newest first", async () => {
    const { upsertDtrEntry, dtrAllDates } = await import("./index");
    upsertDtrEntry(INSERT);
    const dates = dtrAllDates();
    expect(dates[0]).toBe("2026-07-20"); // newest
    expect(dates).toContain("2026-07-07");
  });

  it("falls back to the seed when storage holds malformed JSON", async () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const { allDtrEntries, dtrEntries } = await import("./index");
    expect(allDtrEntries()).toHaveLength(dtrEntries.length);
  });
});
