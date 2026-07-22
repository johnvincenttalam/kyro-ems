/**
 * 13th-month pay, as an admin has released and adjusted it.
 *
 * The seed accrues each employee's 13th month and marks it simply Paid/Unpaid.
 * But a real company rarely pays it all at once on Dec 24 — many split it, e.g.
 * half in July (a "mid-year bonus") and the balance in December. So this store
 * models the benefit as a set of **releases**, each with its own date and
 * amount: an admin releases a tranche on a chosen date, and the record's status
 * follows the money (Unpaid → Partial → Released) instead of a fixed deadline.
 * The admin can also edit an employee's accrued amount and other benefits.
 *
 * Singleton pub-sub, persisted to localStorage. A real backend deletes this and
 * stores releases on the payroll ledger.
 */
import { useEffect, useState } from "react";
import { thirteenthMonth } from "./data";
import {
  thirteenthMonthTaxableExcess,
  type ThirteenthMonthRecord,
} from "./model";

const STORAGE_KEY = "app_13th_releases";

/** One tranche of 13th-month pay released on a date. */
export interface ThirteenthRelease {
  date: string; // ISO
  amount: number;
}

export const THIRTEENTH_RELEASE_STATUSES = ["Unpaid", "Partial", "Released"] as const;
export type ThirteenthReleaseStatus = (typeof THIRTEENTH_RELEASE_STATUSES)[number];

/** A 13th-month row with releases and the derived totals the page renders. */
export interface ThirteenthRow {
  employeeId: string;
  monthsWorked: number;
  basicEarnedYtd: number;
  amountDue: number;
  otherBenefits: number;
  taxableExcess: number;
  releases: ThirteenthRelease[];
  released: number;
  remaining: number;
  status: ThirteenthReleaseStatus;
  lastReleaseDate: string | null;
}

interface Override {
  amountDue?: number;
  otherBenefits?: number;
  releases?: ThirteenthRelease[];
}
type OverrideMap = Record<string, Override>;

const round2 = (n: number) => Math.round(n * 100) / 100;

function isOverrideMap(value: unknown): value is OverrideMap {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((v) => {
    if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
    const o = v as Override;
    if (o.releases !== undefined) {
      if (!Array.isArray(o.releases)) return false;
      if (
        !o.releases.every(
          (r) => typeof r?.date === "string" && typeof r?.amount === "number",
        )
      )
        return false;
    }
    return true;
  });
}

function read(): OverrideMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isOverrideMap(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return {};
}

let overrides: OverrideMap = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    /* ignore */
  }
}

function seedRec(empId: string): ThirteenthMonthRecord | undefined {
  return thirteenthMonth.find((r) => r.employeeId === empId);
}

/** A seed "Paid" record reads as one full release on its paid date. */
function baselineReleases(rec: ThirteenthMonthRecord): ThirteenthRelease[] {
  return rec.status === "Paid" && rec.paidDate
    ? [{ date: rec.paidDate, amount: rec.amountDue }]
    : [];
}

interface Effective {
  amountDue: number;
  otherBenefits: number;
  releases: ThirteenthRelease[];
  released: number;
  remaining: number;
}

function effective(rec: ThirteenthMonthRecord, map: OverrideMap): Effective {
  const o = map[rec.employeeId];
  const amountDue = o?.amountDue ?? rec.amountDue;
  const otherBenefits = o?.otherBenefits ?? rec.otherBenefits;
  const releases = o?.releases ?? baselineReleases(rec);
  const released = round2(releases.reduce((s, r) => s + r.amount, 0));
  const remaining = round2(Math.max(0, amountDue - released));
  return { amountDue, otherBenefits, releases, released, remaining };
}

function toRow(rec: ThirteenthMonthRecord): ThirteenthRow {
  const e = effective(rec, overrides);
  const status: ThirteenthReleaseStatus =
    e.released <= 0.005 ? "Unpaid" : e.remaining <= 0.005 ? "Released" : "Partial";
  const dates = e.releases.map((r) => r.date).sort();
  return {
    employeeId: rec.employeeId,
    monthsWorked: rec.monthsWorked,
    basicEarnedYtd: rec.basicEarnedYtd,
    amountDue: e.amountDue,
    otherBenefits: e.otherBenefits,
    taxableExcess: thirteenthMonthTaxableExcess(e.amountDue, e.otherBenefits),
    releases: e.releases,
    released: e.released,
    remaining: e.remaining,
    status,
    lastReleaseDate: dates.length ? dates[dates.length - 1] : null,
  };
}

/** Every employee's 13th-month row, releases and edits applied. */
export function allThirteenth(): ThirteenthRow[] {
  return thirteenthMonth.map(toRow);
}

/** Edit an employee's accrued amount and/or other benefits. */
export function updateThirteenth(
  empId: string,
  patch: { amountDue?: number; otherBenefits?: number },
): void {
  overrides = { ...overrides, [empId]: { ...overrides[empId], ...patch } };
  persist();
  notify();
}

/** Replace an employee's full list of release tranches (used by the editor). */
export function setThirteenthReleases(
  empId: string,
  releases: ThirteenthRelease[],
): void {
  overrides = { ...overrides, [empId]: { ...overrides[empId], releases } };
  persist();
  notify();
}

/** Release a tranche to one employee on a date; the amount is capped at remaining. */
export function releaseThirteenth(empId: string, date: string, amount: number): void {
  const rec = seedRec(empId);
  if (!rec || !date) return;
  const e = effective(rec, overrides);
  const amt = round2(Math.min(amount, e.remaining));
  if (amt <= 0) return;
  overrides = {
    ...overrides,
    [empId]: { ...overrides[empId], releases: [...e.releases, { date, amount: amt }] },
  };
  persist();
  notify();
}

/**
 * Release the same portion to many employees on one date — the "half in July"
 * move. `percent` of each person's accrued amount, capped at their remaining
 * balance so a second run doesn't over-pay. Returns how many actually received
 * a release.
 */
export function bulkReleaseThirteenth(
  empIds: string[],
  date: string,
  percent: number,
): number {
  if (!date || percent <= 0) return 0;
  let next = { ...overrides };
  let count = 0;
  for (const id of empIds) {
    const rec = seedRec(id);
    if (!rec) continue;
    const e = effective(rec, next);
    const amt = round2(Math.min((e.amountDue * percent) / 100, e.remaining));
    if (amt <= 0) continue;
    next = {
      ...next,
      [id]: { ...next[id], releases: [...e.releases, { date, amount: amt }] },
    };
    count += 1;
  }
  if (count > 0) {
    overrides = next;
    persist();
    notify();
  }
  return count;
}

/** Subscribe a component to 13th-month changes. */
export function useThirteenth(): ThirteenthRow[] {
  const [list, setList] = useState(allThirteenth);
  useEffect(() => {
    const update = () => setList(allThirteenth());
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return list;
}
