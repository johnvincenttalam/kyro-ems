/**
 * Deterministic mock dataset for the Accounting demo — a chart of accounts, a
 * balanced journal, and an AR ledger. The books are hand-seeded so the trial
 * balance foots and every journal entry balances.
 */
import {
  billOutstanding,
  isDebitNormal,
  type Account,
  type BalanceSheet,
  type BankReconciliation,
  type BirFiling,
  type BookOfAccounts,
  type BudgetLine,
  type CashFlowStatement,
  type ExpenseVoucher,
  type Form2307,
  type IncomeStatement,
  type Invoice,
  type JournalEntry,
  type ReconciliationItem,
  type ReconciliationSummary,
  type StatementLine,
  type SupplierBill,
  type VatSummary,
  type WithholdingSummary,
} from "./model";

/**
 * The books are dated, not live. Aging and period aggregates are measured
 * against this cutoff so the demo tells the same story on every reload.
 */
export const booksAsOf = "2026-07-13";

// ---------------------------------------------------------------------------
// Chart of accounts — `balance` is the account's natural (positive) balance
// ---------------------------------------------------------------------------

export const accounts: Account[] = [
  { id: "ACC-1000", code: "1000", name: "Cash on Hand", type: "asset", balance: 154500 },
  { id: "ACC-1010", code: "1010", name: "Cash in Bank — BPI Current", type: "asset", balance: 1850000 },
  { id: "ACC-1020", code: "1020", name: "Cash in Bank — BDO Payroll", type: "asset", balance: 600000 },
  { id: "ACC-1100", code: "1100", name: "Accounts Receivable", type: "asset", balance: 1204750 },
  { id: "ACC-1200", code: "1200", name: "Merchandise Inventory", type: "asset", balance: 1860000 },
  { id: "ACC-1500", code: "1500", name: "Office Equipment", type: "asset", balance: 980000 },
  { id: "ACC-1510", code: "1510", name: "Service Vehicles", type: "asset", balance: 2150000 },
  { id: "ACC-2000", code: "2000", name: "Accounts Payable", type: "liability", balance: 865000 },
  { id: "ACC-2100", code: "2100", name: "Statutory Contributions Payable", type: "liability", balance: 312400 },
  { id: "ACC-2200", code: "2200", name: "Withholding Tax Payable", type: "liability", balance: 178600 },
  { id: "ACC-2300", code: "2300", name: "Salaries Payable", type: "liability", balance: 425000 },
  { id: "ACC-3000", code: "3000", name: "Owner's Capital", type: "equity", balance: 5000000 },
  { id: "ACC-3100", code: "3100", name: "Retained Earnings", type: "equity", balance: 1419000 },
  { id: "ACC-4000", code: "4000", name: "Service Revenue", type: "income", balance: 3150000 },
  { id: "ACC-4100", code: "4100", name: "Product Sales", type: "income", balance: 2847250 },
  { id: "ACC-5000", code: "5000", name: "Salaries & Wages", type: "expense", balance: 3900000 },
  { id: "ACC-5100", code: "5100", name: "Rent Expense", type: "expense", balance: 720000 },
  { id: "ACC-5200", code: "5200", name: "Utilities Expense", type: "expense", balance: 264000 },
  { id: "ACC-5300", code: "5300", name: "Fuel & Transportation", type: "expense", balance: 318000 },
  { id: "ACC-5400", code: "5400", name: "Repairs & Maintenance", type: "expense", balance: 196000 },
];

export function accountById(id: string): Account | undefined {
  return accounts.find((a) => a.id === id);
}

export function accountsByType(type: Account["type"]): Account[] {
  return accounts.filter((a) => a.type === type);
}

// ---------------------------------------------------------------------------
// Journal — every entry balances; debits equal credits
// ---------------------------------------------------------------------------

