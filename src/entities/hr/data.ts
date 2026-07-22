/**
 * Deterministic mock dataset for the Human Resource demo — requisitions and the
 * applicant pipeline, onboarding/exit checklists, leave balances, appraisals,
 * training, 201-file documents, and disciplinary cases.
 *
 * Every people-shaped record points at an employee in `entities/payroll`: one
 * company, one people list — the same pattern as `entities/fleet` and
 * `entities/inventory`.
 */
import {
  employees,
  leaveRequests,
  type Department,
  type Employee,
  type LeaveRequest,
  type LeaveType,
} from "@/entities/payroll";
import {
  APPLICANT_STAGES,
  EXPIRY_WINDOW_DAYS,
  LEAVE_ENTITLEMENT,
  remainingDays,
  type Applicant,
  type ApplicantStage,
  type Appraisal,
  type AppraisalCycle,
  type DisciplinaryCase,
  type EmployeeDocument,
  type ExitClearance,
  type ExpiryStatus,
  type JobRequisition,
  type LeaveBalance,
  type OnboardingTask,
  type OrgNode,
  type TrainingCourse,
  type TrainingRecord,
} from "./model";

/** Period aggregates are measured against this cutoff, not the wall clock. */
export const hrAsOf = "2026-07-13";

/** Whole days from `hrAsOf` to an ISO date — negative once it is in the past. */
export function daysUntil(iso: string): number {
  const from = new Date(`${hrAsOf}T00:00:00`).getTime();
  const to = new Date(`${iso}T00:00:00`).getTime();
  return Math.round((to - from) / 864e5);
}

/** The employee behind a record — every HR row references a real one. */
function emp(index: number): Employee {
  return employees[index % employees.length];
}

// ---------------------------------------------------------------------------
// Recruitment — requisitions and the applicant pipeline
// ---------------------------------------------------------------------------

export const requisitions: JobRequisition[] = [
  { id: "REQ-2026-01", position: "Support Engineer", department: "IT", headcount: 2, filled: 1, hiringManagerId: emp(17).id, status: "Open", openedDate: "2026-05-04", targetDate: "2026-07-31" },
  { id: "REQ-2026-02", position: "Account Executive", department: "Sales", headcount: 3, filled: 1, hiringManagerId: emp(11).id, status: "Open", openedDate: "2026-05-18", targetDate: "2026-08-15" },
  { id: "REQ-2026-03", position: "QC Inspector", department: "Production", headcount: 2, filled: 0, hiringManagerId: emp(27).id, status: "Open", openedDate: "2026-06-01", targetDate: "2026-08-01" },
  { id: "REQ-2026-04", position: "Warehouse Supervisor", department: "Logistics", headcount: 1, filled: 1, hiringManagerId: emp(39).id, status: "Filled", openedDate: "2026-03-10", targetDate: "2026-06-30" },
  { id: "REQ-2026-05", position: "Accountant", department: "Finance", headcount: 1, filled: 0, hiringManagerId: emp(3).id, status: "On Hold", openedDate: "2026-06-22", targetDate: "2026-09-30" },
  { id: "REQ-2026-06", position: "HR Officer", department: "Human Resources", headcount: 1, filled: 0, hiringManagerId: emp(8).id, status: "Open", openedDate: "2026-06-29", targetDate: "2026-08-29" },
  { id: "REQ-2026-07", position: "Driver", department: "Logistics", headcount: 2, filled: 2, hiringManagerId: emp(39).id, status: "Closed", openedDate: "2026-02-02", targetDate: "2026-04-30" },
];

export function requisitionById(id: string): JobRequisition | undefined {
  return requisitions.find((r) => r.id === id);
}

export const openRequisitions: JobRequisition[] = requisitions.filter(
  (r) => r.status === "Open",
);

/** Seats still to fill across every open requisition. */
export const openSeats: number = openRequisitions.reduce(
  (sum, r) => sum + (r.headcount - r.filled),
  0,
);

