import { describe, it, expect } from "vitest";
import {
  accounts,
  invoices,
  journalEntries,
  journalTotals,
  outstandingInvoices,
  totalReceivable,
  trialBalanceTotals,
} from "@/entities/accounting";

describe("accounting seed data", () => {
  it("balances every journal entry (debits === credits)", () => {
    for (const entry of journalEntries) {
      const { debit, credit } = journalTotals(entry);
      expect(debit).toBeCloseTo(credit, 2);
    }
  });

  it("gives every journal entry at least two lines", () => {
    for (const entry of journalEntries) {
      expect(entry.lines.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("posts every journal line against a real account", () => {
    const ids = new Set(accounts.map((a) => a.id));
    for (const entry of journalEntries) {
      for (const line of entry.lines) {
        expect(ids.has(line.accountId)).toBe(true);
      }
    }
  });

  it("foots the trial balance", () => {
    const { debit, credit } = trialBalanceTotals();
    expect(debit).toBeCloseTo(credit, 2);
  });

  it("ties the AR control account to the outstanding invoices", () => {
    const ar = accounts.find((a) => a.code === "1100");
    expect(ar?.balance).toBeCloseTo(totalReceivable, 2);
    expect(outstandingInvoices.length).toBeGreaterThan(0);
  });

  it("covers all four invoice statuses", () => {
    expect(new Set(invoices.map((i) => i.status))).toEqual(
      new Set(["draft", "sent", "paid", "overdue"]),
    );
  });
});
