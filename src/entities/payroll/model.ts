/**
 * Payroll domain model — types, Philippine statutory computation helpers, and
 * formatting utilities. NOTE: the statutory math here is *illustrative* for the
 * demo (simplified brackets); a production build uses the certified engine.
 */

export type EmploymentStatus =
  | "Regular"
  | "Probationary"
  | "Contractual"
  | "Part-time";

export type Department =
  | "Management"
  | "Finance"
  | "Human Resources"
  | "Operations"
  | "Sales"
  | "IT"
  | "Production"
  | "Logistics";

export type PaySchedule = "Semi-monthly" | "Monthly" | "Weekly";

/**
 * The domain owns its vocabularies as ordered lists, so a form's dropdown and a
 * page's filter read the same source as the type — add a department here and
 * every picker gets it, with no list to keep in sync by hand.
 */
export const DEPARTMENTS: Department[] = [
  "Management",
  "Finance",
  "Human Resources",
  "Operations",
  "Sales",
  "IT",
  "Production",
  "Logistics",
];

export const EMPLOYMENT_STATUSES: EmploymentStatus[] = [
  "Regular",
  "Probationary",
  "Contractual",
  "Part-time",
];

export const PAY_SCHEDULES: PaySchedule[] = ["Semi-monthly", "Monthly", "Weekly"];

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  initials: string;
  position: string;
  department: Department;
  status: EmploymentStatus;
  dateHired: string; // ISO date
  email: string;
  phone: string;
  basicSalary: number; // monthly
  allowance: number; // monthly, non-taxable de minimis
  schedule: PaySchedule;
  projectId: string; // assigned project
  sssNo: string;
  philhealthNo: string;
  pagibigNo: string;
  tin: string;
  bankAccount: string;
  hue: number; // for the initials avatar
}

export type ProjectStatus = "Active" | "On Hold" | "Completed";

/** Ordered vocabulary for project pickers and filters — the domain owns it. */
export const PROJECT_STATUSES: ProjectStatus[] = ["Active", "On Hold", "Completed"];

export interface Project {
  id: string;
  code: string;
  name: string;
  client: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  managerId: string; // employee id of the project manager
  hue: number;
}

export type AttendanceStatus =
  | "Present"
  | "Late"
  | "Absent"
  | "On Leave"
  | "Holiday";

export interface AttendanceRecord {
  employeeId: string;
  date: string; // ISO date
  status: AttendanceStatus;
  timeIn: string | null;
  timeOut: string | null;
  hoursWorked: number;
  overtimeHours: number;
  lateMinutes: number;
}

export type LeaveType =
  | "Vacation"
  | "Sick"
  | "Emergency"
  | "Maternity/Paternity";

export type RequestStatus = "Pending" | "Approved" | "Rejected";

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: LeaveType;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: RequestStatus;
}

export type LoanType =
  | "SSS Loan"
  | "Pag-IBIG Loan"
  | "Company Loan"
  | "Cash Advance";

export type LoanStatus = "Active" | "Completed";

/** Ordered vocabularies for loan pickers and filters — the domain owns them. */
export const LOAN_TYPES: LoanType[] = [
  "SSS Loan",
  "Pag-IBIG Loan",
  "Company Loan",
  "Cash Advance",
];

export const LOAN_STATUSES: LoanStatus[] = ["Active", "Completed"];

export interface Loan {
  id: string;
  employeeId: string;
  type: LoanType;
  principal: number;
  monthlyAmortization: number;
  balance: number;
  startDate: string;
  termMonths: number;
  status: LoanStatus;
}

export interface PayslipLine {
  employeeId: string;
  basic: number;
  allowance: number;
  overtimePay: number;
  holidayPay: number;
  nightDiff: number;
  grossPay: number;
  sss: number;
  philhealth: number;
  pagibig: number;
  tax: number;
  loans: number;
  otherDeductions: number;
  totalDeductions: number;
  netPay: number;
}

export type PayrollStatus = "Draft" | "For Approval" | "Approved" | "Paid";

