import { describe, it, expect } from "vitest";
import { employees } from "@/entities/payroll";
import {
  items,
  lowStockItems,
  movements,
  movementTypeCounts,
  pendingRequests,
  purchaseRequests,
  stockValue,
} from "@/entities/inventory";

const workforce = new Set(employees.map((e) => e.fullName));

describe("inventory seed data", () => {
  it("has a low-stock story to tell", () => {
    const low = lowStockItems();
    expect(low.length).toBeGreaterThanOrEqual(3);
    for (const item of low) expect(item.quantity).toBeLessThanOrEqual(item.reorderLevel);
  });

  it("values the stock on hand", () => {
    expect(stockValue()).toBeGreaterThan(0);
  });

  it("covers all four movement types", () => {
    const counts = movementTypeCounts();
    expect(counts.in).toBeGreaterThan(0);
    expect(counts.out).toBeGreaterThan(0);
    expect(counts.transfer).toBeGreaterThan(0);
    expect(counts.adjustment).toBeGreaterThan(0);
  });

  it("covers all three purchase-request statuses", () => {
    expect(new Set(purchaseRequests.map((r) => r.status))).toEqual(
      new Set(["pending", "approved", "rejected"]),
    );
    expect(pendingRequests.length).toBeGreaterThan(0);
  });

  it("names requesters from the payroll workforce", () => {
    for (const r of purchaseRequests) {
      expect(workforce.has(r.requester)).toBe(true);
    }
  });

  it("points every movement and request line at a real item", () => {
    const ids = new Set(items.map((i) => i.id));
    for (const m of movements) expect(ids.has(m.itemId)).toBe(true);
    for (const r of purchaseRequests) {
      expect(r.lines.length).toBeGreaterThan(0);
      for (const line of r.lines) expect(ids.has(line.itemId)).toBe(true);
    }
  });
});