export const journalEntries: JournalEntry[] = [
  {
    id: "JE-2026-0101",
    date: "2026-07-01",
    reference: "PR-2026-06B",
    memo: "Payroll accrual — June 16–30 cutoff",
    status: "posted",
    lines: [
      { accountId: "ACC-5000", debit: 720000, credit: 0 },
      { accountId: "ACC-2100", debit: 0, credit: 52400 },
      { accountId: "ACC-2200", debit: 0, credit: 38600 },
      { accountId: "ACC-2300", debit: 0, credit: 629000 },
    ],
  },
  {
    id: "JE-2026-0102",
    date: "2026-07-02",
    reference: "CV-1188",
    memo: "Payment of June 16–30 net salaries",
    status: "posted",
    lines: [
      { accountId: "ACC-2300", debit: 629000, credit: 0 },
      { accountId: "ACC-1010", debit: 0, credit: 629000 },
    ],
  },
  {
    id: "JE-2026-0103",
    date: "2026-07-03",
    reference: "OR-4471",
    memo: "Collection of INV-2026-001 — Metro Retail Group",
    status: "posted",
    lines: [
      { accountId: "ACC-1010", debit: 185000, credit: 0 },
      { accountId: "ACC-1100", debit: 0, credit: 185000 },
    ],
  },
  {
    id: "JE-2026-0104",
    date: "2026-07-05",
    reference: "INV-2026-005",
    memo: "Billing — Metro Retail Group, July services",
    status: "posted",
    lines: [
      { accountId: "ACC-1100", debit: 310000, credit: 0 },
      { accountId: "ACC-4000", debit: 0, credit: 310000 },
    ],
  },
  {
    id: "JE-2026-0105",
    date: "2026-07-06",
    reference: "CV-1192",
    memo: "Office rent — July 2026",
    status: "posted",
    lines: [
      { accountId: "ACC-5100", debit: 60000, credit: 0 },
      { accountId: "ACC-1010", debit: 0, credit: 60000 },
    ],
  },
  {
    id: "JE-2026-0106",
    date: "2026-07-08",
    reference: "BILL-3311",
    memo: "Fuel and vehicle repairs billed by Shell Fleet",
    status: "posted",
    lines: [
      { accountId: "ACC-5300", debit: 42500, credit: 0 },
      { accountId: "ACC-5400", debit: 18750, credit: 0 },
      { accountId: "ACC-2000", debit: 0, credit: 61250 },
    ],
  },
  {
    id: "JE-2026-0107",
    date: "2026-07-10",
    reference: "BILL-3320",
    memo: "Utilities — Meralco and Maynilad, June billing",
    status: "posted",
    lines: [
      { accountId: "ACC-5200", debit: 22000, credit: 0 },
      { accountId: "ACC-2000", debit: 0, credit: 22000 },
    ],
  },
  {
    id: "JE-2026-0108",
    date: "2026-07-12",
    reference: "JV-0088",
    memo: "Product sales delivered to BrightMart (pending review)",
    status: "draft",
    lines: [
      { accountId: "ACC-1100", debit: 187500, credit: 0 },
      { accountId: "ACC-4100", debit: 0, credit: 187500 },
    ],
  },
];

export function journalTotals(entry: JournalEntry): { debit: number; credit: number } {
  return entry.lines.reduce(
    (acc, line) => ({
      debit: acc.debit + line.debit,
      credit: acc.credit + line.credit,
    }),
    { debit: 0, credit: 0 },
  );
}

export const postedEntries: JournalEntry[] = journalEntries.filter(
  (e) => e.status === "posted",
);

// ---------------------------------------------------------------------------
// Invoices / accounts receivable
// ---------------------------------------------------------------------------

export const invoices: Invoice[] = [
  { id: "AR-001", number: "INV-2026-001", customer: "Metro Retail Group", issueDate: "2026-05-02", dueDate: "2026-06-01", amount: 185000, status: "paid" },
  { id: "AR-002", number: "INV-2026-002", customer: "SwiftLogistics Inc.", issueDate: "2026-05-14", dueDate: "2026-06-13", amount: 92500, status: "paid" },
  { id: "AR-003", number: "INV-2026-003", customer: "Acme Manufacturing", issueDate: "2026-05-28", dueDate: "2026-06-27", amount: 240000, status: "overdue" },
  { id: "AR-004", number: "INV-2026-004", customer: "BrightMart", issueDate: "2026-06-03", dueDate: "2026-07-03", amount: 128750, status: "overdue" },
  { id: "AR-005", number: "INV-2026-005", customer: "Metro Retail Group", issueDate: "2026-06-15", dueDate: "2026-07-15", amount: 310000, status: "sent" },
  { id: "AR-006", number: "INV-2026-006", customer: "Northwind Traders", issueDate: "2026-06-22", dueDate: "2026-07-22", amount: 76500, status: "sent" },
  { id: "AR-007", number: "INV-2026-007", customer: "Acme Manufacturing", issueDate: "2026-06-30", dueDate: "2026-07-30", amount: 154000, status: "sent" },
  { id: "AR-008", number: "INV-2026-008", customer: "SwiftLogistics Inc.", issueDate: "2026-07-02", dueDate: "2026-08-01", amount: 98250, status: "sent" },
  { id: "AR-009", number: "INV-2026-009", customer: "BrightMart", issueDate: "2026-07-08", dueDate: "2026-08-07", amount: 187500, status: "draft" },
  { id: "AR-010", number: "INV-2026-010", customer: "Northwind Traders", issueDate: "2026-07-10", dueDate: "2026-08-09", amount: 64000, status: "draft" },
  // Carried-forward balances — these are what fill the deep aging buckets.
  { id: "AR-011", number: "INV-2026-011", customer: "BrightMart", issueDate: "2026-03-05", dueDate: "2026-04-04", amount: 58500, status: "overdue" },
  { id: "AR-012", number: "INV-2026-012", customer: "Acme Manufacturing", issueDate: "2026-04-01", dueDate: "2026-05-01", amount: 92000, status: "overdue" },
  { id: "AR-013", number: "INV-2026-013", customer: "SwiftLogistics Inc.", issueDate: "2026-05-02", dueDate: "2026-06-01", amount: 46750, status: "overdue" },
];

