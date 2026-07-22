/**
 * Projects, as an admin has created them.
 *
 * The seed (`projects` in `data.ts`) is the starting cost-center list. This
 * store holds the projects created through "New Project" on the Projects page
 * and appends them to that seed. Same reason the other stores exist: a form that
 * only pushed onto React state would be a mock-up of opening a project, not the
 * act of it — reload and the new project would be gone, and no one could be
 * assigned to it.
 *
 * `findProjectById` here is the *live* lookup (seed + added) — assignment uses
 * it so a person charged to a brand-new project isn't treated as pointing at a
 * stale id. The seed-only `projectById` in `data.ts` stays for code that only
 * ever means the original list.
 *
 * Same singleton pub-sub shape as the other stores, persisted to localStorage.
 * A real backend deletes this file and POSTs the project to the API.
 */
import { useEffect, useState } from "react";
import { projects } from "./data";
import type { Project, ProjectStatus } from "./model";

const STORAGE_KEY = "app_added_projects";

/** The fields the New Project form collects; id and hue are derived. */
export interface NewProjectInput {
  code: string;
  name: string;
  client: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  /** Employee id of the project lead. May be "" — a new project can start empty. */
  managerId: string;
}

function isProjectArray(value: unknown): value is Project[] {
  return (
    Array.isArray(value) &&
    value.every((p) => {
      if (typeof p !== "object" || p === null) return false;
      const c = p as Partial<Project>;
      return (
        typeof c.id === "string" &&
        typeof c.name === "string" &&
        typeof c.status === "string"
      );
    })
  );
}

function read(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      // A half-valid list is the same ambiguity as none: show only the seed
      // rather than render a card missing the fields it reads.
      if (isProjectArray(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return [];
}

let added: Project[] = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

/** The full project list: the seed plus everyone created since. */
export function allProjects(): Project[] {
  return added.length ? [...projects, ...added] : projects;
}

/** Live lookup across seed and added — use this over the seed-only `projectById`. */
export function findProjectById(id: string): Project | undefined {
  return allProjects().find((p) => p.id === id);
}

/** The next `PRJ-NN` id after the highest already in use (seed or added). */
function nextProjectId(): string {
  let max = 0;
  for (const p of allProjects()) {
    const n = Number.parseInt(p.id.replace(/\D/g, ""), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `PRJ-${String(max + 1).padStart(2, "0")}`;
}

/** Create a project from the form input, persist it, and return the record. */
export function addProject(input: NewProjectInput): Project {
  const seq = projects.length + added.length + 1;
  const project: Project = {
    id: nextProjectId(),
    code: input.code.trim().toUpperCase() || `P${seq}`,
    name: input.name.trim(),
    client: input.client.trim() || "Internal",
    status: input.status,
    startDate: input.startDate,
    endDate: input.endDate,
    managerId: input.managerId,
    // Spread the seed hues so a new project reads distinct from its neighbours.
    hue: (seq * 53 + 90) % 360,
  };
  added = [...added, project];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(added));
  } catch {
    /* ignore */
  }
  notify();
  return project;
}

/** Subscribe a component to the project list. Re-renders when one is created. */
export function useProjects(): Project[] {
  const [list, setList] = useState(allProjects);
  useEffect(() => {
    const update = () => setList(allProjects());
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return list;
}
