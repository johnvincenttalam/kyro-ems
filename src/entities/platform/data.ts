/**
 * Deterministic mock dataset for the SaaS administration layer — the tenant's
 * users, its audit trail, and its billing paperwork.
 *
 * The people are drawn from the payroll workforce rather than invented: one
 * company, one people list. A platform account is an *employee who was given a
 * login*, so a name in Users & Roles is the same name that appears on a
 * payslip.
 */
import { employees } from "@/entities/payroll";
import { monthlyTotal, type ModuleKey } from "@/shared/config/modules";
import type {
  AuditEvent,
  BillingInvoice,
  PaymentMethod,
  PlatformUser,
  Role,
  RoleDef,
  UserStatus,
} from "./model";

/** Every "today" on this slice is measured against this cutoff, not the wall clock. */
export const platformAsOf = "2026-07-14";
const THIS_WEEK_FROM = "2026-07-08";

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

interface UserSeed {
  /** Index into the payroll 201 file — the employee this login belongs to. */
  employee: number;
  /** The address they actually sign in with (`mock/mock-auth.ts`). */
  email: string;
  role: Role;
  status: UserStatus;
  lastActive: string;
  grantedModules: ModuleKey[];
}

const ALL_MODULES: ModuleKey[] = [
  "payroll",
  "accounting",
  "hr",
  "fleet",
  "inventory",
];

/**
 * The roster is exactly the three accounts that can sign in — no more.
 *
 * It used to list fourteen invented logins, which made Users & Roles a lie: an
 * admin could revoke every module from "Mateo Ramos" and nothing anywhere would
 * change, because no such account exists to sign in with. Every row here is a
 * real credential on the sign-in screen, so a grant edited on this page is a
 * grant that account actually gets (see `entities/platform/grants.ts`).
 *
 * Keep this list in step with `DEMO_ACCOUNTS` in `pages/SignInPage.tsx` and
 * `DEMO_GRANTS` in `mock/mock-auth.ts` — same three emails, same three roles.
 * The names and avatars still come from the payroll 201 file: one company, one
 * people list.
 */
const USER_SEEDS: UserSeed[] = [
  { employee: 0, email: "owner@demo.com", role: "Owner", status: "active", lastActive: "2026-07-14T08:42:00", grantedModules: ALL_MODULES },
  { employee: 6, email: "hr@demo.com", role: "Manager", status: "active", lastActive: "2026-07-13T16:12:00", grantedModules: ["hr"] },
  { employee: 19, email: "staff@demo.com", role: "Member", status: "active", lastActive: "2026-07-13T13:26:00", grantedModules: [] },
];

function buildUsers(): PlatformUser[] {
  return USER_SEEDS.map((seed, i) => {
    const emp = employees[seed.employee];
    return {
      id: `USR-${String(i + 1).padStart(2, "0")}`,
      name: emp.fullName,
      email: seed.email,
      initials: emp.initials,
      hue: emp.hue,
      role: seed.role,
      status: seed.status,
      lastActive: seed.lastActive,
      grantedModules: seed.grantedModules,
    };
  });
}

/** The tenant's platform accounts. Unlimited on every plan — no per-seat fee. */
export const platformUsers: PlatformUser[] = buildUsers();

/** The seeded grants for a sign-in address — the default before any admin edit. */
export function seededGrantsFor(email: string): ModuleKey[] | undefined {
  return platformUsers.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
  )?.grantedModules;
}

export function userById(id: string): PlatformUser | undefined {
  return platformUsers.find((u) => u.id === id);
}

export function userStatusCounts(): Record<UserStatus, number> {
  const counts: Record<UserStatus, number> = { active: 0, invited: 0, suspended: 0 };
  for (const u of platformUsers) counts[u.status] += 1;
  return counts;
}

