/**
 * Deterministic mock dataset for the payroll demo — 50 employees plus their
 * attendance, leave requests, loans, and the current payroll run. Everything is
 * seeded from array indexes so the data is identical on every reload.
 */
import {
  computeNetFinalPay,
  computePayslip,
  computeThirteenthMonth,
  dailyRateOf,
  finalizeLine,
  hourlyRateOf,
  pagibigBaseOf,
  philhealthBaseOf,
  sssBaseOf,
  thirteenthMonthTaxableExcess,
  type AttendanceRecord,
  type AttendanceStatus,
  type BankCredit,
  type BankFile,
  type BankFileStatus,
  type BankName,
  type BiometricImport,
  type ClearanceStatus,
  type DayType,
  type Department,
  type DtrEntry,
  type Employee,
  type EmploymentStatus,
  type FinalPayRecord,
  type LeaveRequest,
  type Loan,
  type PayrollRun,
  type PaySchedule,
  type Project,
  type SalaryStructure,
  type SeparationReason,
  type TaxStatus,
  type ThirteenthMonthRecord,
} from "./model";
import { daysAgoAt, toISODate } from "@/shared/lib/date";

// ---------------------------------------------------------------------------
// Projects — every employee is assigned to exactly one project
// ---------------------------------------------------------------------------

const PROJECT_SEED: Omit<Project, "managerId">[] = [
  { id: "PRJ-01", code: "OPS", name: "Core Operations", client: "Internal", status: "Active", startDate: "2025-01-06", endDate: "2026-12-31", hue: 224 },
  { id: "PRJ-02", code: "RTL", name: "Retail Expansion 2026", client: "Metro Retail Group", status: "Active", startDate: "2026-02-01", endDate: "2026-11-30", hue: 152 },
  { id: "PRJ-03", code: "WHA", name: "Warehouse Automation", client: "SwiftLogistics Inc.", status: "Active", startDate: "2026-03-15", endDate: "2026-10-15", hue: 35 },
  { id: "PRJ-04", code: "ACM", name: "Client Onboarding — Acme", client: "Acme Manufacturing", status: "On Hold", startDate: "2026-04-01", endDate: "2026-09-30", hue: 280 },
  { id: "PRJ-05", code: "ERP", name: "ERP Migration", client: "Internal", status: "Active", startDate: "2026-01-20", endDate: "2026-08-31", hue: 340 },
  { id: "PRJ-06", code: "SLS", name: "Q3 Sales Campaign", client: "BrightMart", status: "Active", startDate: "2026-06-01", endDate: "2026-09-15", hue: 190 },
];

/** Assign a project to an employee by index (even distribution across projects). */
function projectIdForIndex(idx: number): string {
  return PROJECT_SEED[idx % PROJECT_SEED.length].id;
}

const FIRST_NAMES = [
  "Juan", "Maria", "Jose", "Antonio", "Andrea", "Miguel", "Sofia", "Gabriel",
  "Isabella", "Angelo", "Camille", "Paolo", "Bianca", "Rafael", "Danica",
  "Emmanuel", "Kristine", "Vincent", "Patricia", "Marco", "Alexa", "Christian",
  "Nicole", "Joshua", "Trisha", "Kevin", "Angelica", "Mark", "Jasmine",
  "Carlo", "Reyna", "Dennis", "Grace", "Ronald", "Michelle", "Ferdinand",
  "Katrina", "Arnel", "Rowena", "Lito", "Yolanda", "Benjamin", "Cristina",
  "Rodel", "Melanie", "Edgar", "Aileen", "Noel", "Divine", "Rommel",
];

const LAST_NAMES = [
  "Santos", "Reyes", "Cruz", "Bautista", "Ocampo", "Garcia", "Mendoza",
  "Torres", "Flores", "Villanueva", "Ramos", "Aquino", "Del Rosario",
  "Gonzales", "Castillo", "Rivera", "Domingo", "Salvador", "Navarro",
  "Pascual", "Aguilar", "Fernandez", "De Leon", "Mercado", "Valdez",
  "Soriano", "Lim", "Tan", "Chua", "Yu", "Dizon", "Marasigan", "Padilla",
  "Espinosa", "Gutierrez", "Manalo", "Bautista", "Rosales", "Andrada",
  "Cabrera", "Ignacio", "Lagman", "Panganiban", "Quimson", "Rustia",
  "Sarmiento", "Trinidad", "Ubaldo", "Ventura", "Zamora",
];

const DEPARTMENTS: { dept: Department; positions: string[] }[] = [
  { dept: "Management", positions: ["General Manager", "Operations Director"] },
  { dept: "Finance", positions: ["Finance Manager", "Accountant", "Bookkeeper", "AP/AR Clerk"] },
  { dept: "Human Resources", positions: ["HR Manager", "HR Officer", "Recruiter"] },
  { dept: "Operations", positions: ["Operations Supervisor", "Team Lead", "Operations Staff"] },
  { dept: "Sales", positions: ["Sales Manager", "Account Executive", "Sales Associate"] },
  { dept: "IT", positions: ["IT Manager", "Systems Administrator", "Support Engineer"] },
  { dept: "Production", positions: ["Production Supervisor", "Machine Operator", "Line Worker", "QC Inspector"] },
  { dept: "Logistics", positions: ["Warehouse Supervisor", "Inventory Clerk", "Driver", "Picker/Packer"] },
];