/** Billed but not yet collected — draft invoices aren't receivables. */
export const outstandingInvoices: Invoice[] = invoices.filter(
  (i) => i.status === "sent" || i.status === "overdue",
);

export const overdueInvoices: Invoice[] = invoices.filter((i) => i.status === "overdue");

export const totalReceivable: number = outstandingInvoices.reduce(
  (sum, i) => sum + i.amount,
  0,
);

export const totalOverdue: number = overdueInvoices.reduce((sum, i) => sum + i.amount, 0);

export interface AgingBucket {
  label: string;
  amount: number;
  count: number;
}

/** Days past the due date as of `booksAsOf`. Negative means not yet due. */
export function daysPastDue(dueDate: string): number {
  const due = new Date(`${dueDate}T00:00:00`).getTime();
  const asOf = new Date(`${booksAsOf}T00:00:00`).getTime();
  return Math.round((asOf - due) / 864e5);
}

/** The bucket an invoice falls into — the same ladder `arAging()` foots to. */
export function agingBucketLabel(dueDate: string): string {
  const days = daysPastDue(dueDate);
  if (days <= 0) return "Current";
  if (days <= 30) return "1–30 days";
  if (days <= 60) return "31–60 days";
  if (days <= 90) return "61–90 days";
  return "90+ days";
}

export function arAging(): AgingBucket[] {
  const buckets: AgingBucket[] = [
    { label: "Current", amount: 0, count: 0 },
    { label: "1–30 days", amount: 0, count: 0 },
    { label: "31–60 days", amount: 0, count: 0 },
    { label: "61–90 days", amount: 0, count: 0 },
    { label: "90+ days", amount: 0, count: 0 },
  ];
  for (const inv of outstandingInvoices) {
    const bucket = buckets.find((b) => b.label === agingBucketLabel(inv.dueDate));
    if (!bucket) continue;
    bucket.amount += inv.amount;
    bucket.count += 1;
  }
  return buckets;
}

export interface CustomerReceivable {
  customer: string;
  invoices: Invoice[];
  outstanding: number;
  overdue: number;
  /** Days outstanding on the oldest unpaid invoice — 0 when nothing is due. */
  oldestDays: number;
}

/** The AR ledger, one row per customer, worst-aged first. */
export function receivablesByCustomer(): CustomerReceivable[] {
  const byCustomer = new Map<string, Invoice[]>();
  for (const inv of outstandingInvoices) {
    const list = byCustomer.get(inv.customer) ?? [];
    list.push(inv);
    byCustomer.set(inv.customer, list);
  }
  return [...byCustomer.entries()]
    .map(([customer, list]) => ({
      customer,
      invoices: [...list].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      outstanding: list.reduce((sum, i) => sum + i.amount, 0),
      overdue: list
        .filter((i) => i.status === "overdue")
        .reduce((sum, i) => sum + i.amount, 0),
      oldestDays: Math.max(0, ...list.map((i) => daysPastDue(i.dueDate))),
    }))
    .sort((a, b) => b.outstanding - a.outstanding);
}

// ---------------------------------------------------------------------------
// Derived aggregates for the dashboard & reports
// ---------------------------------------------------------------------------

export interface TrialBalanceRow {
  account: Account;
  debit: number;
  credit: number;
}