/** What each role may do — the reference card's copy, owned by the domain. */
export const roleDefs: RoleDef[] = [
  {
    role: "Owner",
    summary: "The account holder. Exactly one per company.",
    can: [
      "Subscribe to and unsubscribe from modules",
      "Manage billing and the payment method",
      "Everything an Admin can do",
    ],
  },
  {
    role: "Admin",
    summary: "Runs the tenant day to day.",
    can: [
      "Invite, suspend, and remove users",
      "Grant or revoke module access per user",
      "Read the full audit log",
    ],
  },
  {
    role: "Manager",
    summary: "Approves work inside the modules they're granted.",
    can: [
      "Approve payroll runs, leave, requisitions, job orders",
      "See their team's records across granted modules",
      "Cannot change billing or user grants",
    ],
  },
  {
    role: "Member",
    summary: "Does the work; sees only what they're granted.",
    can: [
      "Create and edit records in granted modules",
      "File their own requests and read their own payslips",
      "Cannot approve, invite, or change a subscription",
    ],
  },
];

// ---------------------------------------------------------------------------
// Billing
// ---------------------------------------------------------------------------

/** The proposal bills monthly, on a 12-month minimum term. */
export const BILLING_CYCLE = "Monthly";
export const NEXT_BILLING_DATE = "2026-08-01";
export const TERM_MONTHS = 12;
export const TERM_STARTED_ON = "2026-01-01";
export const TERM_ENDS_ON = "2026-12-31";
/** Months already served on the minimum term, as of `platformAsOf`. */
export const TERM_MONTHS_SERVED = 7;

/** How long the audit trail is kept before it rolls off. */
export const AUDIT_RETENTION_MONTHS = 24;

export const paymentMethod: PaymentMethod = {
  brand: "Visa",
  last4: "4821",
  expiry: "09/28",
  holder: "Acme Corporation",
};

const BILLED_MODULES: ModuleKey[] = ["payroll", "accounting", "hr", "fleet"];
const EARLY_MODULES: ModuleKey[] = ["payroll", "accounting", "hr"];

export const invoices: BillingInvoice[] = [
  { id: "INV-2026-0071", period: "Jul 1 – Jul 31, 2026", issuedOn: "2026-07-01", modules: BILLED_MODULES, amount: monthlyTotal(BILLED_MODULES), status: "due" },
  { id: "INV-2026-0064", period: "Jun 1 – Jun 30, 2026", issuedOn: "2026-06-01", modules: BILLED_MODULES, amount: monthlyTotal(BILLED_MODULES), status: "paid" },
  { id: "INV-2026-0057", period: "May 1 – May 31, 2026", issuedOn: "2026-05-01", modules: BILLED_MODULES, amount: monthlyTotal(BILLED_MODULES), status: "paid" },
  { id: "INV-2026-0049", period: "Apr 1 – Apr 30, 2026", issuedOn: "2026-04-01", modules: EARLY_MODULES, amount: monthlyTotal(EARLY_MODULES), status: "paid" },
  { id: "INV-2026-0041", period: "Mar 1 – Mar 31, 2026", issuedOn: "2026-03-01", modules: EARLY_MODULES, amount: monthlyTotal(EARLY_MODULES), status: "paid" },
  { id: "INV-2026-0033", period: "Feb 1 – Feb 28, 2026", issuedOn: "2026-02-01", modules: EARLY_MODULES, amount: monthlyTotal(EARLY_MODULES), status: "paid" },
  { id: "INV-2026-0025", period: "Jan 1 – Jan 31, 2026", issuedOn: "2026-01-01", modules: EARLY_MODULES, amount: monthlyTotal(EARLY_MODULES), status: "paid" },
];

export function invoicesTotalPaid(): number {
  return invoices
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + i.amount, 0);
}

// ---------------------------------------------------------------------------
// Audit trail
// ---------------------------------------------------------------------------

interface EventSeed {
  /** Index into `platformUsers`. */
  actor: number;
  timestamp: string;
  action: string;
  module: ModuleKey | null;
  target: string;
  ip: string;
  result: AuditEvent["result"];
}

