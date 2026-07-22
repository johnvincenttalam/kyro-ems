import { describe, it, expect } from "vitest";
import { employees } from "@/entities/payroll";
import {
  fleetStatusCounts,
  fuelLogs,
  trips,
  vehicles,
  workOrders,
} from "@/entities/fleet";

const workforce = new Set(employees.map((e) => e.fullName));

describe("fleet seed data", () => {
  it("covers all three vehicle statuses", () => {
    const counts = fleetStatusCounts();
    expect(counts.active).toBeGreaterThan(0);
    expect(counts.maintenance).toBeGreaterThan(0);
    expect(counts.retired).toBeGreaterThan(0);
  });

  it("covers all three work-order statuses", () => {
    expect(new Set(workOrders.map((w) => w.status))).toEqual(
      new Set(["pending", "ongoing", "completed"]),
    );
  });

  it("assigns drivers from the payroll workforce", () => {
    for (const v of vehicles) {
      if (v.status === "retired") continue;
      expect(workforce.has(v.assignedDriver)).toBe(true);
    }
    for (const t of trips) {
      expect(workforce.has(t.driver)).toBe(true);
    }
  });

  it("points every work order, fuel log, and trip at a real vehicle", () => {
    const ids = new Set(vehicles.map((v) => v.id));
    for (const w of workOrders) expect(ids.has(w.vehicleId)).toBe(true);
    for (const f of fuelLogs) expect(ids.has(f.vehicleId)).toBe(true);
    for (const t of trips) expect(ids.has(t.vehicleId)).toBe(true);
  });

  it("completes exactly the work orders that carry a completion date", () => {
    for (const w of workOrders) {
      expect(w.completedDate !== null).toBe(w.status === "completed");
    }
  });
});