export function trialBalance(): TrialBalanceRow[] {
  return accounts.map((account) => ({
    account,
    debit: isDebitNormal(account.type) ? account.balance : 0,
    credit: isDebitNormal(account.type) ? 0 : account.balance,
  }));
}

export function trialBalanceTotals(): { debit: number; credit: number } {
  return trialBalance().reduce(
    (acc, row) => ({ debit: acc.debit + row.debit, credit: acc.credit + row.credit }),
    { debit: 0, credit: 0 },
  );
}

function sumOfType(type: Account["type"]): number {
  return accountsByType(type).reduce((sum, a) => sum + a.balance, 0);
}

export const totalIncome: number = sumOfType("income");
export const totalExpense: number = sumOfType("expense");
export const netIncome: number = totalIncome - totalExpense;
export const totalAssets: number = sumOfType("asset");
export const totalLiabilities: number = sumOfType("liability");
export const totalEquity: number = sumOfType("equity");

/** Cash on hand plus both bank accounts — the dashboard's liquidity tile. */
export const cashBalance: number = ["ACC-1000", "ACC-1010", "ACC-1020"].reduce(
  (sum, id) => sum + (accountById(id)?.balance ?? 0),
  0,
);

export function accountTypeBreakdown(): { type: Account["type"]; total: number }[] {
  const types: Account["type"][] = ["asset", "liability", "equity", "income", "expense"];
  return types.map((type) => ({ type, total: sumOfType(type) }));
}

// ---------------------------------------------------------------------------
// Payables — supplier bills. Outstanding across unpaid/partial bills foots to
// the Accounts Payable control account (ACC-2000).
// ---------------------------------------------------------------------------

export const supplierBills: SupplierBill[] = [
  { id: "AP-001", number: "BILL-2026-030", supplier: "Vista Office Realty", poReference: null, billDate: "2026-05-30", dueDate: "2026-06-29", amount: 132500, paidAmount: 0, status: "unpaid", source: "manual", sourceRef: null },
  { id: "AP-002", number: "BILL-2026-035", supplier: "Global Freight Lines", poReference: "PO-2026-098", billDate: "2026-06-05", dueDate: "2026-07-05", amount: 88000, paidAmount: 88000, status: "paid", source: "inventory", sourceRef: "GRN-2026-0320" },
  { id: "AP-003", number: "BILL-2026-036", supplier: "Northstar Supplies", poReference: "PO-2026-101", billDate: "2026-06-12", dueDate: "2026-07-12", amount: 248000, paidAmount: 100000, status: "partial", source: "inventory", sourceRef: "GRN-2026-0331" },
  { id: "AP-004", number: "BILL-2026-038", supplier: "PrimeParts Trading", poReference: "PO-2026-109", billDate: "2026-06-20", dueDate: "2026-07-20", amount: 316500, paidAmount: 0, status: "unpaid", source: "inventory", sourceRef: "GRN-2026-0344" },
  { id: "AP-005", number: "BILL-2026-039", supplier: "Cebu Packaging Corp.", poReference: "PO-2026-112", billDate: "2026-06-28", dueDate: "2026-07-28", amount: 184750, paidAmount: 0, status: "unpaid", source: "inventory", sourceRef: "GRN-2026-0351" },
  { id: "AP-006", number: "BILL-2026-041", supplier: "Shell Fleet Services", poReference: "PO-2026-118", billDate: "2026-07-08", dueDate: "2026-08-07", amount: 61250, paidAmount: 0, status: "unpaid", source: "manual", sourceRef: null },
  { id: "AP-007", number: "BILL-2026-042", supplier: "Meralco", poReference: null, billDate: "2026-07-10", dueDate: "2026-07-25", amount: 22000, paidAmount: 0, status: "unpaid", source: "manual", sourceRef: null },
  { id: "AP-008", number: "BILL-2026-043", supplier: "Sagan & Co. CPAs", poReference: null, billDate: "2026-07-11", dueDate: "2026-08-10", amount: 45000, paidAmount: 45000, status: "paid", source: "manual", sourceRef: null },
];

export const openBills: SupplierBill[] = supplierBills.filter((b) => b.status !== "paid");

export const overdueBills: SupplierBill[] = openBills.filter(
  (b) => daysPastDue(b.dueDate) > 0,
);

/** Foots to ACC-2000 — Accounts Payable. */
export const totalPayable: number = openBills.reduce(
  (sum, b) => sum + billOutstanding(b),
  0,
);