const STATUSES: EmploymentStatus[] = [
  "Regular", "Regular", "Regular", "Regular", "Probationary", "Contractual", "Part-time",
];

const SCHEDULES: PaySchedule[] = ["Semi-monthly", "Semi-monthly", "Monthly"];

/** Salary band per department seed — realistic PH monthly ranges. */
const SALARY_BASE: Record<Department, number> = {
  Management: 85000,
  Finance: 45000,
  "Human Resources": 42000,
  Operations: 32000,
  Sales: 35000,
  IT: 55000,
  Production: 22000,
  Logistics: 20000,
};

function pad(n: number, width = 3): string {
  return String(n).padStart(width, "0");
}

function digits(seed: number, len: number): string {
  let s = "";
  let x = seed * 9301 + 49297;
  for (let i = 0; i < len; i++) {
    x = (x * 9301 + 49297) % 233280;
    s += Math.floor((x / 233280) * 10);
  }
  return s;
}

function buildEmployees(): Employee[] {
  const list: Employee[] = [];
  let idx = 0;
  // Distribute 50 employees across departments.
  const distribution: Department[] = [
    "Management", "Management",
    "Finance", "Finance", "Finance", "Finance",
    "Human Resources", "Human Resources", "Human Resources",
    "Sales", "Sales", "Sales", "Sales", "Sales", "Sales",
    "IT", "IT", "IT", "IT",
    "Operations", "Operations", "Operations", "Operations", "Operations", "Operations",
    "Production", "Production", "Production", "Production", "Production", "Production",
    "Production", "Production", "Production", "Production", "Production", "Production",
    "Logistics", "Logistics", "Logistics", "Logistics", "Logistics", "Logistics",
    "Logistics", "Logistics", "Logistics", "Logistics", "Logistics", "Logistics", "Logistics",
  ];

  for (const dept of distribution) {
    idx += 1;
    const first = FIRST_NAMES[idx % FIRST_NAMES.length];
    const last = LAST_NAMES[(idx * 7) % LAST_NAMES.length];
    const meta = DEPARTMENTS.find((d) => d.dept === dept)!;
    const position = meta.positions[idx % meta.positions.length];
    const status = STATUSES[idx % STATUSES.length];
    const schedule = SCHEDULES[idx % SCHEDULES.length];

    // Salary: department base +/- a deterministic step, seniority for managers.
    const base = SALARY_BASE[dept];
    const bump = (idx % 5) * 1500;
    const isHead = position.includes("Manager") || position.includes("Director") || position.includes("Supervisor");
    const basicSalary = base + bump + (isHead ? 12000 : 0);
    const allowance = 2000 + (idx % 4) * 500;

    const hiredDaysAgo = 90 + ((idx * 37) % 2000);
    const hiredDate = new Date();
    hiredDate.setDate(hiredDate.getDate() - hiredDaysAgo);

    const fullName = `${first} ${last}`;
    list.push({
      id: `EMP-${pad(idx)}`,
      firstName: first,
      lastName: last,
      fullName,
      initials: (first[0] + last[0]).toUpperCase(),
      position,
      department: dept,
      status,
      dateHired: toISODate(hiredDate),
      email: `${first.toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, "")}@company.com.ph`,
      phone: `0917-${digits(idx, 3)}-${digits(idx + 5, 4)}`,
      basicSalary,
      allowance,
      schedule,
      projectId: projectIdForIndex(idx),
      sssNo: `${digits(idx, 2)}-${digits(idx + 1, 7)}-${digits(idx + 2, 1)}`,
      philhealthNo: `${digits(idx + 3, 2)}-${digits(idx + 4, 9)}-${digits(idx + 5, 1)}`,
      pagibigNo: `${digits(idx + 6, 4)}-${digits(idx + 7, 4)}-${digits(idx + 8, 4)}`,
      tin: `${digits(idx, 3)}-${digits(idx + 1, 3)}-${digits(idx + 2, 3)}-000`,
      bankAccount: `**** ${digits(idx + 9, 4)}`,
      hue: (idx * 47) % 360,
    });
  }
  return list;
}

export const employees: Employee[] = buildEmployees();

export function employeeById(id: string): Employee | undefined {
  return employees.find((e) => e.id === id);
}

// Build the project list, choosing a manager from each project's members
// (prefer a lead/manager title, else the most senior/first member).
export const projects: Project[] = PROJECT_SEED.map((p) => {
  const members = employees.filter((e) => e.projectId === p.id);
  const lead =
    members.find((m) =>
      /Manager|Director|Supervisor|Lead/.test(m.position),
    ) ?? members[0];
  return { ...p, managerId: lead?.id ?? employees[0].id };
});

export function projectById(id: string): Project | undefined {
  return projects.find((p) => p.id === id);
}

export function employeesByProject(id: string): Employee[] {
  return employees.filter((e) => e.projectId === id);
}

export function projectHeadcount(): { project: Project; count: number }[] {
  return projects.map((project) => ({
    project,
    count: employees.filter((e) => e.projectId === project.id).length,
  }));
}

// ---------------------------------------------------------------------------
// Attendance — today's DTR for everyone
// ---------------------------------------------------------------------------

