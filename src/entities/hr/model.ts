/**
 * Human Resource domain model — recruitment, onboarding/exit, leave balances,
 * appraisals, training, 201-file documents, and disciplinary cases.
 *
 * The employee master lives in `entities/payroll` — every record here
 * references an existing `Employee.id`. There is exactly one people list.
 */
import type { Department, Employee, LeaveType } from "@/entities/payroll";

// ---------------------------------------------------------------------------
// Recruitment
// ---------------------------------------------------------------------------

export type RequisitionStatus = "Open" | "On Hold" | "Filled" | "Closed";

export interface JobRequisition {
  id: string;
  position: string;
  department: Department;
  headcount: number;
  filled: number;
  hiringManagerId: string; // Employee.id
  status: RequisitionStatus;
  openedDate: string; // ISO date
  targetDate: string; // ISO date
}

export type ApplicantStage =
  | "Applied"
  | "Screening"
  | "Interview"
  | "Offer"
  | "Hired"
  | "Rejected";

/** Pipeline order — the columns of the funnel, terminal stages last. */
export const APPLICANT_STAGES: readonly ApplicantStage[] = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
] as const;

/** The domain owns the stage vocabulary — one badge pair, not one per page. */
export const APPLICANT_STAGE_BADGE: Record<
  ApplicantStage,
  "secondary" | "outline" | "late" | "present" | "absent"
> = {
  Applied: "secondary",
  Screening: "outline",
  Interview: "late",
  Offer: "late",
  Hired: "present",
  Rejected: "absent",
};

export const REQUISITION_BADGE: Record<
  RequisitionStatus,
  "secondary" | "outline" | "late" | "present"
> = {
  Open: "late",
  "On Hold": "secondary",
  Filled: "present",
  Closed: "outline",
};

export type ApplicantSource =
  | "Referral"
  | "Job Board"
  | "Walk-in"
  | "LinkedIn"
  | "University";

export interface Applicant {
  id: string;
  name: string;
  initials: string;
  hue: number;
  requisitionId: string;
  position: string;
  source: ApplicantSource;
  stage: ApplicantStage;
  appliedDate: string; // ISO date
  rating: number; // 1–5
}

// ---------------------------------------------------------------------------
// Onboarding & exit
// ---------------------------------------------------------------------------

export interface ChecklistItem {
  label: string;
  done: boolean;
}

export interface OnboardingTask {
  id: string;
  employeeId: string;
  startDate: string; // ISO date — first day
  buddyId: string; // Employee.id of the assigned buddy
  items: ChecklistItem[];
}

export type ExitStatus = "In Progress" | "Cleared" | "Overdue";

export interface ExitClearance {
  id: string;
  employeeId: string;
  lastDay: string; // ISO date
  reason: string;
  exitInterview: boolean;
  items: ChecklistItem[];
  status: ExitStatus;
}

export const EXIT_BADGE: Record<ExitStatus, "late" | "present" | "absent"> = {
  "In Progress": "late",
  Cleared: "present",
  Overdue: "absent",
};

// ---------------------------------------------------------------------------
// Leave balances (the request/type/status vocabulary lives in entities/payroll)
// ---------------------------------------------------------------------------

export interface LeaveBalance {
  employeeId: string;
  type: LeaveType;
  entitlement: number; // days per year
  used: number; // days consumed
}

/** Annual entitlement per leave type — company policy, in days. */
export const LEAVE_ENTITLEMENT: Record<LeaveType, number> = {
  Vacation: 15,
  Sick: 15,
  Emergency: 5,
  "Maternity/Paternity": 105,
};

export function remainingDays(balance: LeaveBalance): number {
  return Math.max(balance.entitlement - balance.used, 0);
}

// ---------------------------------------------------------------------------
// Performance
// ---------------------------------------------------------------------------

export interface KpiScore {
  name: string;
  weight: number; // 0–1, sums to 1 per appraisal
  target: number;
  actual: number;
  unit: string; // "%", "days", "₱K", …
}

export type AppraisalStatus = "Draft" | "In Review" | "Finalized";

export interface Appraisal {
  id: string;
  employeeId: string;
  cycleId: string;
  period: string; // e.g. "H1 2026"
  reviewerId: string; // Employee.id
  kpis: KpiScore[];
  rating: number; // 1–5 overall
  status: AppraisalStatus;
  nextReviewDate: string; // ISO date
}

