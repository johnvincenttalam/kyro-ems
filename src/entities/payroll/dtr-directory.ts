/**
 * Daily time records, as an admin has kept them.
 *
 * The seed (`dtrEntries` in `data.ts`) is the biometric-imported cutoff. This
 * store layers two admin actions over it — DTR rows *edited* by hand, and rows
 * *inserted* manually (a correction the biometric device missed) — keyed by
 * employee-and-date, since a DTR row is unique per person per day. Same reason
 * the other stores exist: an edit that only lived in React state would be a
 * mock-up of correcting a time record, not the act of it.
 *
 * Editing and inserting are the same operation — an upsert on (employee, date).
 * `dayType` is derived from the date (`dayTypeFor`), never typed, so a Sunday
 * row can't be mislabelled a regular day.
 *
 * Same singleton pub-sub shape as the other stores, persisted to localStorage.
 * A real backend deletes this file and PUTs the DTR row to the API.
 */
import { useEffect, useState } from "react";
import { dayTypeFor, dtrEntries } from "./data";
import type { DtrEntry, DtrStatus } from "./model";

const STORAGE_KEY = "app_dtr_entries";

/** The fields the Add/Edit DTR form collects. `dayType` is derived from `date`. */
export interface DtrEntryInput {
  employeeId: string;
  date: string;
  status: DtrStatus;
  /** "" means no punch. */
  timeIn: string;
  timeOut: string;
  hoursWorked: number;
  lateMinutes: number;
  undertimeMinutes: number;
  overtimeHours: number;
  nightDiffHours: number;
}

/** A DTR row is unique per employee per day. */
export function dtrKey(employeeId: string, date: string): string {
  return `${employeeId}__${date}`;
}

/** employee+date key → the row an admin edited or inserted. */
type DtrMap = Record<string, DtrEntry>;

function isDtrMap(value: unknown): value is DtrMap {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((v) => {
    if (typeof v !== "object" || v === null) return false;
    const c = v as Partial<DtrEntry>;
    return typeof c.employeeId === "string" && typeof c.date === "string";
  });
}

function read(): DtrMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      // A half-valid map is the same ambiguity as none: fall back to the seed
      // rather than render a row missing the fields the table reads.
      if (isDtrMap(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return {};
}

let overrides: DtrMap = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

/**
 * Every DTR row: the seed with edits applied, plus any manually inserted rows
 * whose (employee, date) isn't in the seed. Sorted newest date first, so the
 * full log reads top-down like a ledger.
 */
export function allDtrEntries(): DtrEntry[] {
  const seedApplied =
    Object.keys(overrides).length === 0
      ? dtrEntries
      : dtrEntries.map((e) => overrides[dtrKey(e.employeeId, e.date)] ?? e);
  const seedKeys = new Set(
    dtrEntries.map((e) => dtrKey(e.employeeId, e.date)),
  );
  const inserted = Object.entries(overrides)
    .filter(([k]) => !seedKeys.has(k))
    .map(([, v]) => v);
  return [...seedApplied, ...inserted].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
}

/** The distinct dates present, newest first — for the date filter. */
export function dtrAllDates(): string[] {
  return [...new Set(allDtrEntries().map((e) => e.date))].sort((a, b) =>
    b.localeCompare(a),
  );
}

/** Create or replace a DTR row for an employee on a date; returns the row. */
export function upsertDtrEntry(input: DtrEntryInput): DtrEntry {
  const entry: DtrEntry = {
    employeeId: input.employeeId,
    date: input.date,
    dayType: dayTypeFor(input.date),
    status: input.status,
    timeIn: input.timeIn.trim() || null,
    timeOut: input.timeOut.trim() || null,
    hoursWorked: input.hoursWorked,
    lateMinutes: input.lateMinutes,
    undertimeMinutes: input.undertimeMinutes,
    overtimeHours: input.overtimeHours,
    nightDiffHours: input.nightDiffHours,
  };
  overrides = { ...overrides, [dtrKey(input.employeeId, input.date)]: entry };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    /* ignore */
  }
  notify();
  return entry;
}

/** Subscribe a component to DTR changes. */
export function useDtrEntries(): DtrEntry[] {
  const [list, setList] = useState(allDtrEntries);
  useEffect(() => {
    const update = () => setList(allDtrEntries());
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return list;
}
