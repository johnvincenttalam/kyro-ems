/**
 * Project assignments — which project each employee is charged to.
 *
 * The seed (`employees[i].projectId` in `data.ts`) gives everyone a starting
 * project. This store holds the reassignments an admin makes on the Projects
 * page, keyed by employee id, and layers them over that seed. It exists for the
 * same reason `entities/platform/roster.ts` does: a control that only moved a
 * value in React state would be a demo of assigning people, not the act of it —
 * reload the page and the seed would be back.
 *
 * Same singleton pub-sub shape as the other stores, persisted to localStorage.
 * A real backend deletes this file and stores `projectId` on the employee row.
 */
import { useEffect, useState } from "react";
import { employees } from "./data";
import { findProjectById } from "./project-directory";
import type { Employee } from "./model";

const STORAGE_KEY = "app_project_assignments";

/** employee id → the project they've been reassigned to. */
type Assignments = Record<string, string>;

function isAssignments(value: unknown): value is Assignments {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((v) => typeof v === "string");
}

function read(): Assignments {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      // A half-valid map is the same ambiguity as none: fall back to the seed
      // rather than reassign someone to a project id that isn't a string.
      if (isAssignments(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return {};
}

let current: Assignments = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

/** The project an employee is currently charged to — the reassignment, else the seed. */
export function projectIdOf(employee: Employee, overrides: Assignments = current): string {
  const assigned = overrides[employee.id];
  // A stale id (project deleted) falls back to the seed rather than orphaning
  // them — but a newly created project is valid, so check the live list.
  if (assigned && findProjectById(assigned)) return assigned;
  return employee.projectId;
}

/** Reassign an employee to a project. Persisted; takes effect everywhere live. */
export function assignEmployeeToProject(employeeId: string, projectId: string): void {
  current = { ...current, [employeeId]: projectId };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* ignore */
  }
  notify();
}

/** The full roster with each person's live project id resolved. */
export function assignedRoster(overrides: Assignments = current): {
  employee: Employee;
  projectId: string;
}[] {
  return employees.map((employee) => ({
    employee,
    projectId: projectIdOf(employee, overrides),
  }));
}

/** Employees currently charged to a project, seed and reassignments together. */
export function membersOfProject(projectId: string, overrides: Assignments = current): Employee[] {
  return employees.filter((e) => projectIdOf(e, overrides) === projectId);
}

/** Subscribe a component to assignment changes. */
export function useAssignments(): Assignments {
  const [assignments, setAssignments] = useState(current);
  useEffect(() => {
    const update = () => setAssignments(current);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return assignments;
}
