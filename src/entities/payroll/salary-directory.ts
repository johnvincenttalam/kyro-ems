/**
 * Salary structures, as an admin has set them.
 *
 * The seed (`salaryStructures` in `data.ts`) is one structure per seeded
 * employee. This store layers the structures created or replaced through "New
 * Salary Structure" over that seed, keyed by employee id, and also carries a
 * structure for an *added* employee (who has none in the seed). Same reason the
 * other stores exist: a form that only pushed onto React state would be a
 * mock-up of setting someone's pay, not the act of it — reload and it's gone.
 *
 * A structure is keyed by employee (one active structure each), so saving a new
 * one for someone who already has it *replaces* it — a new effective-dated
 * structure, which is how a raise is recorded. The derived numbers (daily and
 * hourly rate, the three statutory bases) are computed here from basic pay with
 * the same helpers the seed uses, so the setup page and the payroll register
 * never disagree.
 *
 * Same singleton pub-sub shape as the other stores, persisted to localStorage.
 * A real backend deletes this file and PUTs the structure to the API.
 */
import { useEffect, useState } from "react";
import { salaryStructures } from "./data";
import {
  dailyRateOf,
  hourlyRateOf,
  pagibigBaseOf,
  philhealthBaseOf,
  sssBaseOf,
  type BankName,
  type PaySchedule,
  type SalaryStructure,
  type TaxStatus,
} from "./model";

const STORAGE_KEY = "app_salary_structures";

/** The fields the New Salary Structure form collects; rates/bases are derived. */
export interface NewSalaryStructureInput {
  employeeId: string;
  basicSalary: number;
  schedule: PaySchedule;
  cola: number;
  transportAllowance: number;
  mealAllowance: number;
  deMinimis: number;
  taxStatus: TaxStatus;
  bank: BankName;
  bankAccount: string;
  effectiveDate: string;
}

/** employee id → the structure an admin set for them. */
type StructureMap = Record<string, SalaryStructure>;

function isStructureMap(value: unknown): value is StructureMap {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((v) => {
    if (typeof v !== "object" || v === null) return false;
    const c = v as Partial<SalaryStructure>;
    return typeof c.employeeId === "string" && typeof c.basicSalary === "number";
  });
}

function read(): StructureMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      // A half-valid map is the same ambiguity as none: fall back to the seed
      // rather than render a row missing the money fields the table reads.
      if (isStructureMap(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return {};
}

let overrides: StructureMap = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

/**
 * The full structure list: the seed with any replacements applied, followed by
 * structures for employees who weren't in the seed (i.e. added since).
 */
export function allSalaryStructures(): SalaryStructure[] {
  if (Object.keys(overrides).length === 0) return salaryStructures;
  const seedApplied = salaryStructures.map((s) => overrides[s.employeeId] ?? s);
  const seedIds = new Set(salaryStructures.map((s) => s.employeeId));
  const extra = Object.values(overrides).filter((s) => !seedIds.has(s.employeeId));
  return [...seedApplied, ...extra];
}

/** Whether an employee already has a structure (seed or admin-set). */
export function hasSalaryStructure(employeeId: string): boolean {
  return (
    employeeId in overrides ||
    salaryStructures.some((s) => s.employeeId === employeeId)
  );
}

/** Create or replace an employee's salary structure, and return the record. */
export function upsertSalaryStructure(input: NewSalaryStructureInput): SalaryStructure {
  const structure: SalaryStructure = {
    employeeId: input.employeeId,
    basicSalary: input.basicSalary,
    schedule: input.schedule,
    // Derived from basic pay, never typed — the same rule the seed follows.
    dailyRate: dailyRateOf(input.basicSalary),
    hourlyRate: hourlyRateOf(input.basicSalary),
    cola: input.cola,
    transportAllowance: input.transportAllowance,
    mealAllowance: input.mealAllowance,
    deMinimis: input.deMinimis,
    taxStatus: input.taxStatus,
    sssBase: sssBaseOf(input.basicSalary),
    philhealthBase: philhealthBaseOf(input.basicSalary),
    pagibigBase: pagibigBaseOf(input.basicSalary),
    bank: input.bank,
    bankAccount: input.bankAccount,
    effectiveDate: input.effectiveDate,
  };
  overrides = { ...overrides, [input.employeeId]: structure };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    /* ignore */
  }
  notify();
  return structure;
}

/** Subscribe a component to structure changes. */
export function useSalaryStructures(): SalaryStructure[] {
  const [list, setList] = useState(allSalaryStructures);
  useEffect(() => {
    const update = () => setList(allSalaryStructures());
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return list;
}