export const totalOverduePayable: number = overdueBills.reduce(
  (sum, b) => sum + billOutstanding(b),
  0,
);

export function apAging(): AgingBucket[] {
  const buckets: AgingBucket[] = [
    { label: "Current", amount: 0, count: 0 },
    { label: "1–30 days", amount: 0, count: 0 },
    { label: "31–60 days", amount: 0, count: 0 },
    { label: "61–90 days", amount: 0, count: 0 },
    { label: "90+ days", amount: 0, count: 0 },
  ];
  for (const bill of openBills) {
    const bucket = buckets.find((b) => b.label === agingBucketLabel(bill.dueDate));
    if (!bucket) continue;
    bucket.amount += billOutstanding(bill);
    bucket.count += 1;
  }
  return buckets;
}

// ---------------------------------------------------------------------------
// Expenses & disbursements — fuel/repair vouchers arrive from Fleet, the
// net-pay voucher from Payroll; the rest are keyed in by the bookkeeper.
// ---------------------------------------------------------------------------

export const expenseVouchers: ExpenseVoucher[] = [
  { id: "EV-001", number: "CV-2026-0188", payee: "BPI Payroll Disbursement", category: "Salaries & Wages", date: "2026-07-02", amount: 629000, vat: 0, withholdingTax: 0, netPaid: 629000, method: "bank", chequeNo: null, status: "released", source: "payroll", sourceRef: "PR-2026-06B" },
  { id: "EV-002", number: "CV-2026-0192", payee: "Vista Office Realty", category: "Rent", date: "2026-07-06", amount: 60000, vat: 7200, withholdingTax: 3000, netPaid: 64200, method: "cheque", chequeNo: "CHK-100482", status: "released", source: "manual", sourceRef: null },
  { id: "EV-003", number: "CV-2026-0195", payee: "Meralco", category: "Utilities", date: "2026-07-10", amount: 22000, vat: 2640, withholdingTax: 0, netPaid: 24640, method: "bank", chequeNo: null, status: "released", source: "manual", sourceRef: null },
  { id: "EV-004", number: "CV-2026-0197", payee: "Shell Fleet Services", category: "Fuel", date: "2026-07-08", amount: 42500, vat: 5100, withholdingTax: 425, netPaid: 47175, method: "cheque", chequeNo: "CHK-100486", status: "approved", source: "fleet", sourceRef: "FUEL-2026-0771" },
  { id: "EV-005", number: "CV-2026-0198", payee: "Kilat Auto Repair", category: "Repairs", date: "2026-07-09", amount: 18750, vat: 2250, withholdingTax: 375, netPaid: 20625, method: "cheque", chequeNo: "CHK-100487", status: "approved", source: "fleet", sourceRef: "WO-2026-0138" },
  { id: "EV-006", number: "CV-2026-0201", payee: "Northstar Supplies", category: "Supplies", date: "2026-07-11", amount: 34800, vat: 4176, withholdingTax: 348, netPaid: 38628, method: "bank", chequeNo: null, status: "approved", source: "manual", sourceRef: null },
  { id: "EV-007", number: "CV-2026-0203", payee: "Sagan & Co. CPAs", category: "Professional Fees", date: "2026-07-11", amount: 45000, vat: 5400, withholdingTax: 4500, netPaid: 45900, method: "cheque", chequeNo: "CHK-100489", status: "draft", source: "manual", sourceRef: null },
  { id: "EV-008", number: "CV-2026-0204", payee: "Maynilad Water", category: "Utilities", date: "2026-07-13", amount: 9400, vat: 1128, withholdingTax: 0, netPaid: 10528, method: "cash", chequeNo: null, status: "draft", source: "manual", sourceRef: null },
];

export const totalDisbursed: number = expenseVouchers
  .filter((v) => v.status === "released")
  .reduce((sum, v) => sum + v.netPaid, 0);

export const totalExpenseVat: number = expenseVouchers.reduce((sum, v) => sum + v.vat, 0);

export const totalExpenseWithholding: number = expenseVouchers.reduce(
  (sum, v) => sum + v.withholdingTax,
  0,
);

export const pendingVouchers: ExpenseVoucher[] = expenseVouchers.filter(
  (v) => v.status !== "released",
);

// ---------------------------------------------------------------------------
// Bank reconciliation — BPI reconciles to the peso; BDO is out of balance by
// an unrecorded item, which is the state the page has to be able to show.
// ---------------------------------------------------------------------------

