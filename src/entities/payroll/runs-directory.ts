/**
 * Payroll runs, as an admin has worked them.
 *
 * The seed gives one fully-computed current run (`currentRun`) plus a handful of
 * past cutoffs (`payrollHistory`). This store turns that into a real, editable
 * list of runs and layers four admin actions over it:
 *   - *create* a new run for any date range (a company's cutoffs aren't always
 *     the 1st and 16th — weekly, monthly, and off-cycle runs are all valid);
 *   - *edit* a run's dates, cutoff label, and schedule;
 *   - *edit* a per-employee register line (gross/net re-derive from the parts);
 *   - advance a run's *status* (submit → approve → mark paid).
 *
 * Everything is keyed by run id and persisted, so a run an admin creates or a
 * date they change survives a reload — the point of the whole thing, since a
 * demo company won't run on the 1st-and-16th cutoffs baked into the seed.
 *
 * Singleton pub-sub shape, persisted to localStorage. A real backend deletes
 * this file and POSTs/PUTs runs to the API.
 */
import { useEffect, useState } from "react";
import { currentRun, payrollHistory } from "./data";
import type {
  PaySchedule,
  PayrollRun,
  PayrollStatus,
  PayslipLine,
} from "./model";

const STATUS_KEY = "app_run_status";
const EDITS_KEY = "app_run_line_edits";
const META_KEY = "app_run_meta";
const CREATED_KEY = "app_created_runs";

/** The workflow, in order. A run advances one step at a time. */
export const PAYROLL_STATUS_ORDER: PayrollStatus[] = [
  "Draft",
  "For Approval",
  "Approved",
  "Paid",
];

/** The label for the button that advances a run out of its current status. */
export function nextStatusAction(status: PayrollStatus): string | null {
  switch (status) {
    case "Draft":
      return "Submit for Approval";
    case "For Approval":
      return "Approve Run";
    case "Approved":
      return "Mark as Paid";
    default:
      return null; // Paid — nothing further
  }
}

/** The numeric parts of a line an admin may edit; the rest are derived. */
export type LinePatch = Partial<
  Pick<
    PayslipLine,
    | "basic"
    | "allowance"
    | "overtimePay"
    | "holidayPay"
    | "nightDiff"
    | "sss"
    | "philhealth"
    | "pagibig"
    | "tax"
    | "loans"
    | "otherDeductions"
  >
>;