export interface PayrollRun {
  id: string;
  /** Human label, e.g. "July 1–15, 2026". Derived from the ISO bounds when set. */
  period: string;
  cutoff: string;
  /** Human pay-date label, e.g. "July 20, 2026". */
  payDate: string;
  schedule: PaySchedule;
  status: PayrollStatus;
  lines: PayslipLine[];
  /**
   * ISO period bounds and pay date. A company's cutoffs aren't always the 1st
   * and 16th — these let an admin set (and edit) any date range, and give the
   * runs list a real key to sort and filter on instead of parsing the label.
   * Optional so older/seed data without them still type-checks.
   */
  periodStart?: string;
  periodEnd?: string;
  payDateISO?: string;
}

// ---------------------------------------------------------------------------
// Philippine statutory computation (illustrative / demo)
// ---------------------------------------------------------------------------

const round2 = (n: number) => Math.round(n * 100) / 100;

/** SSS employee share — ~4.5% of the monthly salary credit (₱4k–₱30k band). */
export function computeSSS(basic: number): number {
  const msc = Math.min(Math.max(basic, 4000), 30000);
  return round2(msc * 0.045);
}

/** PhilHealth employee share — 2.5% of basic (5% premium split), ₱10k–₱100k band. */
export function computePhilHealth(basic: number): number {
  const base = Math.min(Math.max(basic, 10000), 100000);
  return round2(base * 0.025);
}

/** Pag-IBIG employee share — 2% of basic, capped at ₱200. */
export function computePagibig(basic: number): number {
  return Math.min(round2(basic * 0.02), 200);
}

/**
 * Employer counterpart shares (illustrative). SSS is charged on the same
 * monthly salary credit at the employer rate (~9.5%); PhilHealth and Pag-IBIG
 * split their premium evenly, so the employer share mirrors the employee's.
 * BIR withholding has no employer counterpart — the tax is the employee's,
 * merely withheld and remitted by the employer.
 */
export function computeSSSEmployer(basic: number): number {
  const msc = Math.min(Math.max(basic, 4000), 30000);
  return round2(msc * 0.095);
}

export function computePhilHealthEmployer(basic: number): number {
  return computePhilHealth(basic);
}

export function computePagibigEmployer(basic: number): number {
  return computePagibig(basic);
}

/**
 * BIR withholding tax — monthly TRAIN-law graduated table (2023 onward).
 * `taxable` is gross taxable pay less mandatory contributions.
 */
export function computeWithholdingTax(taxable: number): number {
  if (taxable <= 20833) return 0;
  if (taxable <= 33332) return round2((taxable - 20833) * 0.15);
  if (taxable <= 66666) return round2(1875 + (taxable - 33333) * 0.2);
  if (taxable <= 166666) return round2(8541.8 + (taxable - 66667) * 0.25);
  if (taxable <= 666666) return round2(33541.8 + (taxable - 166667) * 0.3);
  return round2(183541.8 + (taxable - 666667) * 0.35);
}

/**
 * Build one semi-monthly payslip line for an employee. Earnings/deductions are
 * derived deterministically from the employee's monthly figures so the demo is
 * stable across reloads. Contributions are charged on the monthly cutoff.
 */
export function computePayslip(
  emp: Employee,
  extra: { overtimeHours?: number; holidayPay?: number; nightDiff?: number } = {},
): PayslipLine {
  const halfBasic = round2(emp.basicSalary / 2);
  const halfAllowance = round2(emp.allowance / 2);
  const hourlyRate = emp.basicSalary / 22 / 8;
  const overtimeHours = extra.overtimeHours ?? 0;
  const overtimePay = round2(hourlyRate * 1.25 * overtimeHours);
  const holidayPay = round2(extra.holidayPay ?? 0);
  const nightDiff = round2(extra.nightDiff ?? 0);

  const grossPay = round2(
    halfBasic + halfAllowance + overtimePay + holidayPay + nightDiff,
  );

  // Mandatory contributions are deducted on the second cutoff of the month;
  // for the demo we spread the full monthly contribution here.
  const sss = computeSSS(emp.basicSalary);
  const philhealth = computePhilHealth(emp.basicSalary);
  const pagibig = computePagibig(emp.basicSalary);

  const taxableMonthly =
    emp.basicSalary - (sss + philhealth + pagibig);
  const tax = round2(computeWithholdingTax(taxableMonthly) / 2);

  return {
    employeeId: emp.id,
    basic: halfBasic,
    allowance: halfAllowance,
    overtimePay,
    holidayPay,
    nightDiff,
    grossPay,
    sss: round2(sss / 2),
    philhealth: round2(philhealth / 2),
    pagibig: round2(pagibig / 2),
    tax,
    loans: 0, // filled in by the data layer from active loans
    otherDeductions: 0,
    totalDeductions: 0, // computed after loans are attached
    netPay: 0,
  };
}