/**
 * Actors are indices into `platformUsers` — 0 Owner, 1 HR officer, 2 Staff.
 *
 * Each event is attributed to an account that could plausibly have performed
 * it under its own grants: only the Owner touches billing, users, and the four
 * operational systems; the HR officer acts inside Human Resource; the Staff
 * account only reads its own records — and fails to sign in, which is what a
 * locked-out user looks like in a real trail.
 */
const EVENT_SEEDS: EventSeed[] = [
  { actor: 0, timestamp: "2026-07-14T08:42:11", action: "Signed in", module: null, target: "Web session", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-14T08:39:02", action: "Granted module", module: null, target: "USR-02 · Human Resource", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-14T08:31:47", action: "Created payroll run", module: "payroll", target: "PR-2026-07A", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-14T08:22:05", action: "Posted journal entry", module: "accounting", target: "JE-2026-0412", ip: "112.198.44.17", result: "success" },
  { actor: 2, timestamp: "2026-07-14T08:14:39", action: "Signed in", module: null, target: "Web session", ip: "180.190.12.4", result: "failed" },
  { actor: 2, timestamp: "2026-07-14T08:13:58", action: "Signed in", module: null, target: "Web session", ip: "180.190.12.4", result: "failed" },
  { actor: 1, timestamp: "2026-07-14T08:11:20", action: "Signed in", module: null, target: "Web session", ip: "112.198.44.41", result: "success" },
  { actor: 0, timestamp: "2026-07-14T07:59:44", action: "Closed job order", module: "fleet", target: "WO-1002", ip: "112.198.44.17", result: "success" },
  { actor: 1, timestamp: "2026-07-13T18:04:33", action: "Updated 201 file", module: "hr", target: "EMP-12", ip: "112.198.44.41", result: "success" },
  { actor: 0, timestamp: "2026-07-13T17:31:26", action: "Generated bank file", module: "payroll", target: "BF-2026-07A-BDO", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-13T17:12:09", action: "Exported report", module: "accounting", target: "Trial Balance · Jun 2026", ip: "112.198.44.17", result: "success" },
  { actor: 1, timestamp: "2026-07-13T16:12:51", action: "Approved leave", module: "hr", target: "LV-1041", ip: "112.198.44.41", result: "success" },
  { actor: 1, timestamp: "2026-07-13T16:03:18", action: "Updated 201 file", module: "hr", target: "EMP-07", ip: "112.198.44.41", result: "success" },
  { actor: 2, timestamp: "2026-07-13T14:47:02", action: "Filed leave request", module: "hr", target: "LV-1042", ip: "112.198.44.58", result: "success" },
  { actor: 0, timestamp: "2026-07-13T13:26:44", action: "Adjusted stock", module: "inventory", target: "SKU-2210 · −12 pcs", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-13T13:19:37", action: "Deleted record", module: "inventory", target: "MOV-2026-0904", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-13T11:48:15", action: "Approved payroll run", module: "payroll", target: "PR-2026-06B", ip: "112.198.44.17", result: "success" },
  { actor: 1, timestamp: "2026-07-13T10:12:06", action: "Signed in", module: null, target: "Web session", ip: "175.176.20.9", result: "failed" },
  { actor: 0, timestamp: "2026-07-13T09:41:52", action: "Changed subscription", module: null, target: "Fleet Maintenance · added", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-13T09:38:14", action: "Updated payment method", module: null, target: "Visa •••• 4821", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-13T09:05:31", action: "Recorded payment", module: "accounting", target: "AR-2026-0233", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-12T17:22:47", action: "Created purchase requisition", module: "inventory", target: "PR-2026-0451", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-12T15:37:18", action: "Filed BIR return", module: "accounting", target: "BIR 1601-C · Jun 2026", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-12T14:50:41", action: "Revoked module", module: null, target: "USR-03 · Payroll", ip: "112.198.44.17", result: "success" },
  { actor: 2, timestamp: "2026-07-12T11:20:55", action: "Signed in", module: null, target: "Web session", ip: "112.198.44.58", result: "success" },
  { actor: 0, timestamp: "2026-07-12T10:14:22", action: "Uploaded DTR", module: "payroll", target: "DTR · Jul 1–15, 2026", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-11T16:44:09", action: "Invited user", module: null, target: "USR-03", ip: "112.198.44.17", result: "success" },
  { actor: 2, timestamp: "2026-07-11T09:03:36", action: "Accepted invitation", module: null, target: "USR-03", ip: "112.198.44.58", result: "success" },
  { actor: 0, timestamp: "2026-07-11T08:47:12", action: "Received goods", module: "inventory", target: "GRN-2026-0177", ip: "112.198.44.17", result: "success" },
  { actor: 2, timestamp: "2026-07-10T15:28:50", action: "Downloaded payslip", module: "payroll", target: "PS-2026-06B-EMP-18", ip: "112.198.44.58", result: "success" },
  { actor: 2, timestamp: "2026-07-10T08:30:19", action: "Signed in", module: null, target: "Web session", ip: "203.177.55.6", result: "failed" },
  { actor: 0, timestamp: "2026-07-10T08:05:44", action: "Renewed registration", module: "fleet", target: "VEH-08 · LTO OR/CR", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-09T17:19:27", action: "Reconciled bank account", module: "accounting", target: "BDO · 0012-3456-78", ip: "112.198.44.17", result: "success" },
  { actor: 0, timestamp: "2026-07-09T13:02:58", action: "Released payslips", module: "payroll", target: "PR-2026-06B · 50 payslips", ip: "112.198.44.17", result: "success" },
  { actor: 1, timestamp: "2026-07-08T16:11:33", action: "Started onboarding", module: "hr", target: "EMP-49", ip: "112.198.44.41", result: "success" },
  { actor: 0, timestamp: "2026-07-08T09:22:47", action: "Exported audit log", module: null, target: "Jun 2026 · CSV", ip: "112.198.44.17", result: "success" },
];

function buildAuditEvents(): AuditEvent[] {
  return EVENT_SEEDS.map((seed, i) => {
    const actor = platformUsers[seed.actor];
    return {
      id: `EVT-${String(EVENT_SEEDS.length - i).padStart(4, "0")}`,
      timestamp: seed.timestamp,
      actorId: actor.id,
      actor: actor.name,
      action: seed.action,
      module: seed.module,
      target: seed.target,
      ip: seed.ip,
      result: seed.result,
    };
  }).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/** The audit trail, newest first. */
export const auditEvents: AuditEvent[] = buildAuditEvents();

/** Every distinct action type in the trail, for the action filter. */
export function auditActions(): string[] {
  return [...new Set(auditEvents.map((e) => e.action))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/** Every distinct actor in the trail, for the actor filter. */
export function auditActors(): string[] {
  return [...new Set(auditEvents.map((e) => e.actor))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/** Events recorded on the cutoff day. */
export function eventsToday(): number {
  return auditEvents.filter((e) => e.timestamp.startsWith(platformAsOf)).length;
}

/** Failed sign-in attempts across the whole retained trail. */
export function failedSignIns(): number {
  return auditEvents.filter((e) => e.action === "Signed in" && e.result === "failed")
    .length;
}

/**
 * Events this week that changed a record — a sign-in or an export reads the
 * system, it doesn't mutate it, so counting those would inflate the number the
 * auditor actually cares about.
 */
const READ_ONLY_ACTIONS = new Set([
  "Signed in",
  "Exported report",
  "Exported audit log",
  "Downloaded payslip",
]);

export function recordsChangedThisWeek(): number {
  return auditEvents.filter(
    (e) =>
      e.result === "success" &&
      !READ_ONLY_ACTIONS.has(e.action) &&
      e.timestamp.slice(0, 10) >= THIS_WEEK_FROM,
  ).length;
}
