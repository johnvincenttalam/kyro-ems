import { describe, it, expect, beforeEach, vi } from "vitest";
import type { NewEmployeeInput } from "./directory";

const ADDED_KEY = "app_added_employees";
const EDITS_KEY = "app_employee_edits";

const INPUT: NewEmployeeInput = {
  firstName: "Rio",
  lastName: "Salazar",
  position: "Analyst",
  department: "Finance",
  status: "Probationary",
  schedule: "Monthly",
  dateHired: "2026-07-01",
  email: "",
  phone: "0917-000-0000",
  basicSalary: 40000,
  allowance: 2000,
  projectId: "PRJ-01",
  sssNo: "",
  philhealthNo: "",
  pagibigNo: "",
  tin: "",
  bankAccount: "",
};

describe("employee directory store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("starts as exactly the seed", async () => {
    const { allEmployees, employees } = await import("./index");
    expect(allEmployees()).toHaveLength(employees.length);
  });

  it("appends an added employee with the next EMP id and derived fields", async () => {
    const { addEmployee, allEmployees, employees } = await import("./index");
    const created = addEmployee(INPUT);

    expect(created.id).toBe(`EMP-${String(employees.length + 1).padStart(3, "0")}`);
    expect(created.fullName).toBe("Rio Salazar");
    expect(created.initials).toBe("RS");
    // Blank email is derived from the name.
    expect(created.email).toBe("rio.salazar@company.com.ph");
    expect(allEmployees()).toHaveLength(employees.length + 1);
  });

  it("persists an added employee across a reload", async () => {
    const first = await import("./index");
    first.addEmployee(INPUT);

    vi.resetModules();
    const reloaded = await import("./index");
    expect(reloaded.allEmployees().some((e) => e.fullName === "Rio Salazar")).toBe(true);
  });

  // Editing a SEEDED employee is the interesting case: the base record is a
  // const, so the change has to live as a patch applied on read.
  it("edits a seeded employee without mutating the seed", async () => {
    const { updateEmployee, allEmployees, employees } = await import("./index");
    const target = employees[0];

    updateEmployee(target.id, {
      firstName: target.firstName,
      lastName: target.lastName,
      position: "Chief of Staff",
      department: target.department,
      status: target.status,
      schedule: target.schedule,
      dateHired: target.dateHired,
      email: target.email,
      phone: target.phone,
      basicSalary: 999999,
      allowance: target.allowance,
      projectId: target.projectId,
      sssNo: target.sssNo,
      philhealthNo: target.philhealthNo,
      pagibigNo: target.pagibigNo,
      tin: target.tin,
      bankAccount: target.bankAccount,
    });

    const edited = allEmployees().find((e) => e.id === target.id)!;
    expect(edited.position).toBe("Chief of Staff");
    expect(edited.basicSalary).toBe(999999);
    // The seed itself is untouched.
    expect(employees[0].basicSalary).not.toBe(999999);
  });

  it("re-derives fullName and initials when the name is edited", async () => {
    const { updateEmployee, allEmployees, employees } = await import("./index");
    const t = employees[0];
    updateEmployee(t.id, { ...toInput(t), firstName: "Maria", lastName: "Ibarra" });
    const edited = allEmployees().find((e) => e.id === t.id)!;
    expect(edited.fullName).toBe("Maria Ibarra");
    expect(edited.initials).toBe("MI");
  });

  it("persists an edit across a reload", async () => {
    const first = await import("./index");
    const t = first.employees[0];
    first.updateEmployee(t.id, { ...toInput(t), position: "Regional Head" });

    vi.resetModules();
    const reloaded = await import("./index");
    expect(reloaded.allEmployees().find((e) => e.id === t.id)!.position).toBe(
      "Regional Head",
    );
  });

  it("ignores a wrong-shape edits map rather than trusting it", async () => {
    localStorage.setItem(EDITS_KEY, JSON.stringify({ "EMP-001": "not an object" }));
    const { allEmployees, employees } = await import("./index");
    // Falls back to the seed record, unpatched.
    expect(allEmployees().find((e) => e.id === "EMP-001")!.position).toBe(
      employees[0].position,
    );
  });

  it("falls back to the seed when the added list is malformed JSON", async () => {
    localStorage.setItem(ADDED_KEY, "{not json");
    const { allEmployees, employees } = await import("./index");
    expect(allEmployees()).toHaveLength(employees.length);
  });
});

/** Local mirror of the page's toInput — keeps the test independent of the UI. */
function toInput(e: {
  firstName: string;
  lastName: string;
  position: string;
  department: NewEmployeeInput["department"];
  status: NewEmployeeInput["status"];
  schedule: NewEmployeeInput["schedule"];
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
}): NewEmployeeInput {
  return {
    firstName: e.firstName,
    lastName: e.lastName,
    position: e.position,
    department: e.department,
    status: e.status,
    schedule: e.schedule,
    dateHired: e.dateHired,
    email: e.email,
    phone: e.phone,
    basicSalary: e.basicSalary,
    allowance: e.allowance,
    projectId: e.projectId,
    sssNo: e.sssNo,
    philhealthNo: e.philhealthNo,
    pagibigNo: e.pagibigNo,
    tin: e.tin,
    bankAccount: e.bankAccount,
  };
}