function buildAttendance(): AttendanceRecord[] {
  return employees.map((emp, i) => {
    let status: AttendanceStatus = "Present";
    const mod = i % 12;
    if (mod === 3) status = "Late";
    else if (mod === 7) status = "On Leave";
    else if (mod === 10) status = "Absent";

    const overtimeHours = i % 6 === 0 ? 2 : i % 9 === 0 ? 3 : 0;
    const lateMinutes = status === "Late" ? 15 + (i % 4) * 10 : 0;

    if (status === "On Leave" || status === "Absent") {
      return {
        employeeId: emp.id,
        date: toISODate(new Date()),
        status,
        timeIn: null,
        timeOut: null,
        hoursWorked: 0,
        overtimeHours: 0,
        lateMinutes: 0,
      };
    }

    const inHour = status === "Late" ? 8 : 7;
    const inMin = status === "Late" ? 30 + (i % 3) * 5 : 55;
    return {
      employeeId: emp.id,
      date: toISODate(new Date()),
      status,
      timeIn: `${pad(inHour, 2)}:${pad(inMin, 2)}`,
      timeOut: overtimeHours ? `${pad(17 + overtimeHours, 2)}:05` : "17:04",
      hoursWorked: 8,
      overtimeHours,
      lateMinutes,
    };
  });
}

export const attendanceToday: AttendanceRecord[] = buildAttendance();