export const applicants: Applicant[] = [
  { id: "APP-1001", name: "Liza Fernandez", initials: "LF", hue: 12, requisitionId: "REQ-2026-01", position: "Support Engineer", source: "Job Board", stage: "Interview", appliedDate: "2026-06-12", rating: 4 },
  { id: "APP-1002", name: "Dexter Ramirez", initials: "DR", hue: 48, requisitionId: "REQ-2026-01", position: "Support Engineer", source: "Referral", stage: "Offer", appliedDate: "2026-06-02", rating: 5 },
  { id: "APP-1003", name: "Karla Peñaflor", initials: "KP", hue: 96, requisitionId: "REQ-2026-01", position: "Support Engineer", source: "LinkedIn", stage: "Screening", appliedDate: "2026-07-01", rating: 3 },
  { id: "APP-1004", name: "Mico Villaruel", initials: "MV", hue: 140, requisitionId: "REQ-2026-02", position: "Account Executive", source: "Referral", stage: "Hired", appliedDate: "2026-05-20", rating: 5 },
  { id: "APP-1005", name: "Trina Bagsic", initials: "TB", hue: 184, requisitionId: "REQ-2026-02", position: "Account Executive", source: "Job Board", stage: "Interview", appliedDate: "2026-06-18", rating: 4 },
  { id: "APP-1006", name: "Ray Alcantara", initials: "RA", hue: 216, requisitionId: "REQ-2026-02", position: "Account Executive", source: "Walk-in", stage: "Rejected", appliedDate: "2026-06-05", rating: 2 },
  { id: "APP-1007", name: "Joyce Maglaya", initials: "JM", hue: 268, requisitionId: "REQ-2026-02", position: "Account Executive", source: "University", stage: "Applied", appliedDate: "2026-07-09", rating: 3 },
  { id: "APP-1008", name: "Elmer Batac", initials: "EB", hue: 304, requisitionId: "REQ-2026-03", position: "QC Inspector", source: "Walk-in", stage: "Screening", appliedDate: "2026-06-26", rating: 3 },
  { id: "APP-1009", name: "Ivy Sandoval", initials: "IS", hue: 340, requisitionId: "REQ-2026-03", position: "QC Inspector", source: "Job Board", stage: "Interview", appliedDate: "2026-06-21", rating: 4 },
  { id: "APP-1010", name: "Nathan Uy", initials: "NU", hue: 28, requisitionId: "REQ-2026-03", position: "QC Inspector", source: "Referral", stage: "Applied", appliedDate: "2026-07-10", rating: 3 },
  { id: "APP-1011", name: "Belle Ortega", initials: "BO", hue: 72, requisitionId: "REQ-2026-04", position: "Warehouse Supervisor", source: "LinkedIn", stage: "Hired", appliedDate: "2026-04-02", rating: 5 },
  { id: "APP-1012", name: "Gil Portugal", initials: "GP", hue: 116, requisitionId: "REQ-2026-05", position: "Accountant", source: "Job Board", stage: "Screening", appliedDate: "2026-07-03", rating: 3 },
  { id: "APP-1013", name: "Hazel Cordero", initials: "HC", hue: 160, requisitionId: "REQ-2026-06", position: "HR Officer", source: "Referral", stage: "Interview", appliedDate: "2026-07-02", rating: 4 },
  { id: "APP-1014", name: "Ronnie Sagun", initials: "RS", hue: 200, requisitionId: "REQ-2026-06", position: "HR Officer", source: "University", stage: "Applied", appliedDate: "2026-07-11", rating: 2 },
  { id: "APP-1015", name: "Faith Delgado", initials: "FD", hue: 244, requisitionId: "REQ-2026-06", position: "HR Officer", source: "Job Board", stage: "Rejected", appliedDate: "2026-06-15", rating: 2 },
  { id: "APP-1016", name: "Omar Lucero", initials: "OL", hue: 292, requisitionId: "REQ-2026-01", position: "Support Engineer", source: "LinkedIn", stage: "Applied", appliedDate: "2026-07-12", rating: 4 },
];

export function applicantsInStage(stage: ApplicantStage): Applicant[] {
  return applicants.filter((a) => a.stage === stage);
}

export function pipelineCounts(): { stage: ApplicantStage; count: number }[] {
  return APPLICANT_STAGES.map((stage) => ({
    stage,
    count: applicantsInStage(stage).length,
  }));
}

/** Still moving through the funnel — neither hired nor rejected. */
export const activeApplicants: Applicant[] = applicants.filter(
  (a) => a.stage !== "Hired" && a.stage !== "Rejected",
);

export const hiredApplicants: Applicant[] = applicantsInStage("Hired");

// ---------------------------------------------------------------------------
// Onboarding & exit
// ---------------------------------------------------------------------------

const ONBOARDING_ITEMS = [
  "Contract signed",
  "Government IDs submitted",
  "Email account created",
  "Biometrics enrolled",
  "Orientation completed",
] as const;

/** `done` count → the checklist, so a row's progress is one number to change. */
function onboardingItems(done: number) {
  return ONBOARDING_ITEMS.map((label, i) => ({ label, done: i < done }));
}