/** Recompute the deduction total + net pay after loans are attached. */
export function finalizeLine(line: PayslipLine): PayslipLine {
  const totalDeductions = round2(
    line.sss +
      line.philhealth +
      line.pagibig +
      line.tax +
      line.loans +
      line.otherDeductions,
  );
  return {
    ...line,
    totalDeductions,
    netPay: round2(line.grossPay - totalDeductions),
  };
}

// ---------------------------------------------------------------------------
// Salary setup — the per-employee compensation structure a payroll run reads
// ---------------------------------------------------------------------------

export type TaxStatus = "Single" | "Married" | "Head of Family";

/** Ordered vocabularies for salary-structure pickers and filters. */
export const TAX_STATUSES: TaxStatus[] = ["Single", "Married", "Head of Family"];

export type BankName = "BDO" | "BPI" | "Metrobank" | "Landbank";

export const BANK_NAMES: BankName[] = ["BDO", "BPI", "Metrobank", "Landbank"];

export interface SalaryStructure {
  employeeId: string;
  basicSalary: number; // monthly
  schedule: PaySchedule;
  dailyRate: number;
  hourlyRate: number;
  /** Cost-of-living allowance — taxable, part of the monthly allowance. */
  cola: number;
  transportAllowance: number;
  mealAllowance: number;
  /** Non-taxable de minimis benefits (rice subsidy, uniform, laundry). */
  deMinimis: number;
  taxStatus: TaxStatus;
  /** The monthly salary credit each agency charges its premium on. */
  sssBase: number;
  philhealthBase: number;
  pagibigBase: number;
  bank: BankName;
  bankAccount: string; // masked
  effectiveDate: string; // ISO date
}

/** The standard PH divisor for a monthly-paid employee. */
export const WORKING_DAYS_PER_MONTH = 22;
export const HOURS_PER_DAY = 8;

export function dailyRateOf(basicSalary: number): number {
  return round2(basicSalary / WORKING_DAYS_PER_MONTH);
}

export function hourlyRateOf(basicSalary: number): number {
  return round2(basicSalary / WORKING_DAYS_PER_MONTH / HOURS_PER_DAY);
}

/** SSS monthly salary credit band — ₱4,000–₱30,000. */
export function sssBaseOf(basicSalary: number): number {
  return Math.min(Math.max(basicSalary, 4000), 30000);
}

/** PhilHealth premium base — ₱10,000–₱100,000. */
export function philhealthBaseOf(basicSalary: number): number {
  return Math.min(Math.max(basicSalary, 10000), 100000);
}

/** Pag-IBIG premium base — capped so the 2% share never exceeds ₱200. */
export function pagibigBaseOf(basicSalary: number): number {
  return Math.min(basicSalary, 10000);
}

// ---------------------------------------------------------------------------
// DTR & biometrics
// ---------------------------------------------------------------------------

export type DayType =
  | "Regular"
  | "Rest Day"
  | "Regular Holiday"
  | "Special Holiday";

/**
 * DTR statuses are deliberately their own union rather than a reuse of
 * `AttendanceStatus`: a DTR row must be able to say "this was a rest day and
 * nobody was expected in", which is not an attendance exception.
 */
export type DtrStatus =
  | "Present"
  | "Late"
  | "Absent"
  | "On Leave"
  | "Rest Day"
  | "Holiday";

/** Ordered vocabularies for DTR pickers and filters — the domain owns them. */
export const DTR_STATUSES: DtrStatus[] = [
  "Present",
  "Late",
  "Absent",
  "On Leave",
  "Rest Day",
  "Holiday",
];

