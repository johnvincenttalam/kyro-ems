export type AccountType = "asset" | "liability" | "equity" | "income" | "expense";

export interface Account {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  balance: number;
}

export interface JournalLine {
  accountId: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  reference: string;
  memo: string;
  lines: JournalLine[];
  status: "draft" | "posted";
}

export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";

export interface Invoice {
  id: string;
  number: string;
  customer: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  status: InvoiceStatus;
}

/** Debit-normal account types carry a positive balance on the debit side. */
export function isDebitNormal(type: AccountType): boolean {
  return type === "asset" || type === "expense";
}

// ---------------------------------------------------------------------------
// Payables (AP)
// ---------------------------------------------------------------------------

export type BillStatus = "unpaid" | "partial" | "paid";

/**
 * Where the bill came from. `inventory` bills are auto-posted to AP by the
 * Inventory & Purchasing module when a goods receipt is confirmed — the
 * `sourceRef` is that GRN.
 */
export type BillSource = "manual" | "inventory";

export interface SupplierBill {
  id: string;
  number: string;
  supplier: string;
  /** Purchase-order reference, when the bill was raised against a PO. */
  poReference: string | null;
  billDate: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: BillStatus;
  source: BillSource;
  /** GRN number for `inventory`-sourced bills; `null` when entered by hand. */
  sourceRef: string | null;
}

/** Still owed on a bill — what lands in the Accounts Payable control account. */
export function billOutstanding(bill: SupplierBill): number {
  return bill.amount - bill.paidAmount;
}

// ---------------------------------------------------------------------------
// Expenses & disbursements
// ---------------------------------------------------------------------------

export type ExpenseCategory =
  | "Utilities"
  | "Rent"
  | "Fuel"
  | "Repairs"
  | "Supplies"
  | "Professional Fees"
  | "Salaries & Wages";

export type ExpenseStatus = "draft" | "approved" | "released";

export type PaymentMethod = "cheque" | "bank" | "cash";

/** Fleet posts fuel and repair vouchers; Payroll posts the net-pay voucher. */
export type ExpenseSource = "manual" | "fleet" | "payroll";

export interface ExpenseVoucher {
  id: string;
  number: string;
  payee: string;
  category: ExpenseCategory;
  date: string;
  /** Net of VAT. */
  amount: number;
  vat: number;
  withholdingTax: number;
  /** amount + vat − withholdingTax. */
  netPaid: number;
  method: PaymentMethod;
  chequeNo: string | null;
  status: ExpenseStatus;
  source: ExpenseSource;
  sourceRef: string | null;
}

// ---------------------------------------------------------------------------
// Bank reconciliation
// ---------------------------------------------------------------------------

export type ReconciliationItemKind =
  | "deposit-in-transit"
  | "outstanding-cheque"
  | "bank-charge"
  | "interest";

export interface ReconciliationItem {
  id: string;
  date: string;
  description: string;
  reference: string;
  kind: ReconciliationItemKind;
  /** Always positive — the kind decides which side it lands on. */
  amount: number;
  matched: boolean;
}

export interface BankReconciliation {
  id: string;
  /** The GL cash account this statement reconciles against. */
  accountId: string;
  bankName: string;
  accountNumber: string;
  statementDate: string;
  bookBalance: number;
  statementBalance: number;
  items: ReconciliationItem[];
}

export interface ReconciliationSummary {
  depositsInTransit: number;
  outstandingCheques: number;
  bankCharges: number;
  interestEarned: number;
  /** Statement balance + deposits in transit − outstanding cheques. */
  adjustedBank: number;
  /** Book balance + interest − bank charges. */
  adjustedBook: number;
  difference: number;
  reconciled: boolean;
  matched: number;
  unmatched: number;
}

// ---------------------------------------------------------------------------
// Financial statements
// ---------------------------------------------------------------------------

export interface StatementLine {
  label: string;
  amount: number;
}

export interface IncomeStatement {
  revenue: StatementLine[];
  totalRevenue: number;
  costOfSales: StatementLine[];
  totalCostOfSales: number;
  grossProfit: number;
  operatingExpenses: StatementLine[];
  totalOperatingExpenses: number;
  netIncome: number;
}

export interface BalanceSheet {
  assets: StatementLine[];
  totalAssets: number;
  liabilities: StatementLine[];
  totalLiabilities: number;
  equity: StatementLine[];
  totalEquity: number;
  /** Liabilities + equity — must equal `totalAssets`. */
  totalLiabilitiesAndEquity: number;
  balanced: boolean;
}

export interface CashFlowSection {
  label: string;
  lines: StatementLine[];
  subtotal: number;
}

export interface CashFlowStatement {
  sections: CashFlowSection[];
  netChange: number;
  beginningCash: number;
  endingCash: number;
}

// ---------------------------------------------------------------------------
// BIR compliance
// ---------------------------------------------------------------------------

export type FilingStatus = "filed" | "pending" | "overdue";

export interface BirFiling {
  id: string;
  form: string;
  description: string;
  period: string;
  dueDate: string;
  amount: number;
  status: FilingStatus;
}

export interface VatSummary {
  period: string;
  vatableSales: number;
  outputVat: number;
  vatablePurchases: number;
  inputVat: number;
  /** Output VAT − input VAT. */
  vatPayable: number;
}

export interface WithholdingSummary {
  /** 1601-C — tax withheld on compensation, sourced from Payroll. */
  compensation: number;
  /** 0619-E / 1601-EQ — expanded withholding on supplier payments. */
  expanded: number;
  /** Ties to the Withholding Tax Payable control account. */
  total: number;
}

export type CertificateDirection = "issued" | "received";

export interface Form2307 {
  id: string;
  number: string;
  counterparty: string;
  direction: CertificateDirection;
  period: string;
  taxBase: number;
  rate: number;
  taxWithheld: number;
}

export type BookRegistration = "manual" | "loose-leaf" | "computerized";

export interface BookOfAccounts {
  id: string;
  name: string;
  registration: BookRegistration;
  lastPosted: string;
  /** Registered with the BIR (permit on file). */
  registered: boolean;
}

// ---------------------------------------------------------------------------
// Budgeting
// ---------------------------------------------------------------------------

export interface BudgetLine {
  id: string;
  department: string;
  accountId: string;
  budget: number;
  actual: number;
}

export interface BudgetVariance {
  /** Budget − actual. Positive means under budget. */
  amount: number;
  /** Variance as a share of budget, in percent. */
  percent: number;
  /** An expense line under budget is favourable. */
  favourable: boolean;
}

/** Variance of an expense line: spending less than budgeted is favourable. */
export function budgetVariance(line: BudgetLine): BudgetVariance {
  const amount = line.budget - line.actual;
  const percent = line.budget === 0 ? 0 : (amount / line.budget) * 100;
  return { amount, percent, favourable: amount >= 0 };
}
