import {
  ArrowLeftRight,
  BadgeCheck,
  Banknote,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  CalendarClock,
  CalendarOff,
  ClipboardList,
  Coins,
  Contact,
  CreditCard,
  FileBarChart,
  FileSpreadsheet,
  FileText,
  Files,
  Fingerprint,
  FolderKanban,
  Fuel,
  Gavel,
  Gift,
  GraduationCap,
  HandCoins,
  Landmark,
  LayoutDashboard,
  Network,
  Package,
  PackageCheck,
  Receipt,
  Route,
  Scale,
  ShieldAlert,
  ShoppingCart,
  Target,
  Truck,
  UserCircle,
  UserPlus,
  UserRound,
  UserSearch,
  Users,
  Wallet,
  Warehouse,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/**
 * The five systems sold by the EMS proposal, at ₱8,000/module/month.
 *
 * This registry is deliberately a 1:1 mirror of the proposal's "Module
 * Features" section — every bullet a client pays for is a nav item they can
 * click, and nothing is in the sidebar that isn't on the price list. When the
 * two drift, the proposal wins: it is the thing the client signed.
 *
 * Earlier revisions shipped eight modules, splitting Time & Projects, Employee
 * Self-Service, and Smart Document Management out as systems of their own. The
 * proposal sells none of those separately — it folds DTR/biometrics into
 * Payroll and self-service + leave into Human Resource — so they were merged
 * back into their paying parent rather than sold as phantom SKUs.
 */
export type ModuleKey =
  | "payroll"
  | "accounting"
  | "hr"
  | "fleet"
  | "inventory";

export type FeatureKey =
  // 1. Payroll — ₱8,000/month
  | "payroll.dashboard"
  | "payroll.employees"
  | "payroll.projects"
  | "payroll.salary"
  | "payroll.dtr"
  | "payroll.runs"
  | "payroll.payslips"
  | "payroll.loans"
  | "payroll.final"
  | "payroll.compliance"
  | "payroll.bankfiles"
  | "payroll.reports"
  // 2. Accounting — ₱8,000/month
  | "accounting.dashboard"
  | "accounting.accounts"
  | "accounting.journal"
  | "accounting.invoices"
  | "accounting.receivables"
  | "accounting.payables"
  | "accounting.expenses"
  | "accounting.reconciliation"
  | "accounting.statements"
  | "accounting.bir"
  | "accounting.budgets"
  | "accounting.reports"
  // 3. Human Resource — ₱8,000/month
  | "hr.dashboard"
  | "hr.employees"
  | "hr.recruitment"
  | "hr.onboarding"
  | "hr.leave"
  | "hr.performance"
  | "hr.training"
  | "hr.orgchart"
  | "hr.documents"
  | "hr.cases"
  | "hr.selfservice"
  | "hr.company"
  | "hr.reports"
  // 4. Fleet Maintenance — ₱8,000/month
  | "fleet.dashboard"
  | "fleet.vehicles"
  | "fleet.drivers"
  | "fleet.maintenance"
  | "fleet.workorders"
  | "fleet.fuel"
  | "fleet.trips"
  | "fleet.renewals"
  | "fleet.reports"
  // 5. Inventory & Purchasing — ₱8,000/month
  | "inventory.dashboard"
  | "inventory.items"
  | "inventory.warehouses"
  | "inventory.movements"
  | "inventory.requests"
  | "inventory.orders"
  | "inventory.grn"
  | "inventory.suppliers"
  | "inventory.reports";

export interface ModuleNavItem {
  feature: FeatureKey;
  label: string;
  /** Relative to `/m/:moduleKey`. */
  path: string;
  icon: LucideIcon;
}

export interface ModuleDef {
  key: ModuleKey;
  name: string;
  description: string;
  icon: LucideIcon;
  /** What this module costs per month, in pesos. Every module is priced the same. */
  price: number;
  /**
   * The module's identity, as hue + saturation only — no lightness. Lightness
   * lives in CSS (`--accent-l` for glyphs and rails, `--accent-ink-l` for text
   * on a surface) so it can differ per theme, which a baked colour never could.
   * This codebase carries no `dark:` variants; it inverts by swapping tokens,
   * and this follows suit.
   *
   * The hue is deliberately used sparingly — an icon chip, the rail on the
   * active nav row, the page eyebrow. It no longer fills the primary button or
   * a hero band: when everything important is coloured, the colour stops being
   * a signal and becomes wallpaper.
   */
  hue: number;
  /** Saturation percentage for the hue above. */
  sat: number;
  /** Which nav item to land on when the module is opened. */
  defaultPath: string;
  nav: ModuleNavItem[];
}

/** Every module is ₱8,000/month — the proposal prices them identically. */
export const MODULE_PRICE = 8000;

/** All five modules together. The proposal's "COMPLETE EMS" line. */
export const COMPLETE_EMS_PRICE = 40000;

export const modules: ModuleDef[] = [
  /**
   * Payroll and Human Resource BOTH carry an "Employees" nav item, and that is
   * deliberate — do not "de-duplicate" it.
   *
   * The two modules are sold separately. A client who buys Payroll alone is
   * paying for "Employee database and salary setup" (the proposal's first
   * Payroll bullet), so the employee database has to be reachable without HR;
   * otherwise every other Payroll page — salary setup, DTR, payslips — keys off
   * employees the client has no way to create. That was a real hole: the only
   * "Add Employee" button in the app sat behind `hr.employees`.
   *
   * Both items render the same `EmployeesPage` over the same single employee
   * record in `entities/payroll` — one master list, two doors. HR is not a
   * second roster; it is the deeper file on the same people (201 documents,
   * cases, appraisals). That is exactly what the proposal means by "one
   * employee record — HR, payroll, and accounting always in sync".
   */
  {
    key: "payroll",
    name: "Payroll Management",
    description: "Salary computation, DTR, government compliance, payslips.",
    icon: Wallet,
    price: MODULE_PRICE,
    hue: 224,
    sat: 62,
    defaultPath: "dashboard",
    nav: [
      { feature: "payroll.dashboard", label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
      { feature: "payroll.employees", label: "Employees", path: "employees", icon: Users },
      { feature: "payroll.projects", label: "Projects", path: "projects", icon: FolderKanban },
      { feature: "payroll.salary", label: "Salary Setup", path: "salary", icon: Coins },
      { feature: "payroll.dtr", label: "DTR & Biometrics", path: "dtr", icon: Fingerprint },
      { feature: "payroll.runs", label: "Payroll Processing", path: "runs", icon: Wallet },
      { feature: "payroll.payslips", label: "Payslips", path: "payslips", icon: Receipt },
      { feature: "payroll.loans", label: "Loans & Advances", path: "loans", icon: Banknote },
      { feature: "payroll.final", label: "13th Month & Final Pay", path: "final-pay", icon: Gift },
      { feature: "payroll.compliance", label: "Gov't Compliance", path: "compliance", icon: Landmark },
      { feature: "payroll.bankfiles", label: "Bank Files", path: "bank-files", icon: FileSpreadsheet },
      { feature: "payroll.reports", label: "Reports", path: "reports", icon: BarChart3 },
    ],
  },
  {
    key: "accounting",
    name: "Accounting Management",
    description: "General ledger, AP/AR, invoicing, financial statements.",
    icon: Calculator,
    price: MODULE_PRICE,
    hue: 158,
    sat: 52,
    defaultPath: "dashboard",
    nav: [
      { feature: "accounting.dashboard", label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
      { feature: "accounting.accounts", label: "Chart of Accounts", path: "accounts", icon: BookOpen },
      { feature: "accounting.journal", label: "Journal Entries", path: "journal", icon: FileText },
      { feature: "accounting.invoices", label: "Sales & Invoicing", path: "invoices", icon: Receipt },
      { feature: "accounting.receivables", label: "Receivables (AR)", path: "receivables", icon: HandCoins },
      { feature: "accounting.payables", label: "Payables (AP)", path: "payables", icon: CreditCard },
      { feature: "accounting.expenses", label: "Expenses & Disbursements", path: "expenses", icon: Wallet },
      { feature: "accounting.reconciliation", label: "Bank Reconciliation", path: "reconciliation", icon: Scale },
      { feature: "accounting.statements", label: "Financial Statements", path: "statements", icon: FileBarChart },
      { feature: "accounting.bir", label: "BIR Compliance", path: "bir", icon: BadgeCheck },
      { feature: "accounting.budgets", label: "Budgeting", path: "budgets", icon: Target },
      { feature: "accounting.reports", label: "Reports", path: "reports", icon: BarChart3 },
    ],
  },
  {
    key: "hr",
    name: "Human Resource Management",
    description: "201 files, recruitment, leave, performance, self-service.",
    icon: Users,
    price: MODULE_PRICE,
    hue: 265,
    sat: 52,
    defaultPath: "dashboard",
    nav: [
      { feature: "hr.dashboard", label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
      { feature: "hr.employees", label: "Employees", path: "employees", icon: Users },
      { feature: "hr.recruitment", label: "Recruitment", path: "recruitment", icon: UserSearch },
      { feature: "hr.onboarding", label: "Onboarding & Exit", path: "onboarding", icon: UserPlus },
      { feature: "hr.leave", label: "Leave Management", path: "leave", icon: CalendarOff },
      { feature: "hr.performance", label: "Performance", path: "performance", icon: Target },
      { feature: "hr.training", label: "Training", path: "training", icon: GraduationCap },
      { feature: "hr.orgchart", label: "Org Chart", path: "org-chart", icon: Network },
      { feature: "hr.documents", label: "Documents & Expiry", path: "documents", icon: Files },
      { feature: "hr.cases", label: "Disciplinary Cases", path: "cases", icon: Gavel },
      { feature: "hr.selfservice", label: "Employee Self-Service", path: "self-service", icon: UserCircle },
      { feature: "hr.company", label: "Company Profile", path: "company", icon: Building2 },
      { feature: "hr.reports", label: "Reports", path: "reports", icon: BarChart3 },
    ],
  },
  {
    key: "fleet",
    name: "Fleet Management",
    description: "Vehicle registry, preventive maintenance, fuel, job orders.",
    icon: Truck,
    price: MODULE_PRICE,
    hue: 20,
    sat: 75,
    defaultPath: "dashboard",
    nav: [
      { feature: "fleet.dashboard", label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
      { feature: "fleet.vehicles", label: "Vehicles", path: "vehicles", icon: Truck },
      { feature: "fleet.drivers", label: "Drivers", path: "drivers", icon: UserRound },
      { feature: "fleet.maintenance", label: "Preventive Maintenance", path: "maintenance", icon: CalendarClock },
      { feature: "fleet.workorders", label: "Job Orders", path: "workorders", icon: Wrench },
      { feature: "fleet.fuel", label: "Fuel Monitoring", path: "fuel", icon: Fuel },
      { feature: "fleet.trips", label: "Trip Logs", path: "trips", icon: Route },
      { feature: "fleet.renewals", label: "Renewals & Alerts", path: "renewals", icon: ShieldAlert },
      { feature: "fleet.reports", label: "Reports", path: "reports", icon: BarChart3 },
    ],
  },
  {
    key: "inventory",
    name: "Inventory & Purchasing",
    description: "Stock control, purchase orders, suppliers, warehousing.",
    icon: Package,
    price: MODULE_PRICE,
    hue: 45,
    sat: 78,
    defaultPath: "dashboard",
    nav: [
      { feature: "inventory.dashboard", label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
      { feature: "inventory.items", label: "Items / SKUs", path: "items", icon: Package },
      { feature: "inventory.warehouses", label: "Warehouses", path: "warehouses", icon: Warehouse },
      { feature: "inventory.movements", label: "Stock Movements", path: "movements", icon: ArrowLeftRight },
      { feature: "inventory.requests", label: "Purchase Requisitions", path: "requests", icon: ClipboardList },
      { feature: "inventory.orders", label: "Purchase Orders", path: "orders", icon: ShoppingCart },
      { feature: "inventory.grn", label: "Goods Receipt", path: "grn", icon: PackageCheck },
      { feature: "inventory.suppliers", label: "Suppliers", path: "suppliers", icon: Contact },
      { feature: "inventory.reports", label: "Reports", path: "reports", icon: BarChart3 },
    ],
  },
];

export function getModule(key: string): ModuleDef | undefined {
  return modules.find((m) => m.key === key);
}

export function modulePath(key: ModuleKey, path?: string): string {
  return path ? `/m/${key}/${path}` : `/m/${key}`;
}

/** The active module for a `/m/<key>/...` pathname. Undefined anywhere else. */
export function moduleKeyFromPath(pathname: string): ModuleKey | undefined {
  const [prefix, key] = pathname.split("/").filter(Boolean);
  if (prefix !== "m" || !key) return undefined;
  return getModule(key)?.key;
}

/** Every feature key belonging to a module — what a subscription to it buys. */
export function featuresOf(key: ModuleKey): FeatureKey[] {
  return getModule(key)?.nav.map((n) => n.feature) ?? [];
}

/**
 * What a set of subscribed modules costs per month. All five together are
 * priced as the proposal's "COMPLETE EMS" bundle, not 5 × ₱8,000 — those
 * happen to be the same number today, but the bundle is the line the client
 * signs, so it gets its own constant rather than being re-derived by luck.
 */
export function monthlyTotal(subscribed: ModuleKey[]): number {
  const count = new Set(subscribed).size;
  if (count === modules.length) return COMPLETE_EMS_PRICE;
  return count * MODULE_PRICE;
}