export const bankReconciliations: BankReconciliation[] = [
  {
    id: "REC-BPI-202607",
    accountId: "ACC-1010",
    bankName: "BPI — Current Account",
    accountNumber: "•••• 4471",
    statementDate: "2026-07-13",
    bookBalance: 1850000,
    statementBalance: 1783500,
    items: [
      { id: "RI-101", date: "2026-07-11", description: "Collection deposited after cut-off — Metro Retail Group", reference: "OR-4482", kind: "deposit-in-transit", amount: 185000, matched: true },
      { id: "RI-102", date: "2026-07-13", description: "Collection deposited after cut-off — Northwind Traders", reference: "OR-4488", kind: "deposit-in-transit", amount: 64500, matched: false },
      { id: "RI-103", date: "2026-07-02", description: "Cheque to PrimeParts Trading — not yet presented", reference: "CHK-100471", kind: "outstanding-cheque", amount: 120000, matched: true },
      { id: "RI-104", date: "2026-07-06", description: "Cheque to Vista Office Realty — not yet presented", reference: "CHK-100482", kind: "outstanding-cheque", amount: 38750, matched: true },
      { id: "RI-105", date: "2026-07-10", description: "Cheque to Meralco — not yet presented", reference: "CHK-100485", kind: "outstanding-cheque", amount: 22000, matched: false },
      { id: "RI-106", date: "2026-07-12", description: "Monthly service charge", reference: "BC-0712", kind: "bank-charge", amount: 1750, matched: true },
      { id: "RI-107", date: "2026-07-12", description: "Interest credited on average balance", reference: "INT-0712", kind: "interest", amount: 4000, matched: true },
    ],
  },
  {
    id: "REC-BDO-202607",
    accountId: "ACC-1020",
    bankName: "BDO — Payroll Account",
    accountNumber: "•••• 8823",
    statementDate: "2026-07-13",
    bookBalance: 600000,
    statementBalance: 700000,
    items: [
      { id: "RI-201", date: "2026-07-02", description: "Payroll cheque to disbursement account — not yet presented", reference: "CHK-900142", kind: "outstanding-cheque", amount: 96000, matched: true },
      { id: "RI-202", date: "2026-07-09", description: "Cheque to Kilat Auto Repair — not yet presented", reference: "CHK-900147", kind: "outstanding-cheque", amount: 12400, matched: false },
      { id: "RI-203", date: "2026-07-12", description: "Payroll file transmission fee", reference: "BC-0713", kind: "bank-charge", amount: 850, matched: false },
    ],
  },
];

export function reconciliationSummary(rec: BankReconciliation): ReconciliationSummary {
  const sum = (kind: ReconciliationItem["kind"]): number =>
    rec.items.filter((i) => i.kind === kind).reduce((s, i) => s + i.amount, 0);

  const depositsInTransit = sum("deposit-in-transit");
  const outstandingCheques = sum("outstanding-cheque");
  const bankCharges = sum("bank-charge");
  const interestEarned = sum("interest");

  const adjustedBank = rec.statementBalance + depositsInTransit - outstandingCheques;
  const adjustedBook = rec.bookBalance + interestEarned - bankCharges;
  const difference = adjustedBook - adjustedBank;

  return {
    depositsInTransit,
    outstandingCheques,
    bankCharges,
    interestEarned,
    adjustedBank,
    adjustedBook,
    difference,
    reconciled: Math.abs(difference) < 0.005,
    matched: rec.items.filter((i) => i.matched).length,
    unmatched: rec.items.filter((i) => !i.matched).length,
  };
}

// ---------------------------------------------------------------------------
// Financial statements — derived from the chart of accounts, so they foot to
// the same trial balance the ledger does.
// ---------------------------------------------------------------------------

/** Direct costs of delivering the service — everything else is opex. */
const COST_OF_SALES_ACCOUNTS = ["ACC-5300", "ACC-5400"];

function toLines(list: Account[]): StatementLine[] {
  return list.map((a) => ({ label: a.name, amount: a.balance }));
}