export interface AppraisalCycle {
  id: string;
  name: string;
  period: string;
  dueDate: string; // ISO date
  status: "Open" | "Closed";
}

export const APPRAISAL_BADGE: Record<
  AppraisalStatus,
  "secondary" | "late" | "present"
> = {
  Draft: "secondary",
  "In Review": "late",
  Finalized: "present",
};

export type RatingLabel =
  | "Outstanding"
  | "Exceeds"
  | "Meets"
  | "Needs Improvement";

export function ratingLabel(rating: number): RatingLabel {
  if (rating >= 4.5) return "Outstanding";
  if (rating >= 3.5) return "Exceeds";
  if (rating >= 2.5) return "Meets";
  return "Needs Improvement";
}

export const RATING_BADGE: Record<RatingLabel, "present" | "late" | "absent"> = {
  Outstanding: "present",
  Exceeds: "present",
  Meets: "late",
  "Needs Improvement": "absent",
};

/** Weighted attainment across an appraisal's KPIs, as a percentage. */
export function weightedAttainment(appraisal: Appraisal): number {
  const total = appraisal.kpis.reduce(
    (sum, k) => sum + k.weight * Math.min(k.actual / k.target, 1.3),
    0,
  );
  return Math.round(total * 100);
}

// ---------------------------------------------------------------------------
// Training
// ---------------------------------------------------------------------------

export type TrainingType =
  | "Internal"
  | "External"
  | "Online"
  | "Certification";

export interface TrainingCourse {
  id: string;
  name: string;
  provider: string;
  type: TrainingType;
  hours: number;
  cost: number; // peso per seat
}

export interface TrainingRecord {
  id: string;
  employeeId: string;
  courseId: string;
  completedDate: string; // ISO date
  score: number; // 0–100
  certificateExpiry: string | null; // ISO date, null when the course never expires
}

// ---------------------------------------------------------------------------
// 201-file documents & expiry
// ---------------------------------------------------------------------------

export type HrDocumentType =
  | "Contract"
  | "NBI Clearance"
  | "Medical Certificate"
  | "Professional Licence"
  | "Government ID";

export interface EmployeeDocument {
  id: string;
  employeeId: string;
  type: HrDocumentType;
  name: string;
  issuedDate: string; // ISO date
  expiryDate: string; // ISO date
}

export type ExpiryStatus = "Valid" | "Expiring Soon" | "Expired";

export const EXPIRY_BADGE: Record<ExpiryStatus, "present" | "late" | "absent"> = {
  Valid: "present",
  "Expiring Soon": "late",
  Expired: "absent",
};

/** Anything inside this window is on the renewal chase list. */
export const EXPIRY_WINDOW_DAYS = 60;

// ---------------------------------------------------------------------------
// Disciplinary cases
// ---------------------------------------------------------------------------

export type CaseSeverity = "Minor" | "Major" | "Grave";

export type CaseResolution =
  | "Verbal Warning"
  | "Written Warning"
  | "Suspension"
  | "Termination"
  | "Dismissed";

export type CaseStatus = "Open" | "Under Investigation" | "Closed";

export interface DisciplinaryCase {
  id: string;
  employeeId: string;
  offense: string;
  category: string;
  severity: CaseSeverity;
  dateFiled: string; // ISO date
  nteIssued: string; // ISO date — notice to explain
  employeeResponse: string | null; // ISO date the written response landed
  hearingDate: string | null; // ISO date
  resolution: CaseResolution | null;
  status: CaseStatus;
}

export const SEVERITY_BADGE: Record<CaseSeverity, "secondary" | "late" | "absent"> = {
  Minor: "secondary",
  Major: "late",
  Grave: "absent",
};

export const CASE_BADGE: Record<CaseStatus, "absent" | "late" | "present"> = {
  Open: "absent",
  "Under Investigation": "late",
  Closed: "present",
};

// ---------------------------------------------------------------------------
// Org chart
// ---------------------------------------------------------------------------

export interface OrgNode {
  employee: Employee;
  /** The employee this node reports to — null only for the org root. */
  managerId: string | null;
  reports: OrgNode[];
}
