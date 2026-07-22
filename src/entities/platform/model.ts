import type { ModuleKey } from "@/shared/config/modules";
import { ROLES, type Role } from "@/shared/config/roles";

/**
 * The SaaS administration domain — the tenant's people, its audit trail, and
 * its subscription paperwork. Everything a company *administers* rather than
 * *operates* lives here, which is why it isn't inside any one module's slice:
 * a user's module grants outlive their access to any single system.
 */

// ---------------------------------------------------------------------------
// Users & roles
// ---------------------------------------------------------------------------

/**
 * A role is a shared concept, not a platform-domain one — the settings registry
 * and the router guard gate on it from below `entities/`, so it is defined in
 * `shared/config/roles` and re-exported here for domain code.
 */
export type { Role };
export { ROLES };

export type UserStatus = "active" | "invited" | "suspended";

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  /** Two-letter monogram for `InitialsAvatar`. */
  initials: string;
  /** Stable avatar hue, carried over from the payroll 201 file. */
  hue: number;
  role: Role;
  status: UserStatus;
  /** ISO datetime of the account's last recorded activity. */
  lastActive: string;
  /** Gate two: the modules an admin granted this person. */
  grantedModules: ModuleKey[];
}

/** The domain owns the status vocabulary — one label/badge pair, not one per page. */
export const USER_STATUS_LABEL: Record<UserStatus, string> = {
  active: "Active",
  invited: "Invited",
  suspended: "Suspended",
};

export const USER_STATUS_BADGE_VARIANT: Record<
  UserStatus,
  "present" | "late" | "absent"
> = {
  active: "present",
  invited: "late",
  suspended: "absent",
};

export interface RoleDef {
  role: Role;
  summary: string;
  /** What this role may do, in plain language. */
  can: string[];
}

// ---------------------------------------------------------------------------
// Audit trail
// ---------------------------------------------------------------------------

export type AuditResult = "success" | "failed";

export interface AuditEvent {
  id: string;
  /** ISO datetime. Sorted newest first by `auditEvents`. */
  timestamp: string;
  actorId: string;
  actor: string;
  /** What happened, e.g. "Created payroll run". */
  action: string;
  /** Which system it happened in. `null` = an account-level event (sign-in, billing). */
  module: ModuleKey | null;
  /** The record acted upon, e.g. "PR-2026-07A". */
  target: string;
  ip: string;
  result: AuditResult;
}

/** Actions whose failure (or success) is destructive enough to read in the absent tint. */
export const DESTRUCTIVE_ACTIONS: string[] = [
  "Deleted record",
  "Revoked module",
  "Suspended user",
  "Cancelled subscription",
];

export function isDestructiveEvent(event: AuditEvent): boolean {
  return event.result === "failed" || DESTRUCTIVE_ACTIONS.includes(event.action);
}

// ---------------------------------------------------------------------------
// Billing
// ---------------------------------------------------------------------------

export type InvoiceStatus = "paid" | "due";

export interface BillingInvoice {
  /** Invoice number, e.g. "INV-2026-0071". */
  id: string;
  /** Human period, e.g. "Jun 1 – Jun 30, 2026". */
  period: string;
  /** ISO date the invoice was issued. */
  issuedOn: string;
  /** Which modules this invoice billed for. */
  modules: ModuleKey[];
  amount: number;
  status: InvoiceStatus;
}

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  paid: "Paid",
  due: "Due",
};

export const INVOICE_STATUS_BADGE_VARIANT: Record<
  InvoiceStatus,
  "present" | "late"
> = {
  paid: "present",
  due: "late",
};

export interface PaymentMethod {
  brand: string;
  /** Last four digits only — the full PAN is never in the client. */
  last4: string;
  /** MM/YY. */
  expiry: string;
  holder: string;
}
