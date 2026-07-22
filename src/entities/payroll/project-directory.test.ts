import { describe, it, expect, beforeEach, vi } from "vitest";
import type { NewProjectInput } from "./project-directory";

const STORAGE_KEY = "app_added_projects";

const INPUT: NewProjectInput = {
  code: "mob",
  name: "Mobile App Revamp",
  client: "BrightMart",
  status: "Active",
  startDate: "2026-08-01",
  endDate: "2026-12-31",
  managerId: "",
};

describe("project directory store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("starts as exactly the seed", async () => {
    const { allProjects, projects } = await import("./index");
    expect(allProjects()).toHaveLength(projects.length);
  });

  it("creates a project with the next PRJ id, upper-cased code, and a client default", async () => {
    const { addProject, allProjects, projects } = await import("./index");
    const created = addProject({ ...INPUT, client: "" });

    expect(created.id).toBe(`PRJ-${String(projects.length + 1).padStart(2, "0")}`);
    expect(created.code).toBe("MOB");
    expect(created.client).toBe("Internal");
    expect(allProjects()).toHaveLength(projects.length + 1);
  });

  it("finds a newly created project through the live lookup", async () => {
    const { addProject, findProjectById } = await import("./index");
    const created = addProject(INPUT);
    expect(findProjectById(created.id)?.name).toBe("Mobile App Revamp");
  });

  // The reason assignment uses the live lookup: a person charged to a brand-new
  // project must stick, not be treated as pointing at a stale (deleted) id.
  it("lets an employee be assigned to a newly created project", async () => {
    const { addProject, assignEmployeeToProject, projectIdOf, employees } =
      await import("./index");
    const created = addProject(INPUT);
    const emp = employees[0];

    assignEmployeeToProject(emp.id, created.id);

    expect(projectIdOf(emp)).toBe(created.id);
  });

  it("persists a created project across a reload", async () => {
    const first = await import("./index");
    first.addProject(INPUT);

    vi.resetModules();
    const reloaded = await import("./index");
    expect(
      reloaded.allProjects().some((p) => p.name === "Mobile App Revamp"),
    ).toBe(true);
  });

  it("falls back to the seed when storage holds malformed JSON", async () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const { allProjects, projects } = await import("./index");
    expect(allProjects()).toHaveLength(projects.length);
  });
});