export const onboardingTasks: OnboardingTask[] = [
  { id: "ONB-001", employeeId: emp(4).id, startDate: "2026-07-01", buddyId: emp(3).id, items: onboardingItems(5) },
  { id: "ONB-002", employeeId: emp(11).id, startDate: "2026-07-06", buddyId: emp(11).id, items: onboardingItems(4) },
  { id: "ONB-003", employeeId: emp(18).id, startDate: "2026-07-13", buddyId: emp(17).id, items: onboardingItems(2) },
  { id: "ONB-004", employeeId: emp(25).id, startDate: "2026-07-16", buddyId: emp(20).id, items: onboardingItems(1) },
  { id: "ONB-005", employeeId: emp(32).id, startDate: "2026-06-16", buddyId: emp(27).id, items: onboardingItems(5) },
  { id: "ONB-006", employeeId: emp(41).id, startDate: "2026-07-20", buddyId: emp(39).id, items: onboardingItems(0) },
  { id: "ONB-007", employeeId: emp(46).id, startDate: "2026-06-29", buddyId: emp(39).id, items: onboardingItems(3) },
];

export function checklistProgress(items: { done: boolean }[]): {
  done: number;
  total: number;
  pct: number;
} {
  const done = items.filter((i) => i.done).length;
  const total = items.length;
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

/** New hires whose checklist is not yet complete — the chase list. */
export const openOnboarding: OnboardingTask[] = onboardingTasks.filter(
  (t) => checklistProgress(t.items).pct < 100,
);

const EXIT_ITEMS = [
  "HR clearance",
  "IT assets returned",
  "Finance / cash advance settled",
  "Company ID surrendered",
  "Final pay computed",
] as const;

function exitItems(done: number) {
  return EXIT_ITEMS.map((label, i) => ({ label, done: i < done }));
}

export const exitClearances: ExitClearance[] = [
  { id: "EXT-001", employeeId: emp(9).id, lastDay: "2026-07-31", reason: "Resignation — career change", exitInterview: true, items: exitItems(3), status: "In Progress" },
  { id: "EXT-002", employeeId: emp(22).id, lastDay: "2026-06-30", reason: "End of contract", exitInterview: true, items: exitItems(5), status: "Cleared" },
  { id: "EXT-003", employeeId: emp(35).id, lastDay: "2026-06-15", reason: "Resignation — relocation", exitInterview: false, items: exitItems(2), status: "Overdue" },
  { id: "EXT-004", employeeId: emp(44).id, lastDay: "2026-08-15", reason: "Retirement", exitInterview: false, items: exitItems(1), status: "In Progress" },
  { id: "EXT-005", employeeId: emp(14).id, lastDay: "2026-07-15", reason: "Resignation — higher studies", exitInterview: true, items: exitItems(4), status: "In Progress" },
];

// ---------------------------------------------------------------------------
// Leave — balances per employee per leave type. The request/type/status
// vocabulary itself is payroll's (`LeaveRequest`/`LeaveType`/`RequestStatus`).
// ---------------------------------------------------------------------------

export const LEAVE_TYPES: readonly LeaveType[] = [
  "Vacation",
  "Sick",
  "Emergency",
  "Maternity/Paternity",
] as const;

function usedDays(index: number, type: LeaveType): number {
  const entitlement = LEAVE_ENTITLEMENT[type];
  switch (type) {
    case "Vacation":
      return (index * 3) % (entitlement + 1);
    case "Sick":
      return (index * 5) % (entitlement - 3);
    case "Emergency":
      return index % 4 === 0 ? (index % 3) + 1 : 0;
    default:
      // Maternity/paternity is a one-off entitlement, not an annual drawdown.
      return index % 17 === 0 ? entitlement : 0;
  }
}

export const leaveBalances: LeaveBalance[] = employees.flatMap((e, i) =>
  LEAVE_TYPES.map((type) => ({
    employeeId: e.id,
    type,
    entitlement: LEAVE_ENTITLEMENT[type],
    used: usedDays(i + 1, type),
  })),
);

export function balancesFor(employeeId: string): LeaveBalance[] {
  return leaveBalances.filter((b) => b.employeeId === employeeId);
}

export function balanceFor(employeeId: string, type: LeaveType): LeaveBalance {
  return (
    leaveBalances.find((b) => b.employeeId === employeeId && b.type === type) ?? {
      employeeId,
      type,
      entitlement: LEAVE_ENTITLEMENT[type],
      used: 0,
    }
  );
}

/** Leave days still available to the whole workforce, excluding maternity. */
export const availableLeaveDays: number = leaveBalances
  .filter((b) => b.type !== "Maternity/Paternity")
  .reduce((sum, b) => sum + remainingDays(b), 0);

export const usedLeaveDays: number = leaveBalances
  .filter((b) => b.type !== "Maternity/Paternity")
  .reduce((sum, b) => sum + b.used, 0);

/** The approvals queue — payroll owns the requests, HR works them. */
export const pendingLeaveRequests: LeaveRequest[] = leaveRequests.filter(
  (r) => r.status === "Pending",
);

export const decidedLeaveRequests: LeaveRequest[] = leaveRequests.filter(
  (r) => r.status !== "Pending",
);

// ---------------------------------------------------------------------------
// Performance
// ---------------------------------------------------------------------------

export const appraisalCycles: AppraisalCycle[] = [
  { id: "CYC-2026H1", name: "Mid-Year Review", period: "H1 2026", dueDate: "2026-07-31", status: "Open" },
  { id: "CYC-2025H2", name: "Year-End Review", period: "H2 2025", dueDate: "2026-01-31", status: "Closed" },
];

export const appraisals: Appraisal[] = [
  {
    id: "APR-001", employeeId: emp(3).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(1).id,
    kpis: [
      { name: "Close cycle accuracy", weight: 0.4, target: 100, actual: 98, unit: "%" },
      { name: "Reports on time", weight: 0.35, target: 12, actual: 12, unit: "reports" },
      { name: "Audit findings", weight: 0.25, target: 0, actual: 1, unit: "findings" },
    ],
    rating: 4.2, status: "Finalized", nextReviewDate: "2027-01-15",
  },
  {
    id: "APR-002", employeeId: emp(8).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(1).id,
    kpis: [
      { name: "Time to hire", weight: 0.4, target: 30, actual: 27, unit: "days" },
      { name: "Offer acceptance", weight: 0.35, target: 85, actual: 92, unit: "%" },
      { name: "Attrition (voluntary)", weight: 0.25, target: 8, actual: 6, unit: "%" },
    ],
    rating: 4.6, status: "Finalized", nextReviewDate: "2027-01-15",
  },
  {
    id: "APR-003", employeeId: emp(11).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(1).id,
    kpis: [
      { name: "Quota attainment", weight: 0.5, target: 100, actual: 112, unit: "%" },
      { name: "New accounts", weight: 0.3, target: 8, actual: 9, unit: "accounts" },
      { name: "Collection rate", weight: 0.2, target: 95, actual: 88, unit: "%" },
    ],
    rating: 4.4, status: "In Review", nextReviewDate: "2027-01-15",
  },
  {
    id: "APR-004", employeeId: emp(13).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(11).id,
    kpis: [
      { name: "Quota attainment", weight: 0.5, target: 100, actual: 74, unit: "%" },
      { name: "New accounts", weight: 0.3, target: 8, actual: 4, unit: "accounts" },
      { name: "Collection rate", weight: 0.2, target: 95, actual: 90, unit: "%" },
    ],
    rating: 2.3, status: "In Review", nextReviewDate: "2026-10-15",
  },
  {
    id: "APR-005", employeeId: emp(17).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(1).id,
    kpis: [
      { name: "Ticket SLA met", weight: 0.45, target: 95, actual: 97, unit: "%" },
      { name: "Uptime", weight: 0.35, target: 99, actual: 99, unit: "%" },
      { name: "Backlog aged >7d", weight: 0.2, target: 5, actual: 3, unit: "tickets" },
    ],
    rating: 4.5, status: "Finalized", nextReviewDate: "2027-01-15",
  },
  {
    id: "APR-006", employeeId: emp(20).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(0).id,
    kpis: [
      { name: "Output vs plan", weight: 0.5, target: 100, actual: 96, unit: "%" },
      { name: "Safety incidents", weight: 0.3, target: 0, actual: 0, unit: "incidents" },
      { name: "Overtime cost", weight: 0.2, target: 60, actual: 71, unit: "₱K" },
    ],
    rating: 3.6, status: "In Review", nextReviewDate: "2027-01-15",
  },
  {
    id: "APR-007", employeeId: emp(27).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(0).id,
    kpis: [
      { name: "Defect rate", weight: 0.5, target: 2, actual: 1, unit: "%" },
      { name: "Line throughput", weight: 0.3, target: 900, actual: 940, unit: "units/day" },
      { name: "Rework hours", weight: 0.2, target: 20, actual: 26, unit: "hours" },
    ],
    rating: 3.9, status: "Draft", nextReviewDate: "2027-01-15",
  },
  {
    id: "APR-008", employeeId: emp(39).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(0).id,
    kpis: [
      { name: "On-time dispatch", weight: 0.45, target: 98, actual: 94, unit: "%" },
      { name: "Stock accuracy", weight: 0.35, target: 99, actual: 97, unit: "%" },
      { name: "Damaged goods", weight: 0.2, target: 1, actual: 2, unit: "%" },
    ],
    rating: 3.1, status: "Draft", nextReviewDate: "2026-12-15",
  },
  {
    id: "APR-009", employeeId: emp(44).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(39).id,
    kpis: [
      { name: "Deliveries completed", weight: 0.5, target: 240, actual: 251, unit: "trips" },
      { name: "Fuel efficiency", weight: 0.3, target: 9, actual: 8, unit: "km/L" },
      { name: "Traffic violations", weight: 0.2, target: 0, actual: 1, unit: "tickets" },
    ],
    rating: 3.4, status: "In Review", nextReviewDate: "2027-01-15",
  },
  {
    id: "APR-010", employeeId: emp(5).id, cycleId: "CYC-2026H1", period: "H1 2026", reviewerId: emp(3).id,
    kpis: [
      { name: "Invoice turnaround", weight: 0.4, target: 3, actual: 2, unit: "days" },
      { name: "Posting accuracy", weight: 0.4, target: 99, actual: 99, unit: "%" },
      { name: "Reconciliation lag", weight: 0.2, target: 2, actual: 4, unit: "days" },
    ],
    rating: 3.8, status: "Finalized", nextReviewDate: "2027-01-15",
  },
];

export const dueAppraisals: Appraisal[] = appraisals.filter(
  (a) => a.status !== "Finalized",
);

export const averageRating: number =
  Math.round(
    (appraisals.reduce((s, a) => s + a.rating, 0) / appraisals.length) * 10,
  ) / 10;

// ---------------------------------------------------------------------------
// Training
// ---------------------------------------------------------------------------

export const trainingCourses: TrainingCourse[] = [
  { id: "TRN-01", name: "Occupational Safety & Health (DOLE BOSH)", provider: "DOLE-Accredited Training Org", type: "Certification", hours: 40, cost: 6500 },
  { id: "TRN-02", name: "Forklift Operation & Safety", provider: "TESDA", type: "Certification", hours: 24, cost: 4800 },
  { id: "TRN-03", name: "Basic First Aid & CPR", provider: "Philippine Red Cross", type: "Certification", hours: 16, cost: 2500 },
  { id: "TRN-04", name: "Supervisory Leadership Essentials", provider: "In-house — HR", type: "Internal", hours: 12, cost: 0 },
  { id: "TRN-05", name: "Data Privacy Act Compliance", provider: "In-house — Legal", type: "Internal", hours: 4, cost: 0 },
  { id: "TRN-06", name: "Advanced Excel for Finance", provider: "SkillHub Online", type: "Online", hours: 20, cost: 3200 },
  { id: "TRN-07", name: "Consultative Selling Workshop", provider: "SalesForge Consulting", type: "External", hours: 16, cost: 9500 },
  { id: "TRN-08", name: "ISO 9001:2015 Internal Auditor", provider: "TÜV Rheinland", type: "Certification", hours: 24, cost: 12500 },
  { id: "TRN-09", name: "Cybersecurity Awareness", provider: "SkillHub Online", type: "Online", hours: 6, cost: 1500 },
];

export function courseById(id: string): TrainingCourse | undefined {
  return trainingCourses.find((c) => c.id === id);
}

export const trainingRecords: TrainingRecord[] = [
  { id: "TR-001", employeeId: emp(0).id, courseId: "TRN-04", completedDate: "2026-03-12", score: 92, certificateExpiry: null },
  { id: "TR-002", employeeId: emp(3).id, courseId: "TRN-06", completedDate: "2026-04-08", score: 88, certificateExpiry: null },
  { id: "TR-003", employeeId: emp(5).id, courseId: "TRN-06", completedDate: "2026-04-08", score: 79, certificateExpiry: null },
  { id: "TR-004", employeeId: emp(8).id, courseId: "TRN-05", completedDate: "2026-02-20", score: 95, certificateExpiry: null },
  { id: "TR-005", employeeId: emp(11).id, courseId: "TRN-07", completedDate: "2026-05-15", score: 91, certificateExpiry: null },
  { id: "TR-006", employeeId: emp(13).id, courseId: "TRN-07", completedDate: "2026-05-15", score: 74, certificateExpiry: null },
  { id: "TR-007", employeeId: emp(17).id, courseId: "TRN-09", completedDate: "2026-06-02", score: 97, certificateExpiry: "2027-06-02" },
  { id: "TR-008", employeeId: emp(19).id, courseId: "TRN-03", completedDate: "2025-08-14", score: 85, certificateExpiry: "2026-08-14" },
  { id: "TR-009", employeeId: emp(20).id, courseId: "TRN-01", completedDate: "2025-06-20", score: 90, certificateExpiry: "2026-06-20" },
  { id: "TR-010", employeeId: emp(25).id, courseId: "TRN-01", completedDate: "2026-01-19", score: 83, certificateExpiry: "2027-01-19" },
  { id: "TR-011", employeeId: emp(27).id, courseId: "TRN-08", completedDate: "2026-02-27", score: 89, certificateExpiry: "2029-02-27" },
  { id: "TR-012", employeeId: emp(30).id, courseId: "TRN-03", completedDate: "2026-05-06", score: 80, certificateExpiry: "2027-05-06" },
  { id: "TR-013", employeeId: emp(37).id, courseId: "TRN-02", completedDate: "2025-09-11", score: 87, certificateExpiry: "2026-09-11" },
  { id: "TR-014", employeeId: emp(39).id, courseId: "TRN-04", completedDate: "2026-06-24", score: 93, certificateExpiry: null },
  { id: "TR-015", employeeId: emp(42).id, courseId: "TRN-02", completedDate: "2026-03-05", score: 76, certificateExpiry: "2027-03-05" },
  { id: "TR-016", employeeId: emp(46).id, courseId: "TRN-05", completedDate: "2026-07-02", score: 84, certificateExpiry: null },
];

export const trainingHours: number = trainingRecords.reduce(
  (sum, r) => sum + (courseById(r.courseId)?.hours ?? 0),
  0,
);

export const trainingSpend: number = trainingRecords.reduce(
  (sum, r) => sum + (courseById(r.courseId)?.cost ?? 0),
  0,
);

export const averageTrainingScore: number = Math.round(
  trainingRecords.reduce((sum, r) => sum + r.score, 0) / trainingRecords.length,
);

/** Employees with at least one training record — the coverage numerator. */
export const trainedEmployees: number = new Set(
  trainingRecords.map((r) => r.employeeId),
).size;

// ---------------------------------------------------------------------------
// 201-file documents & expiry
// ---------------------------------------------------------------------------

export const employeeDocuments: EmployeeDocument[] = [
  { id: "EDOC-001", employeeId: emp(0).id, type: "Contract", name: "Employment Contract — Regular", issuedDate: "2023-02-01", expiryDate: "2026-07-05" },
  { id: "EDOC-002", employeeId: emp(0).id, type: "NBI Clearance", name: "NBI Clearance", issuedDate: "2025-08-20", expiryDate: "2026-08-20" },
  { id: "EDOC-003", employeeId: emp(2).id, type: "Medical Certificate", name: "Annual Physical Exam", issuedDate: "2025-07-30", expiryDate: "2026-07-30" },
  { id: "EDOC-004", employeeId: emp(3).id, type: "Professional Licence", name: "CPA Licence (PRC)", issuedDate: "2023-06-30", expiryDate: "2026-06-30" },
  { id: "EDOC-005", employeeId: emp(5).id, type: "NBI Clearance", name: "NBI Clearance", issuedDate: "2026-01-14", expiryDate: "2027-01-14" },
  { id: "EDOC-006", employeeId: emp(7).id, type: "Government ID", name: "PhilSys National ID", issuedDate: "2024-05-02", expiryDate: "2029-05-02" },
  { id: "EDOC-007", employeeId: emp(8).id, type: "Contract", name: "Employment Contract — Regular", issuedDate: "2024-09-01", expiryDate: "2027-09-01" },
  { id: "EDOC-008", employeeId: emp(11).id, type: "Medical Certificate", name: "Annual Physical Exam", issuedDate: "2025-06-11", expiryDate: "2026-06-11" },
  { id: "EDOC-009", employeeId: emp(13).id, type: "Contract", name: "Employment Contract — Probationary", issuedDate: "2026-02-16", expiryDate: "2026-08-16" },
  { id: "EDOC-010", employeeId: emp(16).id, type: "Professional Licence", name: "ECE Licence (PRC)", issuedDate: "2023-09-18", expiryDate: "2026-09-18" },
  { id: "EDOC-011", employeeId: emp(17).id, type: "NBI Clearance", name: "NBI Clearance", issuedDate: "2025-07-08", expiryDate: "2026-07-08" },
  { id: "EDOC-012", employeeId: emp(19).id, type: "Contract", name: "Employment Contract — Contractual", issuedDate: "2025-10-01", expiryDate: "2026-09-30" },
  { id: "EDOC-013", employeeId: emp(22).id, type: "Government ID", name: "Driver's Licence (LTO)", issuedDate: "2021-11-22", expiryDate: "2026-11-22" },
  { id: "EDOC-014", employeeId: emp(25).id, type: "Medical Certificate", name: "Pre-Employment Medical", issuedDate: "2026-01-08", expiryDate: "2027-01-08" },
  { id: "EDOC-015", employeeId: emp(27).id, type: "Professional Licence", name: "ISO 9001 Internal Auditor Cert.", issuedDate: "2026-02-27", expiryDate: "2029-02-27" },
  { id: "EDOC-016", employeeId: emp(30).id, type: "NBI Clearance", name: "NBI Clearance", issuedDate: "2025-06-25", expiryDate: "2026-06-25" },
  { id: "EDOC-017", employeeId: emp(33).id, type: "Medical Certificate", name: "Annual Physical Exam", issuedDate: "2025-08-05", expiryDate: "2026-08-05" },
  { id: "EDOC-018", employeeId: emp(37).id, type: "Government ID", name: "Driver's Licence (LTO)", issuedDate: "2021-09-10", expiryDate: "2026-09-10" },
  { id: "EDOC-019", employeeId: emp(39).id, type: "Contract", name: "Employment Contract — Regular", issuedDate: "2022-04-11", expiryDate: "2027-04-11" },
  { id: "EDOC-020", employeeId: emp(42).id, type: "Professional Licence", name: "Forklift Operator Licence", issuedDate: "2025-03-05", expiryDate: "2026-07-21" },
  { id: "EDOC-021", employeeId: emp(44).id, type: "Government ID", name: "Driver's Licence (LTO)", issuedDate: "2020-05-30", expiryDate: "2026-05-30" },
  { id: "EDOC-022", employeeId: emp(46).id, type: "NBI Clearance", name: "NBI Clearance", issuedDate: "2026-06-02", expiryDate: "2027-06-02" },
  { id: "EDOC-023", employeeId: emp(48).id, type: "Medical Certificate", name: "Annual Physical Exam", issuedDate: "2025-07-16", expiryDate: "2026-07-16" },
  { id: "EDOC-024", employeeId: emp(35).id, type: "Contract", name: "Employment Contract — Part-time", issuedDate: "2025-12-01", expiryDate: "2026-06-01" },
];

export function expiryStatus(doc: EmployeeDocument): ExpiryStatus {
  const days = daysUntil(doc.expiryDate);
  if (days < 0) return "Expired";
  if (days <= EXPIRY_WINDOW_DAYS) return "Expiring Soon";
  return "Valid";
}

/** Soonest expiry first, so the expired and the nearly-expired float to the top. */
export const documentsByUrgency: EmployeeDocument[] = [...employeeDocuments].sort(
  (a, b) => a.expiryDate.localeCompare(b.expiryDate),
);

export const expiredDocuments: EmployeeDocument[] = employeeDocuments.filter(
  (d) => expiryStatus(d) === "Expired",
);

export const expiringDocuments: EmployeeDocument[] = employeeDocuments.filter(
  (d) => expiryStatus(d) === "Expiring Soon",
);

export const validDocuments: EmployeeDocument[] = employeeDocuments.filter(
  (d) => expiryStatus(d) === "Valid",
);

// ---------------------------------------------------------------------------
// Disciplinary cases
// ---------------------------------------------------------------------------

export const disciplinaryCases: DisciplinaryCase[] = [
  { id: "DC-2026-001", employeeId: emp(23).id, offense: "Habitual tardiness — 9 incidents in June", category: "Attendance", severity: "Minor", dateFiled: "2026-07-02", nteIssued: "2026-07-03", employeeResponse: "2026-07-07", hearingDate: "2026-07-10", resolution: "Verbal Warning", status: "Closed" },
  { id: "DC-2026-002", employeeId: emp(31).id, offense: "Unauthorised absence for 3 consecutive days", category: "Attendance", severity: "Major", dateFiled: "2026-06-22", nteIssued: "2026-06-23", employeeResponse: "2026-06-27", hearingDate: "2026-07-01", resolution: "Written Warning", status: "Closed" },
  { id: "DC-2026-003", employeeId: emp(45).id, offense: "Reckless operation of company vehicle", category: "Safety", severity: "Major", dateFiled: "2026-07-06", nteIssued: "2026-07-07", employeeResponse: "2026-07-11", hearingDate: "2026-07-17", resolution: null, status: "Under Investigation" },
  { id: "DC-2026-004", employeeId: emp(29).id, offense: "Falsified daily production output log", category: "Dishonesty", severity: "Grave", dateFiled: "2026-06-30", nteIssued: "2026-07-01", employeeResponse: "2026-07-06", hearingDate: "2026-07-14", resolution: null, status: "Under Investigation" },
  { id: "DC-2026-005", employeeId: emp(12).id, offense: "Misuse of client contact list", category: "Confidentiality", severity: "Grave", dateFiled: "2026-05-18", nteIssued: "2026-05-19", employeeResponse: "2026-05-23", hearingDate: "2026-06-02", resolution: "Suspension", status: "Closed" },
  { id: "DC-2026-006", employeeId: emp(40).id, offense: "Damaged warehouse racking through negligence", category: "Negligence", severity: "Minor", dateFiled: "2026-07-10", nteIssued: "2026-07-11", employeeResponse: null, hearingDate: null, resolution: null, status: "Open" },
  { id: "DC-2026-007", employeeId: emp(6).id, offense: "Disrespectful conduct toward a supervisor", category: "Conduct", severity: "Minor", dateFiled: "2026-07-09", nteIssued: "2026-07-10", employeeResponse: null, hearingDate: "2026-07-20", resolution: null, status: "Open" },
  { id: "DC-2026-008", employeeId: emp(34).id, offense: "Theft of company tools — CCTV confirmed", category: "Dishonesty", severity: "Grave", dateFiled: "2026-04-14", nteIssued: "2026-04-15", employeeResponse: "2026-04-20", hearingDate: "2026-04-29", resolution: "Termination", status: "Closed" },
  { id: "DC-2026-009", employeeId: emp(15).id, offense: "Alleged expense report irregularity", category: "Dishonesty", severity: "Major", dateFiled: "2026-03-11", nteIssued: "2026-03-12", employeeResponse: "2026-03-16", hearingDate: "2026-03-25", resolution: "Dismissed", status: "Closed" },
  { id: "DC-2026-010", employeeId: emp(48).id, offense: "Failure to wear required PPE (2nd offence)", category: "Safety", severity: "Minor", dateFiled: "2026-07-12", nteIssued: "2026-07-13", employeeResponse: null, hearingDate: null, resolution: null, status: "Open" },
];

export const openCases: DisciplinaryCase[] = disciplinaryCases.filter(
  (c) => c.status !== "Closed",
);

export const graveCases: DisciplinaryCase[] = disciplinaryCases.filter(
  (c) => c.severity === "Grave",
);

/** Cases filed in the current month, measured against `hrAsOf`. */
const CURRENT_MONTH = hrAsOf.slice(0, 7);
export const casesThisMonth: DisciplinaryCase[] = disciplinaryCases.filter((c) =>
  c.dateFiled.startsWith(CURRENT_MONTH),
);

// ---------------------------------------------------------------------------
// Org chart — derived from the payroll employee master, not a second list
// ---------------------------------------------------------------------------

const HEAD_TITLE = /Manager|Director|Supervisor/;

/** The one company-wide head — the General Manager sits at the top. */
export const orgRootEmployee: Employee =
  employees.find((e) => e.position === "General Manager") ?? employees[0];

/** The department head — the first titled leader in the department. */
export function departmentHead(department: Department): Employee | undefined {
  const members = employees.filter(
    (e) => e.department === department && e.id !== orgRootEmployee.id,
  );
  return members.find((e) => HEAD_TITLE.test(e.position)) ?? members[0];
}

export const departments: Department[] = [
  ...new Set(employees.map((e) => e.department)),
];

/**
 * The reporting tree: General Manager → department heads (plus any other
 * Management officer) → their department's members.
 */
export function orgTree(): OrgNode {
  const heads: OrgNode[] = [];

  for (const department of departments) {
    const head = departmentHead(department);
    if (!head) continue;
    const members = employees.filter(
      (e) =>
        e.department === department &&
        e.id !== head.id &&
        e.id !== orgRootEmployee.id,
    );
    heads.push({
      employee: head,
      managerId: orgRootEmployee.id,
      reports: members.map((employee) => ({
        employee,
        managerId: head.id,
        reports: [],
      })),
    });
  }

  return { employee: orgRootEmployee, managerId: null, reports: heads };
}

/** Total people beneath a node, at any depth. */
export function subtreeSize(node: OrgNode): number {
  return node.reports.reduce((sum, r) => sum + 1 + subtreeSize(r), 0);
}

export function headcountFor(department: Department): number {
  return employees.filter((e) => e.department === department).length;
}
