/**
 * The employee 201 file, as an admin has edited it.
 *
 * The seed (`employees` in `data.ts`) is the starting roster. This store layers
 * two admin actions over it — people *added* through "Add Employee", and *edits*
 * to any employee (seeded or added) — and hands back the combined list. It
 * exists for the same reason the roster and assignment stores do: a form that
 * only pushed onto React state would be a mock-up of hiring or editing someone,
 * not the act of it — reload the page and the change would be gone.
 *
 * Edits are stored as a per-employee patch keyed by id, so a seeded employee
 * (whose base record is a `const`) can still be changed: the patch is applied on
 * read, never by mutating the seed.
 *
 * Same singleton pub-sub shape as the other stores, persisted to localStorage.
 * A real backend deletes this file and POSTs/PATCHes the employee to the API.
 */
import { useEffect, useState } from "react";
import { initials as monogram } from "@/shared/lib/utils";
import { employees } from "./data";
import type {
  Department,
  Employee,
  EmploymentStatus,
  PaySchedule,
} from "./model";

const STORAGE_KEY = "app_added_employees";
const EDITS_KEY = "app_employee_edits";

/** The fields the Add/Edit Employee form collects; the rest are derived. */
export interface NewEmployeeInput {
  firstName: string;
  lastName: string;
  position: string;
  department: Department;
  status: EmploymentStatus;
  schedule: PaySchedule;
  dateHired: string;
  email: string;
  phone: string;
  basicSalary: number;
  allowance: number;
  projectId: string;
  sssNo: string;
  philhealthNo: string;
  pagibigNo: string;
  tin: string;
  bankAccount: string;
}

/** Same fields as adding — editing an employee changes any of these. */
export type EmployeeEditInput = NewEmployeeInput;

/** A per-employee patch of edited fields, keyed by employee id. */
type EditMap = Record<string, Partial<Employee>>;

function isEmployeeArray(value: unknown): value is Employee[] {
  return (
    Array.isArray(value) &&
    value.every((e) => {
      if (typeof e !== "object" || e === null) return false;
      const c = e as Partial<Employee>;
      return (
        typeof c.id === "string" &&
        typeof c.fullName === "string" &&
        typeof c.department === "string" &&
        typeof c.basicSalary === "number"
      );
    })
  );
}

function isEditMap(value: unknown): value is EditMap {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every(
    (v) => typeof v === "object" && v !== null && !Array.isArray(v),
  );
}

function readAdded(): Employee[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      // A half-valid list is the same ambiguity as none: show only the seed
      // rather than render a roster row missing the fields the table reads.
      if (isEmployeeArray(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return [];
}

function readEdits(): EditMap {
  try {
    const raw = localStorage.getItem(EDITS_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isEditMap(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return {};
}

let added: Employee[] = readAdded();
let edits: EditMap = readEdits();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

/** The full 201 file: the seed plus everyone added, with edits applied. */
export function allEmployees(): Employee[] {
  const base = added.length ? [...employees, ...added] : employees;
  if (Object.keys(edits).length === 0) return base;
  return base.map((e) => (edits[e.id] ? { ...e, ...edits[e.id] } : e));
}

/** The next `EMP-0xx` id after the highest already in use (seed or added). */
function nextEmployeeId(): string {
  let max = 0;
  for (const e of allEmployees()) {
    const n = Number.parseInt(e.id.replace(/\D/g, ""), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `EMP-${String(max + 1).padStart(3, "0")}`;
}

/**
 * Normalize raw form input into a clean record: trim the free-text fields, and
 * derive an email from the name when one wasn't given. The store owns this so
 * every caller — the Add form, the Edit form, a future API import — produces the
 * same well-formed record, rather than each re-implementing the fallback.
 */
function cleanInput(input: NewEmployeeInput): NewEmployeeInput {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email =
    input.email.trim() ||
    `${firstName.toLowerCase()}.${lastName
      .toLowerCase()
      .replace(/[^a-z]/g, "")}@company.com.ph`;
  return { ...input, firstName, lastName, position: input.position.trim(), email };
}

/** Create an employee from the form input, persist it, and return the record. */
export function addEmployee(raw: NewEmployeeInput): Employee {
  const input = cleanInput(raw);
  const fullName = `${input.firstName} ${input.lastName}`.trim();
  const seq = employees.length + added.length + 1;
  const employee: Employee = {
    id: nextEmployeeId(),
    firstName: input.firstName,
    lastName: input.lastName,
    fullName,
    initials: monogram(fullName) || fullName.slice(0, 2).toUpperCase(),
    position: input.position,
    department: input.department,
    status: input.status,
    dateHired: input.dateHired,
    email: input.email,
    phone: input.phone,
    basicSalary: input.basicSalary,
    allowance: input.allowance,
    schedule: input.schedule,
    projectId: input.projectId,
    sssNo: input.sssNo,
    philhealthNo: input.philhealthNo,
    pagibigNo: input.pagibigNo,
    tin: input.tin,
    bankAccount: input.bankAccount,
    hue: (seq * 47) % 360,
  };
  added = [...added, employee];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(added));
  } catch {
    /* ignore */
  }
  notify();
  return employee;
}

/**
 * Apply an admin's edits to an employee. Works for a seeded employee too — the
 * change is stored as a patch and applied on read, never by mutating the seed.
 * `id`, `hue`, `fullName`, and `initials` are not editable directly: the display
 * name and monogram are re-derived from the edited first/last name.
 */
export function updateEmployee(id: string, raw: EmployeeEditInput): Employee {
  const input = cleanInput(raw);
  const fullName = `${input.firstName} ${input.lastName}`.trim();
  const patch: Partial<Employee> = {
    ...input,
    fullName,
    initials: monogram(fullName) || fullName.slice(0, 2).toUpperCase(),
  };
  edits = { ...edits, [id]: { ...edits[id], ...patch } };
  try {
    localStorage.setItem(EDITS_KEY, JSON.stringify(edits));
  } catch {
    /* ignore */
  }
  notify();
  return allEmployees().find((e) => e.id === id) ?? { ...patch, id } as Employee;
}

/** Subscribe a component to the directory. Re-renders when someone is added. */
export function useEmployeeDirectory(): Employee[] {
  const [list, setList] = useState(allEmployees);
  useEffect(() => {
    const update = () => setList(allEmployees());
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return list;
}