export function incomeStatement(): IncomeStatement {
  const revenue = toLines(accountsByType("income"));
  const expenseAccounts = accountsByType("expense");
  const costOfSales = toLines(
    expenseAccounts.filter((a) => COST_OF_SALES_ACCOUNTS.includes(a.id)),
  );
  const operatingExpenses = toLines(
    expenseAccounts.filter((a) => !COST_OF_SALES_ACCOUNTS.includes(a.id)),
  );

  const total = (lines: StatementLine[]): number =>
    lines.reduce((sum, l) => sum + l.amount, 0);

  const totalRevenue = total(revenue);
  const totalCostOfSales = total(costOfSales);
  const totalOperatingExpenses = total(operatingExpenses);
  const grossProfit = totalRevenue - totalCostOfSales;

  return {
    revenue,
    totalRevenue,
    costOfSales,
    totalCostOfSales,
    grossProfit,
    operatingExpenses,
    totalOperatingExpenses,
    netIncome: grossProfit - totalOperatingExpenses,
  };
}

export function balanceSheet(): BalanceSheet {
  const assets = toLines(accountsByType("asset"));
  const liabilities = toLines(accountsByType("liability"));
  // Period earnings live in equity — that's what closes the books and what
  // makes assets equal liabilities plus equity.
  const equity: StatementLine[] = [
    ...toLines(accountsByType("equity")),
    { label: "Net income for the period", amount: netIncome },
  ];

  const total = (lines: StatementLine[]): number =>
    lines.reduce((sum, l) => sum + l.amount, 0);

  const totalAssetsValue = total(assets);
  const totalLiabilities = total(liabilities);
  const totalEquity = total(equity);
  const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

  return {
    assets,
    totalAssets: totalAssetsValue,
    liabilities,
    totalLiabilities,
    equity,
    totalEquity,
    totalLiabilitiesAndEquity,
    balanced: Math.abs(totalAssetsValue - totalLiabilitiesAndEquity) < 0.005,
  };
}

/** Beginning cash for the period — ending cash is the live `cashBalance`. */
export const beginningCash = 2050000;

export function cashFlow(): CashFlowStatement {
  const operating: StatementLine[] = [
    { label: "Net income for the period", amount: netIncome },
    { label: "Depreciation & amortisation", amount: 148000 },
    { label: "Increase in accounts receivable", amount: -404750 },
    { label: "Increase in merchandise inventory", amount: -160000 },
    { label: "Increase in accounts payable", amount: 235000 },
    { label: "Increase in statutory & withholding payables", amount: 97000 },
  ];
  const investing: StatementLine[] = [
    { label: "Purchase of service vehicles", amount: -310000 },
    { label: "Purchase of office equipment", amount: -85000 },
  ];
  const financing: StatementLine[] = [
    { label: "Additional owner's capital contribution", amount: 600000 },
    { label: "Repayment of bank loan", amount: -165000 },
  ];

  const subtotal = (lines: StatementLine[]): number =>
    lines.reduce((sum, l) => sum + l.amount, 0);

  const sections = [
    { label: "Operating activities", lines: operating, subtotal: subtotal(operating) },
    { label: "Investing activities", lines: investing, subtotal: subtotal(investing) },
    { label: "Financing activities", lines: financing, subtotal: subtotal(financing) },
  ];

  const netChange = sections.reduce((sum, s) => sum + s.subtotal, 0);

  return {
    sections,
    netChange,
    beginningCash,
    endingCash: beginningCash + netChange,
  };
}

// ---------------------------------------------------------------------------
// BIR compliance
// ---------------------------------------------------------------------------

export const vatSummary: VatSummary = (() => {
  const vatableSales = 3600000;
  const vatablePurchases = 1555000;
  const outputVat = Math.round(vatableSales * 0.12);
  const inputVat = Math.round(vatablePurchases * 0.12);
  return {
    period: "June 2026",
    vatableSales,
    outputVat,
    vatablePurchases,
    inputVat,
    vatPayable: outputVat - inputVat,
  };
})();

/** Splits the Withholding Tax Payable control account (ACC-2200) by form. */
export const withholdingSummary: WithholdingSummary = (() => {
  const compensation = 116450;
  const expanded = 62150;
  return { compensation, expanded, total: compensation + expanded };
})();