export function attendanceSummary() {
  const counts = { Present: 0, Late: 0, Absent: 0, "On Leave": 0, Holiday: 0 } as Record<
    AttendanceStatus,
    number
  >;
  for (const r of attendanceToday) counts[r.status] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Leave requests
// ---------------------------------------------------------------------------

export const leaveRequests: LeaveRequest[] = [
  { id: "LV-1042", employeeId: employees[7].id, type: "Vacation", from: toISODate(new Date(Date.now() + 5 * 864e5)), to: toISODate(new Date(Date.now() + 7 * 864e5)), days: 3, reason: "Family vacation", status: "Pending" },
  { id: "LV-1041", employeeId: employees[19].id, type: "Sick", from: toISODate(new Date()), to: toISODate(new Date()), days: 1, reason: "Flu / fever", status: "Approved" },
  { id: "LV-1040", employeeId: employees[31].id, type: "Emergency", from: toISODate(new Date(Date.now() - 864e5)), to: toISODate(new Date(Date.now() - 864e5)), days: 1, reason: "Family emergency", status: "Approved" },
  { id: "LV-1039", employeeId: employees[24].id, type: "Vacation", from: toISODate(new Date(Date.now() + 12 * 864e5)), to: toISODate(new Date(Date.now() + 16 * 864e5)), days: 5, reason: "Out of town", status: "Pending" },
  { id: "LV-1038", employeeId: employees[3].id, type: "Maternity/Paternity", from: toISODate(new Date(Date.now() + 20 * 864e5)), to: toISODate(new Date(Date.now() + 125 * 864e5)), days: 105, reason: "Maternity leave", status: "Pending" },
  { id: "LV-1037", employeeId: employees[44].id, type: "Sick", from: toISODate(new Date(Date.now() - 3 * 864e5)), to: toISODate(new Date(Date.now() - 2 * 864e5)), days: 2, reason: "Medical check-up", status: "Rejected" },
];

// ---------------------------------------------------------------------------
// Loans & cash advances
// ---------------------------------------------------------------------------

function buildLoans(): Loan[] {
  const types: Loan["type"][] = ["SSS Loan", "Pag-IBIG Loan", "Company Loan", "Cash Advance"];
  const seeds = [2, 5, 9, 12, 16, 20, 23, 27, 30, 34, 38, 41, 45];
  return seeds.map((s, i) => {
    const emp = employees[s];
    const type = types[i % types.length];
    const principal =
      type === "Cash Advance" ? 5000 + (i % 3) * 2500 : 20000 + (i % 5) * 10000;
    const termMonths = type === "Cash Advance" ? 2 : type === "Company Loan" ? 12 : 24;
    const monthlyAmortization = Math.round(principal / termMonths);
    const paid = (i % (termMonths - 1)) + 1;
    const balance = principal - monthlyAmortization * paid;
    const start = new Date();
    start.setMonth(start.getMonth() - paid);
    return {
      id: `LN-${2200 + i}`,
      employeeId: emp.id,
      type,
      principal,
      monthlyAmortization,
      balance: Math.max(balance, 0),
      startDate: toISODate(start),
      termMonths,
      status: balance > 0 ? "Active" : "Completed",
    };
  });
}

export const loans: Loan[] = buildLoans();

export function activeLoanDeduction(employeeId: string): number {
  return loans
    .filter((l) => l.employeeId === employeeId && l.status === "Active")
    .reduce((sum, l) => sum + Math.min(l.monthlyAmortization / 2, l.balance), 0);
}

// ---------------------------------------------------------------------------
// Current payroll run
// ---------------------------------------------------------------------------

function buildCurrentRun(): PayrollRun {
  const lines = employees.map((emp, i) => {
    const att = attendanceToday[i];
    const line = computePayslip(emp, {
      overtimeHours: (att?.overtimeHours ?? 0) + (i % 4 === 0 ? 4 : 0),
      holidayPay: i % 15 === 0 ? Math.round((emp.basicSalary / 22) * 1) : 0,
      nightDiff: emp.department === "Production" || emp.department === "Logistics"
        ? Math.round((emp.basicSalary / 22 / 8) * 0.1 * 8)
        : 0,
    });
    line.loans = Math.round(activeLoanDeduction(emp.id) * 100) / 100;
    return finalizeLine(line);
  });

  return {
    id: "PR-2026-07A",
    period: "July 1–15, 2026",
    cutoff: "1st Cutoff",
    payDate: "July 20, 2026",
    schedule: "Semi-monthly",
    status: "For Approval",
    lines,
  };
}

export const currentRun: PayrollRun = buildCurrentRun();

export function lineFor(employeeId: string) {
  return currentRun.lines.find((l) => l.employeeId === employeeId);
}

/** Recent payroll runs for the history list (totals only). */
export const payrollHistory = [
  { id: "PR-2026-06B", period: "June 16–30, 2026", payDate: "Jul 5, 2026", status: "Paid" as const },
  { id: "PR-2026-06A", period: "June 1–15, 2026", payDate: "Jun 20, 2026", status: "Paid" as const },
  { id: "PR-2026-05B", period: "May 16–31, 2026", payDate: "Jun 5, 2026", status: "Paid" as const },
  { id: "PR-2026-05A", period: "May 1–15, 2026", payDate: "May 20, 2026", status: "Paid" as const },
];

// ---------------------------------------------------------------------------
// Aggregates for the dashboard & reports
// ---------------------------------------------------------------------------

export function runTotals(run: PayrollRun) {
  return run.lines.reduce(
    (acc, l) => {
      acc.gross += l.grossPay;
      acc.net += l.netPay;
      acc.deductions += l.totalDeductions;
      acc.sss += l.sss;
      acc.philhealth += l.philhealth;
      acc.pagibig += l.pagibig;
      acc.tax += l.tax;
      acc.loans += l.loans;
      return acc;
    },
    { gross: 0, net: 0, deductions: 0, sss: 0, philhealth: 0, pagibig: 0, tax: 0, loans: 0 },
  );
}

export function headcountByDepartment(): { department: Department; count: number }[] {
  const map = new Map<Department, number>();
  for (const e of employees) map.set(e.department, (map.get(e.department) ?? 0) + 1);
  return [...map.entries()]
    .map(([department, count]) => ({ department, count }))
    .sort((a, b) => b.count - a.count);
}

export function headcountByStatus(): { status: EmploymentStatus; count: number }[] {
  const map = new Map<EmploymentStatus, number>();
  for (const e of employees) map.set(e.status, (map.get(e.status) ?? 0) + 1);
  return [...map.entries()].map(([status, count]) => ({ status, count }));
}

/** 6-month net payroll cost trend for the dashboard chart. */
export const payrollTrend: { month: string; amount: number }[] = (() => {
  const base = runTotals(currentRun).net;
  const months = ["Feb", "Mar", "Apr", "May", "Jun", "Jul"];
  return months.map((month, i) => ({
    month,
    amount: Math.round(base * (0.9 + i * 0.02) * 2), // ×2 → full-month figure
  }));
})();

/** The signed-in demo employee for the self-service portal. */
export const selfEmployee = employees[0];

// ---------------------------------------------------------------------------
// Company profile
// ---------------------------------------------------------------------------

export const company = {
  name: "[Client Company Name]",
  legalName: "[Client Company Name], Inc.",
  industry: "Manufacturing & Services",
  founded: "2014",
  address: "1234 Ayala Avenue, Makati City, Metro Manila 1226",
  phone: "(02) 8888-1234",
  email: "hr@company.com.ph",
  website: "www.company.com.ph",
  // Employer government registration numbers
  sssEmployerNo: "03-9-1234567-8",
  philhealthEmployerNo: "00-012345678-9",
  pagibigEmployerNo: "1234-5678-9012",
  tin: "009-123-456-000",
  rdo: "RDO 047 — East Makati",
  // Payroll configuration
  paySchedule: "Semi-monthly (1–15 / 16–end)",
  currency: "Philippine Peso (₱)",
  cutoffNote: "Pay dates: 20th & 5th",
};

export function companyStats() {
  const monthlyPayroll = employees.reduce(
    (s, e) => s + e.basicSalary + e.allowance,
    0,
  );
  return {
    employees: employees.length,
    departments: headcountByDepartment().length,
    activeProjects: projects.filter((p) => p.status === "Active").length,
    monthlyPayroll,
  };
}

// ---------------------------------------------------------------------------
// Salary setup — one compensation structure per employee
// ---------------------------------------------------------------------------

const TAX_STATUSES: TaxStatus[] = ["Single", "Married", "Head of Family"];
const BANKS: BankName[] = ["BDO", "BPI", "Metrobank", "Landbank"];

/** The bank an employee's ATM payroll account sits with. */
export function bankFor(employeeId: string): BankName {
  const i = employees.findIndex((e) => e.id === employeeId);
  return BANKS[(i < 0 ? 0 : i) % BANKS.length];
}

export const salaryStructures: SalaryStructure[] = employees.map((emp, i) => {
  // The three allowance lines add up to the employee's monthly `allowance`, so
  // the setup page and the payroll register never disagree on gross pay. The
  // seed index is 1-based (it is what `buildEmployees` used to derive
  // `allowance`); splitting on the 0-based array index instead lands the meal
  // line on a negative peso figure.
  const seed = i + 1;
  const cola = 1000;
  const transportAllowance = 600 + (seed % 4) * 200;
  const mealAllowance = emp.allowance - cola - transportAllowance;
  return {
    employeeId: emp.id,
    basicSalary: emp.basicSalary,
    schedule: emp.schedule,
    dailyRate: dailyRateOf(emp.basicSalary),
    hourlyRate: hourlyRateOf(emp.basicSalary),
    cola,
    transportAllowance,
    mealAllowance,
    deMinimis: 2000 + (i % 3) * 500,
    taxStatus: TAX_STATUSES[i % TAX_STATUSES.length],
    sssBase: sssBaseOf(emp.basicSalary),
    philhealthBase: philhealthBaseOf(emp.basicSalary),
    pagibigBase: pagibigBaseOf(emp.basicSalary),
    bank: BANKS[i % BANKS.length],
    bankAccount: emp.bankAccount,
    effectiveDate: i % 7 === 0 ? "2026-06-01" : "2026-01-01",
  };
});

export function salaryStructureFor(
  employeeId: string,
): SalaryStructure | undefined {
  return salaryStructures.find((s) => s.employeeId === employeeId);
}

export function salarySetupSummary() {
  const totalBasic = salaryStructures.reduce((s, r) => s + r.basicSalary, 0);
  const totalAllowance = salaryStructures.reduce(
    (s, r) => s + r.cola + r.transportAllowance + r.mealAllowance + r.deMinimis,
    0,
  );
  return {
    totalBasic,
    totalAllowance,
    averageBasic: Math.round(totalBasic / salaryStructures.length),
    semiMonthly: salaryStructures.filter((r) => r.schedule === "Semi-monthly")
      .length,
    monthly: salaryStructures.filter((r) => r.schedule === "Monthly").length,
  };
}

// ---------------------------------------------------------------------------
// DTR & biometrics — the Jul 1–15, 2026 cutoff
// ---------------------------------------------------------------------------

/**
 * The working days shown on the DTR page, newest first. Fixed ISO strings
 * rather than offsets from `new Date()` — the holiday calendar below has to
 * land on a real date in the window for the premium columns to mean anything.
 */
export const dtrDates: string[] = [
  "2026-07-14",
  "2026-07-13",
  "2026-07-11",
  "2026-07-10",
  "2026-07-09",
  "2026-07-08",
  "2026-07-07",
];

/** Company + national non-working days inside the current cutoff. */
export const holidayCalendar: Record<string, { name: string; type: DayType }> = {
  "2026-07-09": { name: "Company Foundation Day", type: "Special Holiday" },
};

export function dayTypeFor(date: string): DayType {
  const holiday = holidayCalendar[date];
  if (holiday) return holiday.type;
  const dow = new Date(`${date}T00:00:00`).getDay();
  return dow === 0 || dow === 6 ? "Rest Day" : "Regular";
}

export function holidayNameFor(date: string): string | null {
  return holidayCalendar[date]?.name ?? null;
}

function buildDtrEntries(): DtrEntry[] {
  const out: DtrEntry[] = [];

  dtrDates.forEach((date, di) => {
    const dayType = dayTypeFor(date);
    const nonWorking = dayType !== "Regular";

    employees.forEach((emp, i) => {
      const seed = i + di * 7;
      const shiftDept =
        emp.department === "Production" || emp.department === "Logistics";

      // On a rest day or a holiday only a skeleton crew reports.
      if (nonWorking) {
        const reported = shiftDept ? seed % 3 === 0 : seed % 11 === 0;
        if (!reported) {
          out.push({
            employeeId: emp.id,
            date,
            dayType,
            status: dayType === "Rest Day" ? "Rest Day" : "Holiday",
            timeIn: null,
            timeOut: null,
            hoursWorked: 0,
            lateMinutes: 0,
            undertimeMinutes: 0,
            overtimeHours: 0,
            nightDiffHours: 0,
          });
          return;
        }
        const overtimeHours = seed % 4 === 0 ? 2 : 0;
        out.push({
          employeeId: emp.id,
          date,
          dayType,
          status: "Present",
          timeIn: "08:00",
          timeOut: overtimeHours ? `${pad(17 + overtimeHours, 2)}:00` : "17:00",
          hoursWorked: 8,
          lateMinutes: 0,
          undertimeMinutes: 0,
          overtimeHours,
          nightDiffHours: shiftDept && seed % 6 === 0 ? 3 : 0,
        });
        return;
      }

      const mod = seed % 12;
      if (mod === 7) {
        out.push({
          employeeId: emp.id,
          date,
          dayType,
          status: "On Leave",
          timeIn: null,
          timeOut: null,
          hoursWorked: 0,
          lateMinutes: 0,
          undertimeMinutes: 0,
          overtimeHours: 0,
          nightDiffHours: 0,
        });
        return;
      }
      if (mod === 10) {
        out.push({
          employeeId: emp.id,
          date,
          dayType,
          status: "Absent",
          timeIn: null,
          timeOut: null,
          hoursWorked: 0,
          lateMinutes: 0,
          undertimeMinutes: 0,
          overtimeHours: 0,
          nightDiffHours: 0,
        });
        return;
      }

      const late = mod === 3;
      const lateMinutes = late ? 15 + (seed % 4) * 10 : 0;
      const undertimeMinutes = mod === 5 ? 20 + (seed % 3) * 10 : 0;
      const overtimeHours = seed % 6 === 0 ? 2 : seed % 9 === 0 ? 3 : 0;
      const nightDiffHours = shiftDept && seed % 5 === 0 ? 3 : 0;
      const inHour = late ? 8 : 7;
      const inMin = late ? 15 + (seed % 3) * 5 : 55;
      const outBase = 17 + overtimeHours;

      out.push({
        employeeId: emp.id,
        date,
        dayType,
        status: late ? "Late" : "Present",
        timeIn: `${pad(inHour, 2)}:${pad(inMin, 2)}`,
        timeOut: `${pad(outBase, 2)}:${undertimeMinutes ? "00" : "05"}`,
        hoursWorked: Math.round((8 - undertimeMinutes / 60) * 100) / 100,
        lateMinutes,
        undertimeMinutes,
        overtimeHours,
        nightDiffHours,
      });
    });
  });

  return out;
}

export const dtrEntries: DtrEntry[] = buildDtrEntries();

export function dtrEntriesFor(date: string): DtrEntry[] {
  return dtrEntries.filter((e) => e.date === date);
}

export function dtrSummary(date: string) {
  const rows = dtrEntriesFor(date);
  return rows.reduce(
    (acc, r) => {
      if (r.status === "Present") acc.present += 1;
      else if (r.status === "Late") acc.late += 1;
      else if (r.status === "Absent") acc.absent += 1;
      else if (r.status === "On Leave") acc.onLeave += 1;
      else acc.offDuty += 1;
      acc.hours += r.hoursWorked;
      acc.overtimeHours += r.overtimeHours;
      acc.nightDiffHours += r.nightDiffHours;
      acc.lateMinutes += r.lateMinutes;
      acc.undertimeMinutes += r.undertimeMinutes;
      return acc;
    },
    {
      present: 0,
      late: 0,
      absent: 0,
      onLeave: 0,
      offDuty: 0,
      hours: 0,
      overtimeHours: 0,
      nightDiffHours: 0,
      lateMinutes: 0,
      undertimeMinutes: 0,
    },
  );
}

/** Cutoff-wide OT / night-differential / holiday totals across every DTR day. */
export function dtrCutoffTotals() {
  return dtrEntries.reduce(
    (acc, r) => {
      acc.overtimeHours += r.overtimeHours;
      acc.nightDiffHours += r.nightDiffHours;
      if (r.dayType !== "Regular" && r.hoursWorked > 0) acc.premiumDays += 1;
      acc.lateMinutes += r.lateMinutes;
      return acc;
    },
    { overtimeHours: 0, nightDiffHours: 0, premiumDays: 0, lateMinutes: 0 },
  );
}

export const biometricImports: BiometricImport[] = [
  {
    id: "BIO-2026-0714",
    device: "ZKTeco K40 — Main Gate",
    deviceId: "DEV-01",
    period: "Jul 13–14, 2026",
    recordsImported: 96,
    employeesMatched: 48,
    unmatched: 2,
    importedAt: "2026-07-14T06:12:00+08:00",
    status: "Posted",
  },
  {
    id: "BIO-2026-0710",
    device: "ZKTeco MB460 — Warehouse",
    deviceId: "DEV-02",
    period: "Jul 7–10, 2026",
    recordsImported: 188,
    employeesMatched: 47,
    unmatched: 3,
    importedAt: "2026-07-10T18:40:00+08:00",
    status: "Posted",
  },
  {
    id: "BIO-2026-0707",
    device: "Hikvision DS-K1T331 — Office",
    deviceId: "DEV-03",
    period: "Jul 1–6, 2026",
    recordsImported: 264,
    employeesMatched: 50,
    unmatched: 0,
    importedAt: "2026-07-07T07:05:00+08:00",
    status: "Posted",
  },
];

export const lastBiometricImport: BiometricImport = biometricImports[0];

// ---------------------------------------------------------------------------
// 13th month pay — accrued as of the Jul 1–15, 2026 cutoff
// ---------------------------------------------------------------------------

/** Months of basic pay earned between Jan 1 and the Jul 1–15, 2026 cutoff. */
const YTD_MONTHS = 6.5;

function monthsWorkedThisYear(emp: Employee): number {
  const hired = new Date(`${emp.dateHired}T00:00:00`);
  const year = hired.getFullYear();
  if (year < 2026) return YTD_MONTHS;
  if (year > 2026) return 0;
  const startedAt = hired.getMonth() + (hired.getDate() > 15 ? 0.5 : 0);
  return Math.max(Math.round((YTD_MONTHS - startedAt) * 10) / 10, 0);
}

/** Bonuses that share the ₱90,000 exemption with the 13th month. */
function otherBenefitsFor(emp: Employee): number {
  if (emp.department === "Management") return 60000;
  return /Manager|Director|Supervisor/.test(emp.position) ? 15000 : 5000;
}

export const thirteenthMonth: ThirteenthMonthRecord[] = employees.map(
  (emp, i) => {
    const monthsWorked = monthsWorkedThisYear(emp);
    const basicEarnedYtd = Math.round(emp.basicSalary * monthsWorked * 100) / 100;
    const amountDue = computeThirteenthMonth(basicEarnedYtd);
    const otherBenefits = otherBenefitsFor(emp);
    // A mid-year release went out on Jun 15 to roughly a third of the roster;
    // the balance is due on or before Dec 24.
    const paid = i % 3 === 0 && monthsWorked >= 6;
    return {
      employeeId: emp.id,
      monthsWorked,
      basicEarnedYtd,
      amountDue,
      otherBenefits,
      taxableExcess: thirteenthMonthTaxableExcess(amountDue, otherBenefits),
      status: paid ? "Paid" : "Unpaid",
      paidDate: paid ? "2026-06-15" : null,
    };
  },
);

export function thirteenthMonthSummary() {
  const totalDue = thirteenthMonth.reduce((s, r) => s + r.amountDue, 0);
  const paid = thirteenthMonth.filter((r) => r.status === "Paid");
  return {
    totalDue,
    paidAmount: paid.reduce((s, r) => s + r.amountDue, 0),
    unpaidAmount: thirteenthMonth
      .filter((r) => r.status === "Unpaid")
      .reduce((s, r) => s + r.amountDue, 0),
    paidCount: paid.length,
    unpaidCount: thirteenthMonth.length - paid.length,
    taxableExcess: thirteenthMonth.reduce((s, r) => s + r.taxableExcess, 0),
    overCap: thirteenthMonth.filter((r) => r.taxableExcess > 0).length,
  };
}

// ---------------------------------------------------------------------------
// Final pay & clearance — employees separated in the current period
// ---------------------------------------------------------------------------

interface FinalPaySeed {
  employeeIndex: number;
  lastDay: string;
  reason: SeparationReason;
  unusedLeaveDays: number;
  daysWorkedInCutoff: number;
  otherDeductions: number;
  clearanceStatus: ClearanceStatus;
}

const FINAL_PAY_SEED: FinalPaySeed[] = [
  { employeeIndex: 6, lastDay: "2026-07-10", reason: "Resignation", unusedLeaveDays: 8, daysWorkedInCutoff: 8, otherDeductions: 0, clearanceStatus: "In Progress" },
  { employeeIndex: 17, lastDay: "2026-06-30", reason: "End of Contract", unusedLeaveDays: 3, daysWorkedInCutoff: 22, otherDeductions: 1500, clearanceStatus: "Cleared" },
  { employeeIndex: 29, lastDay: "2026-07-03", reason: "Resignation", unusedLeaveDays: 12, daysWorkedInCutoff: 3, otherDeductions: 0, clearanceStatus: "Pending" },
  { employeeIndex: 34, lastDay: "2026-05-29", reason: "Retirement", unusedLeaveDays: 15, daysWorkedInCutoff: 22, otherDeductions: 0, clearanceStatus: "Released" },
  { employeeIndex: 41, lastDay: "2026-06-15", reason: "Termination", unusedLeaveDays: 0, daysWorkedInCutoff: 11, otherDeductions: 3200, clearanceStatus: "Cleared" },
];

function outstandingLoanBalance(employeeId: string): number {
  return loans
    .filter((l) => l.employeeId === employeeId && l.status === "Active")
    .reduce((s, l) => s + l.balance, 0);
}

export const finalPayRecords: FinalPayRecord[] = FINAL_PAY_SEED.map(
  (seed, i) => {
    const emp = employees[seed.employeeIndex];
    const daily = dailyRateOf(emp.basicSalary);
    const lastDay = new Date(`${seed.lastDay}T00:00:00`);
    // 13th month is pro-rated on basic actually earned up to the last day.
    const monthsToLastDay =
      lastDay.getMonth() + (lastDay.getDate() > 15 ? 1 : 0.5);
    const parts = {
      employeeId: emp.id,
      lastDay: seed.lastDay,
      reason: seed.reason,
      lastSalary: Math.round(daily * seed.daysWorkedInCutoff * 100) / 100,
      unusedLeaveDays: seed.unusedLeaveDays,
      leaveConversion: Math.round(daily * seed.unusedLeaveDays * 100) / 100,
      proratedThirteenth: computeThirteenthMonth(
        emp.basicSalary * monthsToLastDay,
      ),
      outstandingLoans: outstandingLoanBalance(emp.id),
      otherDeductions: seed.otherDeductions,
    };
    return {
      id: `FP-${2026}-${pad(i + 1, 2)}`,
      ...parts,
      netFinalPay: computeNetFinalPay(parts),
      clearanceStatus: seed.clearanceStatus,
    };
  },
);

export function finalPaySummary() {
  return {
    separated: finalPayRecords.length,
    pendingClearance: finalPayRecords.filter(
      (r) => r.clearanceStatus === "Pending" || r.clearanceStatus === "In Progress",
    ).length,
    released: finalPayRecords.filter((r) => r.clearanceStatus === "Released")
      .length,
    totalNet: finalPayRecords.reduce((s, r) => s + r.netFinalPay, 0),
  };
}

// ---------------------------------------------------------------------------
// Bank / ATM payroll crediting files
// ---------------------------------------------------------------------------

const BANK_FORMAT: Record<BankName, string> = {
  BDO: "BDO ePayroll (CSV)",
  BPI: "BPI ExpressLink (TXT)",
  Metrobank: "Metrobank Direct (CSV)",
  Landbank: "LANDBANK weAccess (TXT)",
};

/** The per-employee crediting listing for the current (latest) payroll run. */
export const bankCredits: BankCredit[] = currentRun.lines.map((line) => {
  const emp = employeeById(line.employeeId)!;
  return {
    employeeId: emp.id,
    bank: bankFor(emp.id),
    accountNumber: emp.bankAccount,
    netPay: line.netPay,
  };
});

export function bankCreditsFor(bank: BankName): BankCredit[] {
  return bankCredits.filter((c) => c.bank === bank);
}

/** The bank's declared upload format label (e.g. "BDO ePayroll (CSV)"). */
export function bankFormatFor(bank: BankName): string {
  return BANK_FORMAT[bank];
}

/** The full per-employee crediting listing for a specific run (all banks). */
export function bankCreditsOfRun(run: PayrollRun): BankCredit[] {
  const out: BankCredit[] = [];
  for (const line of run.lines) {
    const emp = employeeById(line.employeeId);
    if (!emp) continue;
    out.push({
      employeeId: emp.id,
      bank: bankFor(emp.id),
      accountNumber: emp.bankAccount,
      netPay: line.netPay,
    });
  }
  return out;
}

/** The per-employee crediting listing for a specific run, filtered to a bank. */
export function bankCreditsForRun(run: PayrollRun, bank: BankName): BankCredit[] {
  return bankCreditsOfRun(run).filter((c) => c.bank === bank);
}

/** BDO/Metrobank ship a .csv; BPI ExpressLink and LANDBANK weAccess are .txt. */
function bankFileExt(bank: BankName): "csv" | "txt" {
  return bank === "BDO" || bank === "Metrobank" ? "csv" : "txt";
}

/** A paid run's files are long transmitted; an approved run's are downloaded. */
function bankFileStatusFor(run: PayrollRun): BankFileStatus {
  if (run.status === "Paid") return "Transmitted";
  if (run.status === "Approved") return "Downloaded";
  return "Generated";
}

/**
 * The four bank crediting files for one payroll run — one per bank, in that
 * bank's own upload format. Derived from the run's register so every run
 * (seeded, historical, or newly created) has its own files, not just the
 * latest cutoff.
 */
export function bankFilesForRun(run: PayrollRun): BankFile[] {
  const date = run.payDateISO ?? run.periodEnd ?? run.periodStart ?? "";
  const compact = date.replace(/-/g, "");
  const status = bankFileStatusFor(run);
  return BANKS.map((bank) => {
    const credits = bankCreditsForRun(run, bank);
    return {
      id: `BF-${run.id}-${bank.toUpperCase()}`,
      runId: run.id,
      period: run.period,
      cutoff: run.cutoff,
      bank,
      format: BANK_FORMAT[bank],
      employeeCount: credits.length,
      totalAmount: Math.round(credits.reduce((s, c) => s + c.netPay, 0) * 100) / 100,
      status,
      generatedAt: date,
      fileName: `${bank.toUpperCase()}_${run.id}_${compact}.${bankFileExt(bank)}`,
    };
  });
}

/** CSV cell — quote only when it holds a comma, quote, or newline. */
function csvCell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/**
 * Render a bank's crediting file in that bank's own upload layout
 * (illustrative). BDO and Metrobank take a CSV; BPI ExpressLink is
 * pipe-delimited; LANDBANK weAccess is fixed-width with amounts in centavos.
 * Each carries a trailer control-total line, as the real portals require.
 */
export function bankFileContent(bank: BankName, credits: BankCredit[]): string {
  const rows = credits.map((c) => {
    const emp = employeeById(c.employeeId)!;
    return { acct: c.accountNumber, name: emp.fullName, amount: c.netPay };
  });
  const total = Math.round(rows.reduce((s, r) => s + r.amount, 0) * 100) / 100;
  const money = (n: number) => n.toFixed(2);
  const nl = "\r\n";

  switch (bank) {
    case "BDO": {
      const header = "Account Number,Amount,Employee Name";
      const body = rows.map(
        (r) => `${r.acct},${money(r.amount)},${csvCell(r.name)}`,
      );
      return [header, ...body, `TOTAL,${money(total)},${rows.length} records`].join(nl);
    }
    case "Metrobank": {
      const header = "Account No,Employee Name,Currency,Net Amount";
      const body = rows.map(
        (r) => `${r.acct},${csvCell(r.name)},PHP,${money(r.amount)}`,
      );
      return [header, ...body, `CONTROL TOTAL,,PHP,${money(total)}`].join(nl);
    }
    case "BPI": {
      // BPI ExpressLink — pipe-delimited: account|amount|payee name
      const body = rows.map((r) => `${r.acct}|${money(r.amount)}|${r.name}`);
      return [...body, `TRL|${rows.length}|${money(total)}`].join(nl);
    }
    case "Landbank": {
      // LANDBANK weAccess — fixed width: account(16) amount-in-centavos(15) name(40)
      const body = rows.map((r) => {
        const acct = r.acct.padEnd(16, " ").slice(0, 16);
        const cent = String(Math.round(r.amount * 100)).padStart(15, "0");
        const name = r.name.toUpperCase().padEnd(40, " ").slice(0, 40);
        return `${acct}${cent}${name}`;
      });
      const trailer =
        "TRAILER" +
        String(rows.length).padStart(9, "0") +
        String(Math.round(total * 100)).padStart(15, "0");
      return [...body, trailer].join(nl);
    }
  }
}

// Keep an unused import honest for tree-shaking friendliness.
void daysAgoAt;