/** The date/label fields the New / Edit Run form collects. */
export interface RunDatesInput {
  periodStart: string; // ISO
  periodEnd: string; // ISO
  payDate: string; // ISO
  cutoff: string;
  schedule: PaySchedule;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Re-derive gross, total deductions, and net from a line's parts. */
export function recomputeLine(l: PayslipLine): PayslipLine {
  const grossPay = round2(
    l.basic + l.allowance + l.overtimePay + l.holidayPay + l.nightDiff,
  );
  const totalDeductions = round2(
    l.sss + l.philhealth + l.pagibig + l.tax + l.loans + l.otherDeductions,
  );
  return { ...l, grossPay, totalDeductions, netPay: round2(grossPay - totalDeductions) };
}

// ---------------------------------------------------------------------------
// Date formatting — human labels derived from ISO bounds
// ---------------------------------------------------------------------------

function md(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
}

function mdy(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** "2026-08-01".."2026-08-15" → "Aug 1 – Aug 15, 2026". */
export function formatPeriodLabel(start: string, end: string): string {
  if (!start || !end) return "";
  return `${md(start)} – ${mdy(end)}`;
}

/** "2026-08-20" → "Aug 20, 2026". */
export function formatDateLabel(iso: string): string {
  return iso ? mdy(iso) : "";
}

// ---------------------------------------------------------------------------
// Seed runs
// ---------------------------------------------------------------------------

/** A past cutoff's register, derived from the current lines with a small factor
 *  on the variable-pay pieces so each historical run reads distinctly. */
function historicLine(l: PayslipLine, factor: number): PayslipLine {
  return recomputeLine({
    ...l,
    overtimePay: round2(l.overtimePay * factor),
    holidayPay: round2(l.holidayPay * factor),
    nightDiff: round2(l.nightDiff * factor),
  });
}

/** "PR-2026-06B" → "2nd Cutoff"; "…A" → "1st Cutoff". */
function cutoffOf(id: string): string {
  return id.trim().toUpperCase().endsWith("B") ? "2nd Cutoff" : "1st Cutoff";
}

/** ISO bounds for the seeded runs, so seed and created runs sort on one key. */
const SEED_DATES: Record<string, { start: string; end: string; pay: string }> = {
  "PR-2026-07A": { start: "2026-07-01", end: "2026-07-15", pay: "2026-07-20" },
  "PR-2026-06B": { start: "2026-06-16", end: "2026-06-30", pay: "2026-07-05" },
  "PR-2026-06A": { start: "2026-06-01", end: "2026-06-15", pay: "2026-06-20" },
  "PR-2026-05B": { start: "2026-05-16", end: "2026-05-31", pay: "2026-06-05" },
  "PR-2026-05A": { start: "2026-05-01", end: "2026-05-15", pay: "2026-05-20" },
};

const SEED_RUNS: PayrollRun[] = [
  {
    ...currentRun,
    periodStart: SEED_DATES[currentRun.id]?.start,
    periodEnd: SEED_DATES[currentRun.id]?.end,
    payDateISO: SEED_DATES[currentRun.id]?.pay,
  },
  ...payrollHistory.map((h, i) => ({
    id: h.id,
    period: h.period,
    cutoff: cutoffOf(h.id),
    payDate: h.payDate,
    schedule: "Semi-monthly" as const,
    status: h.status as PayrollStatus,
    lines: currentRun.lines.map((l) => historicLine(l, 0.99 - i * 0.015)),
    periodStart: SEED_DATES[h.id]?.start,
    periodEnd: SEED_DATES[h.id]?.end,
    payDateISO: SEED_DATES[h.id]?.pay,
  })),
];

// ---------------------------------------------------------------------------
// Persisted overlays
// ---------------------------------------------------------------------------

type StatusMap = Record<string, PayrollStatus>;
type EditMap = Record<string, Record<string, LinePatch>>;
/** Per-run metadata overrides (dates, cutoff, schedule). */
type MetaPatch = Partial<
  Pick<
    PayrollRun,
    "period" | "cutoff" | "payDate" | "schedule" | "periodStart" | "periodEnd" | "payDateISO"
  >
>;
type MetaMap = Record<string, MetaPatch>;

function isStatusMap(value: unknown): value is StatusMap {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every(
    (v) => typeof v === "string" && (PAYROLL_STATUS_ORDER as string[]).includes(v),
  );
}

function isObjectMap(value: unknown): value is Record<string, object> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every(
    (v) => typeof v === "object" && v !== null && !Array.isArray(v),
  );
}

function isRunArray(value: unknown): value is PayrollRun[] {
  return (
    Array.isArray(value) &&
    value.every((r) => {
      if (typeof r !== "object" || r === null) return false;
      const c = r as Partial<PayrollRun>;
      return (
        typeof c.id === "string" &&
        typeof c.status === "string" &&
        Array.isArray(c.lines)
      );
    })
  );
}

function readJson<T>(key: string, guard: (v: unknown) => v is T, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (guard(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return fallback;
}

let statusByRun: StatusMap = readJson(STATUS_KEY, isStatusMap, {});
let editsByRun: EditMap = readJson(EDITS_KEY, isObjectMap as (v: unknown) => v is EditMap, {});
let metaByRun: MetaMap = readJson(META_KEY, isObjectMap as (v: unknown) => v is MetaMap, {});
let createdRuns: PayrollRun[] = readJson(CREATED_KEY, isRunArray, []);
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function persist(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

/** The base runs before overlays: created ones first, then the seed. */
function baseRuns(): PayrollRun[] {
  return [...createdRuns, ...SEED_RUNS];
}

function baseRun(id: string): PayrollRun | undefined {
  return baseRuns().find((r) => r.id === id);
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

/** Sort key: the period start, so weekly/monthly/off-cycle runs order correctly. */
function startKey(run: PayrollRun): string {
  return run.periodStart ?? run.id;
}

/** Every run with meta, status, and line edits applied — newest period first. */
export function allRuns(): PayrollRun[] {
  return baseRuns()
    .map((run) => {
      const merged = metaByRun[run.id] ? { ...run, ...metaByRun[run.id] } : run;
      const status = statusByRun[run.id] ?? merged.status;
      const edits = editsByRun[run.id];
      const lines = edits
        ? merged.lines.map((l) =>
            edits[l.employeeId] ? recomputeLine({ ...l, ...edits[l.employeeId] }) : l,
          )
        : merged.lines;
      return { ...merged, status, lines };
    })
    .sort((a, b) => startKey(b).localeCompare(startKey(a)));
}

export function runById(id: string): PayrollRun | undefined {
  return allRuns().find((r) => r.id === id);
}

/** True for a run the admin created (removable); false for a seeded run. */
export function isCreatedRun(id: string): boolean {
  return createdRuns.some((r) => r.id === id);
}

/** The employee ids an admin has edited on a run. */
export function editedEmployeeIds(runId: string): string[] {
  return Object.keys(editsByRun[runId] ?? {});
}

/** How many lines an admin has edited on a run (0 if none). */
export function editedLineCount(runId: string): number {
  return editedEmployeeIds(runId).length;
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

/** A fresh, unique run id from the period start, e.g. "PR-20260801". */
function newRunId(periodStart: string): string {
  const base = `PR-${periodStart.replace(/-/g, "")}`;
  const taken = new Set(baseRuns().map((r) => r.id));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/**
 * Create a new run for the given dates. Its register starts from the current
 * run's computed baseline (same people, same salaries) as a Draft the admin
 * then reviews, edits, and approves.
 */
export function createRun(input: RunDatesInput): PayrollRun {
  const run: PayrollRun = {
    id: newRunId(input.periodStart),
    period: formatPeriodLabel(input.periodStart, input.periodEnd),
    cutoff: input.cutoff.trim() || "Cutoff",
    payDate: formatDateLabel(input.payDate),
    schedule: input.schedule,
    status: "Draft",
    lines: currentRun.lines.map((l) => ({ ...l })),
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    payDateISO: input.payDate,
  };
  createdRuns = [run, ...createdRuns];
  persist(CREATED_KEY, createdRuns);
  notify();
  return run;
}

/** Edit a run's dates, cutoff, and schedule (works on seed and created runs). */
export function updateRunMeta(runId: string, input: RunDatesInput): void {
  const patch: MetaPatch = {
    period: formatPeriodLabel(input.periodStart, input.periodEnd),
    cutoff: input.cutoff.trim() || "Cutoff",
    payDate: formatDateLabel(input.payDate),
    schedule: input.schedule,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    payDateISO: input.payDate,
  };
  // A created run stores its fields directly; a seed run gets an overlay.
  if (isCreatedRun(runId)) {
    createdRuns = createdRuns.map((r) => (r.id === runId ? { ...r, ...patch } : r));
    persist(CREATED_KEY, createdRuns);
  } else {
    metaByRun = { ...metaByRun, [runId]: { ...metaByRun[runId], ...patch } };
    persist(META_KEY, metaByRun);
  }
  notify();
}

/** Remove a run the admin created. Seeded runs can't be deleted. */
export function deleteRun(runId: string): boolean {
  if (!isCreatedRun(runId)) return false;
  createdRuns = createdRuns.filter((r) => r.id !== runId);
  persist(CREATED_KEY, createdRuns);
  // Drop any overlays that referenced it.
  if (editsByRun[runId]) {
    const { [runId]: _e, ...rest } = editsByRun;
    editsByRun = rest;
    persist(EDITS_KEY, editsByRun);
  }
  if (statusByRun[runId]) {
    const { [runId]: _s, ...rest } = statusByRun;
    statusByRun = rest;
    persist(STATUS_KEY, statusByRun);
  }
  notify();
  return true;
}

/** Edit one employee's line on a run. Persisted; re-derives the totals on read. */
export function updateRunLine(
  runId: string,
  employeeId: string,
  patch: LinePatch,
): void {
  const forRun = editsByRun[runId] ?? {};
  editsByRun = {
    ...editsByRun,
    [runId]: { ...forRun, [employeeId]: { ...forRun[employeeId], ...patch } },
  };
  persist(EDITS_KEY, editsByRun);
  notify();
}

/** Advance a run one step along the workflow (Draft → For Approval → Approved → Paid). */
export function approveRun(runId: string): PayrollStatus {
  const currentStatus = statusByRun[runId] ?? baseRun(runId)?.status ?? "Draft";
  const idx = PAYROLL_STATUS_ORDER.indexOf(currentStatus);
  const next = PAYROLL_STATUS_ORDER[Math.min(idx + 1, PAYROLL_STATUS_ORDER.length - 1)];
  statusByRun = { ...statusByRun, [runId]: next };
  persist(STATUS_KEY, statusByRun);
  notify();
  return next;
}

/**
 * Discard manual edits on a run and restore the computed baseline. If the run
 * had advanced past "For Approval", it drops back there — the basis changed, so
 * it needs re-approval. Returns how many edited lines were reset.
 */
export function recomputeRun(runId: string): number {
  const reset = Object.keys(editsByRun[runId] ?? {}).length;
  if (editsByRun[runId]) {
    const { [runId]: _dropped, ...rest } = editsByRun;
    editsByRun = rest;
    persist(EDITS_KEY, editsByRun);
  }
  const status = statusByRun[runId] ?? baseRun(runId)?.status;
  if (status === "Approved" || status === "Paid") {
    statusByRun = { ...statusByRun, [runId]: "For Approval" };
    persist(STATUS_KEY, statusByRun);
  }
  notify();
  return reset;
}

/** Subscribe a component to run changes. */
export function useRuns(): PayrollRun[] {
  const [list, setList] = useState(allRuns);
  useEffect(() => {
    const update = () => setList(allRuns());
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return list;
}