export const birFilings: BirFiling[] = [
  { id: "BIR-01", form: "1601-C", description: "Withholding tax on compensation", period: "June 2026", dueDate: "2026-07-10", amount: 116450, status: "filed" },
  { id: "BIR-02", form: "2550M", description: "Monthly VAT declaration", period: "June 2026", dueDate: "2026-07-20", amount: 245400, status: "pending" },
  { id: "BIR-03", form: "0619-E", description: "Expanded withholding tax remittance", period: "May 2026", dueDate: "2026-06-10", amount: 48200, status: "overdue" },
  { id: "BIR-04", form: "0619-E", description: "Expanded withholding tax remittance", period: "June 2026", dueDate: "2026-07-10", amount: 62150, status: "filed" },
  { id: "BIR-05", form: "1601-EQ", description: "Quarterly expanded withholding tax return", period: "Q2 2026", dueDate: "2026-07-31", amount: 178300, status: "pending" },
  { id: "BIR-06", form: "2550Q", description: "Quarterly VAT return", period: "Q2 2026", dueDate: "2026-07-25", amount: 612800, status: "pending" },
  { id: "BIR-07", form: "1702Q", description: "Quarterly income tax return", period: "Q2 2026", dueDate: "2026-08-14", amount: 149800, status: "pending" },
  { id: "BIR-08", form: "2550M", description: "Monthly VAT declaration", period: "May 2026", dueDate: "2026-06-20", amount: 231600, status: "filed" },
];

export const overdueFilings: BirFiling[] = birFilings.filter((f) => f.status === "overdue");
export const pendingFilings: BirFiling[] = birFilings.filter((f) => f.status === "pending");

export const certificates2307: Form2307[] = [
  { id: "CF-001", number: "2307-2026-0114", counterparty: "Vista Office Realty", direction: "issued", period: "Q2 2026", taxBase: 180000, rate: 5, taxWithheld: 9000 },
  { id: "CF-002", number: "2307-2026-0115", counterparty: "Sagan & Co. CPAs", direction: "issued", period: "Q2 2026", taxBase: 135000, rate: 10, taxWithheld: 13500 },
  { id: "CF-003", number: "2307-2026-0116", counterparty: "Shell Fleet Services", direction: "issued", period: "Q2 2026", taxBase: 127500, rate: 1, taxWithheld: 1275 },
  { id: "CF-004", number: "2307-MRG-0088", counterparty: "Metro Retail Group", direction: "received", period: "Q2 2026", taxBase: 495000, rate: 2, taxWithheld: 9900 },
  { id: "CF-005", number: "2307-ACM-0231", counterparty: "Acme Manufacturing", direction: "received", period: "Q2 2026", taxBase: 394000, rate: 2, taxWithheld: 7880 },
  { id: "CF-006", number: "2307-BRM-0057", counterparty: "BrightMart", direction: "received", period: "Q2 2026", taxBase: 187250, rate: 2, taxWithheld: 3745 },
];

export const booksOfAccounts: BookOfAccounts[] = [
  { id: "BK-1", name: "General Journal", registration: "computerized", lastPosted: "2026-07-12", registered: true },
  { id: "BK-2", name: "General Ledger", registration: "computerized", lastPosted: "2026-07-12", registered: true },
  { id: "BK-3", name: "Cash Receipts Book", registration: "computerized", lastPosted: "2026-07-13", registered: true },
  { id: "BK-4", name: "Cash Disbursements Book", registration: "computerized", lastPosted: "2026-07-13", registered: true },
  { id: "BK-5", name: "Sales Book", registration: "loose-leaf", lastPosted: "2026-07-10", registered: true },
  { id: "BK-6", name: "Purchase Book", registration: "loose-leaf", lastPosted: "2026-06-30", registered: false },
];

// ---------------------------------------------------------------------------
// Budgeting — actuals foot to the expense accounts in the chart of accounts.
// ---------------------------------------------------------------------------

export const budgetPeriod = "FY 2026 — to date";

export const budgetLines: BudgetLine[] = [
  { id: "BG-1", department: "Operations", accountId: "ACC-5000", budget: 2600000, actual: 2700000 },
  { id: "BG-2", department: "Sales & Marketing", accountId: "ACC-5000", budget: 1150000, actual: 1200000 },
  { id: "BG-3", department: "Administration", accountId: "ACC-5100", budget: 720000, actual: 720000 },
  { id: "BG-4", department: "Administration", accountId: "ACC-5200", budget: 288000, actual: 264000 },
  { id: "BG-5", department: "Fleet", accountId: "ACC-5300", budget: 300000, actual: 318000 },
  { id: "BG-6", department: "Fleet", accountId: "ACC-5400", budget: 240000, actual: 196000 },
];

export const totalBudget: number = budgetLines.reduce((sum, l) => sum + l.budget, 0);

/** Equals `totalExpense` — the budget is measured against the posted books. */
export const totalActual: number = budgetLines.reduce((sum, l) => sum + l.actual, 0);

export const overallVariance: number = totalBudget - totalActual;