export const DAY_TYPES: DayType[] = [
  "Regular",
  "Rest Day",
  "Regular Holiday",
  "Special Holiday",
];

export interface DtrEntry {
  employeeId: string;
  date: string; // ISO date
  dayType: DayType;
  status: DtrStatus;
  timeIn: string | null;
  timeOut: string | null;
  hoursWorked: number;
  lateMinutes: number;
  undertimeMinutes: number;
  overtimeHours: number;
  nightDiffHours: number;
}

/** Premium rates applied on top of the hourly rate (Labor Code, illustrative). */
export const PREMIUM_RATES = {
  overtime: 1.25,
  nightDiff: 0.1,
  restDay: 1.3,
  specialHoliday: 1.3,
  regularHoliday: 2.0,
} as const;

export type BiometricImportStatus = "Posted" | "Pending Review";

export interface BiometricImport {
  id: string;
  device: string;
  deviceId: string;
  period: string;
  recordsImported: number;
  employeesMatched: number;
  unmatched: number;
  importedAt: string; // ISO datetime
  status: BiometricImportStatus;
}

// ---------------------------------------------------------------------------
// 13th month & final pay
// ---------------------------------------------------------------------------

/** 13th month + other benefits are tax-exempt up to ₱90,000 (TRAIN law). */
export const THIRTEENTH_MONTH_TAX_EXEMPT_CAP = 90000;

export type ThirteenthMonthStatus = "Paid" | "Unpaid";

export interface ThirteenthMonthRecord {
  employeeId: string;
  /** Months of basic pay actually earned in the calendar year, to the cutoff. */
  monthsWorked: number;
  basicEarnedYtd: number;
  amountDue: number;
  /** Bonuses and other benefits that share the ₱90,000 exemption. */
  otherBenefits: number;
  taxableExcess: number;
  status: ThirteenthMonthStatus;
  paidDate: string | null; // ISO date
}

/** Pro-rated 13th month = total basic salary earned in the year ÷ 12. */
export function computeThirteenthMonth(basicEarnedYtd: number): number {
  return round2(basicEarnedYtd / 12);
}

/** The portion of 13th month + other benefits that falls above the ₱90k cap. */
export function thirteenthMonthTaxableExcess(
  thirteenthMonth: number,
  otherBenefits: number,
): number {
  return Math.max(
    0,
    round2(thirteenthMonth + otherBenefits - THIRTEENTH_MONTH_TAX_EXEMPT_CAP),
  );
}

export type SeparationReason =
  | "Resignation"
  | "End of Contract"
  | "Retirement"
  | "Termination";

export type ClearanceStatus =
  | "Pending"
  | "In Progress"
  | "Cleared"
  | "Released";

export interface FinalPayRecord {
  id: string;
  employeeId: string;
  lastDay: string; // ISO date
  reason: SeparationReason;
  /** Unpaid salary for days worked in the final cutoff. */
  lastSalary: number;
  unusedLeaveDays: number;
  leaveConversion: number;
  proratedThirteenth: number;
  outstandingLoans: number;
  otherDeductions: number;
  netFinalPay: number;
  clearanceStatus: ClearanceStatus;
}

/** Final pay = earnings due on separation, less what the employee still owes. */
export function computeNetFinalPay(
  r: Omit<FinalPayRecord, "netFinalPay" | "id" | "clearanceStatus">,
): number {
  return round2(
    r.lastSalary +
      r.leaveConversion +
      r.proratedThirteenth -
      r.outstandingLoans -
      r.otherDeductions,
  );
}

// ---------------------------------------------------------------------------
// Bank / ATM payroll crediting files
// ---------------------------------------------------------------------------

export type BankFileStatus = "Generated" | "Downloaded" | "Transmitted";

export interface BankFile {
  id: string;
  runId: string;
  period: string;
  cutoff: string;
  bank: BankName;
  format: string;
  employeeCount: number;
  totalAmount: number;
  status: BankFileStatus;
  generatedAt: string; // ISO date
  fileName: string;
}

export interface BankCredit {
  employeeId: string;
  bank: BankName;
  accountNumber: string; // masked
  netPay: number;
}
