import { describe, it, expect, beforeEach, vi } from "vitest";

const STORAGE_KEY = "app_project_assignments";

describe("project assignment store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("resolves the seeded project before any reassignment", async () => {
    const { employees, projectIdOf } = await import("./index");
    const first = employees[0];
    expect(projectIdOf(first)).toBe(first.projectId);
  });

  // The point of the store: reassigning is real, not page-local. Before it
  // existed the dropdown would have moved a value in React state and the seed
  // would be back on reload.
  it("moves an employee to another project", async () => {
    const { employees, projects, assignEmployeeToProject, projectIdOf } =
      await import("./index");
    const emp = employees[0];
    const other = projects.find((p) => p.id !== emp.projectId)!;

    assignEmployeeToProject(emp.id, other.id);

    expect(projectIdOf(emp)).toBe(other.id);
  });

  it("recomputes membership after a reassignment", async () => {
    const { employees, membersOfProject, assignEmployeeToProject } =
      await import("./index");
    const emp = employees[0];
    const from = emp.projectId;
    const to = employees.find((e) => e.projectId !== from)!.projectId;

    const beforeTo = membersOfProject(to).length;
    assignEmployeeToProject(emp.id, to);

    expect(membersOfProject(to).map((e) => e.id)).toContain(emp.id);
    expect(membersOfProject(to).length).toBe(beforeTo + 1);
    expect(membersOfProject(from).map((e) => e.id)).not.toContain(emp.id);
  });

  it("survives a reload — the assignment is persisted, not in memory", async () => {
    const first = await import("./index");
    const emp = first.employees[0];
    const other = first.projects.find((p) => p.id !== emp.projectId)!;
    first.assignEmployeeToProject(emp.id, other.id);

    vi.resetModules();
    const reloaded = await import("./index");

    expect(reloaded.projectIdOf(reloaded.employees[0])).toBe(other.id);
  });

  it("falls back to the seed when the stored project id no longer exists", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ "EMP-001": "PRJ-99" }));
    const { employeeById, projectIdOf } = await import("./index");
    const emp = employeeById("EMP-001")!;
    // A dangling id must not orphan the employee — resolve to their seed.
    expect(projectIdOf(emp)).toBe(emp.projectId);
  });

  it("falls back to the seed when storage holds malformed JSON", async () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const { employees, projectIdOf } = await import("./index");
    expect(projectIdOf(employees[0])).toBe(employees[0].projectId);
  });

  it("ignores a wrong-shape map rather than trusting it", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ "EMP-001": 5 }));
    const { employeeById, projectIdOf } = await import("./index");
    const emp = employeeById("EMP-001")!;
    expect(projectIdOf(emp)).toBe(emp.projectId);
  });
});
