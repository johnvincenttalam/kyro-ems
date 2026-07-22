import type { ReactElement } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Banknote,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  Calculator,
  ClipboardList,
  Coins,
  Contact,
  FileText,
  Fuel,
  Landmark,
  Package,
  Receipt,
  Route,
  ShoppingCart,
  Truck,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { StatCard } from "@/shared/ui/StatCard";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Button, buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  modulePath,
  moduleKeyFromPath,
  type FeatureKey,
  type ModuleKey,
} from "@/shared/config/modules";
import { useCurrentCompany } from "@/entities/company";
import { isFeatureSubscribed } from "@/entities/subscription";
import {
  currentRun,
  employees,
  headcountByDepartment,
  loans,
  payrollHistory,
  payrollTrend,
  runTotals,
} from "@/entities/payroll";
import {
  accountTypeBreakdown,
  booksAsOf,
  cashBalance,
  journalEntries,
  netIncome,
  overdueInvoices,
  totalReceivable,
} from "@/entities/accounting";
import {
  distanceThisMonth,
  fleetAsOf,
  fleetStatusCounts,
  fuelCostThisMonth,
  litresThisMonth,
  openWorkOrders,
  overdueWorkOrders,
  vehicleLabel,
  vehicles,
  WORK_ORDER_BADGE_VARIANT,
  WORK_ORDER_STATUS_LABEL,
  workOrders,
} from "@/entities/fleet";
import {
  inventoryAsOf,
  items,
  lowStockItems,
  movementsThisMonth,
  pendingRequests,
  stockValue,
  stockValueByCategory,
} from "@/entities/inventory";
import { peso, pesoK } from "@/shared/lib/currency";

/**
 * A quick-link row. `to` must already be a full `/m/<key>/...` path — build it
 * with modulePath(). `feature` gates the row the same way the sidebar and
 * command palette gate their own entries: a link to a feature the company
 * hasn't subscribed to would just land on a denial page, so it's filtered out
 * instead of offered.
 */
interface QuickLink {
  label: string;
  to: string;
  icon: LucideIcon;
  feature: FeatureKey;
}

function QuickLinks({ title, items }: { title: string; items: QuickLink[] }) {
  const company = useCurrentCompany();
  const visible = items.filter((item) => isFeatureSubscribed(company, item.feature));
  if (visible.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {visible.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-foreground transition-colors",
                "hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span className="flex-1">{item.label}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}

/**
 * A `Record<ModuleKey, …>` rather than a `switch`/`default: null` — adding a
 * 6th `ModuleKey` in `shared/config/modules.ts` without adding its dashboard
 * here is a compile error, not a blank screen under a working sidebar.
 */
const moduleDashboards: Record<ModuleKey, () => ReactElement> = {
  payroll: PayrollDashboard,
  accounting: AccountingDashboard,
  hr: HrDashboard,
  fleet: FleetDashboard,
  inventory: InventoryDashboard,
};

export default function DashboardPage() {
  useDocumentTitle("Dashboard");
  const { pathname } = useLocation();
  const moduleKey = moduleKeyFromPath(pathname);

  // Routes are static per module (no `:moduleKey` param); outside `/m/<key>/`
  // there's nothing module-specific to show, so render nothing rather than
  // guessing or crashing.
  if (!moduleKey) return null;
  const Dashboard = moduleDashboards[moduleKey];
  return <Dashboard />;
}

// ---------------------------------------------------------------------------
// Payroll — cost, current run, and the loan portfolio it administers.
// ---------------------------------------------------------------------------

function PayrollDashboard() {
  const company = useCurrentCompany();
  const canRunPayroll = isFeatureSubscribed(company, "payroll.runs");
  const totals = runTotals(currentRun);
  const trendMax = Math.max(...payrollTrend.map((t) => t.amount));
  const activeLoans = loans.filter((l) => l.status === "Active");
  const activeLoanBalance = activeLoans.reduce((sum, l) => sum + l.balance, 0);

  return (
    <>
      <PageHero
        eyebrow="Payroll Overview"
        title="Good morning, Admin."
        description="Here's what's happening with your payroll for the July 1–15 cutoff."
        aside={
          canRunPayroll ? (
            <Link
              to={modulePath("payroll", "runs")}
              className={buttonVariants()}
            >
              <Wallet className="h-4 w-4" aria-hidden />
              Run payroll
            </Link>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Employees"
          value={String(employees.length)}
          icon={Users}
          tone="primary"
          hint={`Across ${headcountByDepartment().length} departments`}
        />
        <StatCard
          label="Net Payroll (this cutoff)"
          value={pesoK(totals.net)}
          icon={Wallet}
          tone="present"
          hint={peso(totals.net)}
        />
        <StatCard
          label="Gross Payroll (this cutoff)"
          value={pesoK(totals.gross)}
          icon={Coins}
          tone="late"
          hint={peso(totals.gross)}
        />
        <StatCard
          label="Active Loans"
          value={String(activeLoans.length)}
          icon={Banknote}
          tone="absent"
          hint={`${peso(activeLoanBalance, 0)} outstanding`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Payroll Cost Trend</CardTitle>
            <CardDescription>Net monthly payroll, last 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-52 items-end justify-between gap-3">
              {payrollTrend.map((t) => (
                <div key={t.month} className="flex flex-1 flex-col items-center gap-2">
                  <span className="figure text-[11px] font-semibold text-muted-foreground">
                    {pesoK(t.amount)}
                  </span>
                  <div className="flex w-full items-end justify-center">
                    <div
                      className="w-full max-w-[42px] rounded-t-md bg-hue transition-all"
                      style={{ height: `${(t.amount / trendMax) * 150}px` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">{t.month}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Current Payroll Run</CardTitle>
              <Badge variant="late">{currentRun.status}</Badge>
            </div>
            <CardDescription>{currentRun.period}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Gross</span>
              <span className="figure font-medium">{peso(totals.gross)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Deductions</span>
              <span className="figure font-medium text-absent-ink">
                −{peso(totals.deductions)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="font-semibold">Net Pay</span>
              <span className="figure text-lg font-semibold text-present-ink">
                {peso(totals.net)}
              </span>
            </div>
            {canRunPayroll && (
              <Button asChild className="w-full">
                <Link to={modulePath("payroll", "runs")}>
                  Review & approve
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Payroll Runs</CardTitle>
            <CardDescription>Last 4 completed cutoffs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {payrollHistory.map((run) => (
              <div
                key={run.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{run.period}</p>
                  <p className="text-xs text-muted-foreground">Paid {run.payDate}</p>
                </div>
                <Badge variant="present">{run.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <QuickLinks
          title="Quick Links"
          items={[
            { label: "Employees", to: modulePath("payroll", "employees"), icon: Users, feature: "payroll.employees" },
            { label: "Payslips", to: modulePath("payroll", "payslips"), icon: Receipt, feature: "payroll.payslips" },
            { label: "Loans & Advances", to: modulePath("payroll", "loans"), icon: Banknote, feature: "payroll.loans" },
            { label: "Gov't Compliance", to: modulePath("payroll", "compliance"), icon: Landmark, feature: "payroll.compliance" },
            { label: "Reports", to: modulePath("payroll", "reports"), icon: ClipboardList, feature: "payroll.reports" },
          ]}
        />
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// HR — headcount, hiring, and the org chart.
// ---------------------------------------------------------------------------

/** Demo hires are seeded 90–2090 days back, so a 12-month window is what surfaces recent activity. */
const NEW_HIRE_WINDOW_DAYS = 365;

/**
 * Computed once, at module scope — not per render.
 *
 * `Date.now()` inside a component body makes the render impure: the same props
 * and state can produce a different tree depending on *when* React happens to
 * call it, which is exactly the assumption React (and the compiler) rely on
 * being false. `employees` is static data, so there is nothing to recompute
 * anyway.
 */
const NEW_HIRES = employees.filter((e) => {
  const hiredMs = new Date(e.dateHired).getTime();
  return Date.now() - hiredMs <= NEW_HIRE_WINDOW_DAYS * 864e5;
});
const HR_OPEN_POSITIONS = 4;

function HrDashboard() {
  const company = useCurrentCompany();
  const canViewEmployees = isFeatureSubscribed(company, "hr.employees");
  const depts = headcountByDepartment();
  const deptMax = Math.max(...depts.map((d) => d.count));
  const newHires = NEW_HIRES;

  return (
    <>
      <PageHero
        eyebrow="HR Overview"
        title="Your workforce, at a glance."
        description="Headcount, hiring activity, and organization structure across every department."
        aside={
          canViewEmployees ? (
            <Link
              to={modulePath("hr", "employees")}
              className={buttonVariants()}
            >
              <Users className="h-4 w-4" aria-hidden />
              View employees
            </Link>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Headcount"
          value={String(employees.length)}
          icon={Users}
          tone="primary"
          hint={`${depts.length} departments`}
        />
        <StatCard
          label="Departments"
          value={String(depts.length)}
          icon={Building2}
          tone="present"
          hint="Org-wide"
        />
        <StatCard
          label="New Hires (last 12 months)"
          value={String(newHires.length)}
          icon={UserPlus}
          tone="late"
          hint="Recently onboarded"
        />
        <StatCard
          label="Open Positions"
          value={String(HR_OPEN_POSITIONS)}
          icon={Briefcase}
          tone="absent"
          hint="Across active postings"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Headcount by Department</CardTitle>
            <CardDescription>{employees.length} employees total</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {depts.map((d) => (
              <div key={d.department} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate text-sm text-muted-foreground">
                  {d.department}
                </span>
                <div className="h-6 flex-1 overflow-hidden rounded-md bg-muted">
                  <div
                    className="h-full rounded-md bg-hue"
                    style={{ width: `${(d.count / deptMax) * 100}%` }}
                  />
                </div>
                <span className="figure w-20 shrink-0 text-right text-xs font-semibold text-foreground">
                  {d.count}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <QuickLinks
          title="Quick Links"
          items={[
            { label: "Employees", to: modulePath("hr", "employees"), icon: Users, feature: "hr.employees" },
            { label: "Company Profile", to: modulePath("hr", "company"), icon: Building2, feature: "hr.company" },
            { label: "Reports", to: modulePath("hr", "reports"), icon: ClipboardList, feature: "hr.reports" },
          ]}
        />
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Accounting — receivables, cash position, and the general ledger.
// ---------------------------------------------------------------------------

function AccountingDashboard() {
  const company = useCurrentCompany();
  const canViewInvoices = isFeatureSubscribed(company, "accounting.invoices");
  const breakdown = accountTypeBreakdown();
  const breakdownMax = Math.max(...breakdown.map((b) => Math.abs(b.total)));
  const recentEntries = [...journalEntries].slice(-5).reverse();

  return (
    <>
      <PageHero
        eyebrow="Accounting Overview"
        title="Your books, at a glance."
        description={`Receivables, cash position, and the general ledger as of ${booksAsOf}.`}
        aside={
          canViewInvoices ? (
            <Link
              to={modulePath("accounting", "invoices")}
              className={buttonVariants()}
            >
              <Receipt className="h-4 w-4" aria-hidden />
              View invoices
            </Link>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Receivable"
          value={pesoK(totalReceivable)}
          icon={Wallet}
          tone="primary"
          hint={peso(totalReceivable)}
        />
        <StatCard
          label="Overdue Invoices"
          value={String(overdueInvoices.length)}
          icon={AlertTriangle}
          tone="absent"
          hint="Past due date"
        />
        <StatCard
          label="Cash & Bank Balance"
          value={pesoK(cashBalance)}
          icon={Landmark}
          tone="present"
          hint={peso(cashBalance)}
        />
        <StatCard
          label="Net Income"
          value={pesoK(netIncome)}
          icon={Calculator}
          tone={netIncome >= 0 ? "present" : "absent"}
          hint={peso(netIncome)}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Account Balances by Type</CardTitle>
            <CardDescription>Chart of accounts, grouped by type</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {breakdown.map((b) => (
              <div key={b.type} className="flex items-center gap-3">
                <span className="w-24 shrink-0 truncate text-sm capitalize text-muted-foreground">
                  {b.type}
                </span>
                <div className="h-6 flex-1 overflow-hidden rounded-md bg-muted">
                  <div
                    className="h-full rounded-md bg-hue"
                    style={{ width: `${(Math.abs(b.total) / breakdownMax) * 100}%` }}
                  />
                </div>
                <span className="figure w-20 shrink-0 text-right text-xs font-semibold text-foreground">
                  {pesoK(b.total)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <QuickLinks
          title="Quick Links"
          items={[
            { label: "Chart of Accounts", to: modulePath("accounting", "accounts"), icon: BookOpen, feature: "accounting.accounts" },
            { label: "Journal Entries", to: modulePath("accounting", "journal"), icon: FileText, feature: "accounting.journal" },
            { label: "Invoices", to: modulePath("accounting", "invoices"), icon: Receipt, feature: "accounting.invoices" },
            { label: "Reports", to: modulePath("accounting", "reports"), icon: ClipboardList, feature: "accounting.reports" },
          ]}
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Recent Journal Entries</CardTitle>
          <CardDescription>Latest activity in the general ledger</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentEntries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{entry.memo}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.reference} · {entry.date}
                </p>
              </div>
              <Badge variant={entry.status === "posted" ? "present" : "late"}>
                {entry.status === "posted" ? "Posted" : "Draft"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------
// Fleet Maintenance — vehicle status, open work orders, fuel, and trips.
// ---------------------------------------------------------------------------

const FLEET_STATUSES = ["active", "maintenance", "retired"] as const;

function FleetDashboard() {
  const company = useCurrentCompany();
  const canViewVehicles = isFeatureSubscribed(company, "fleet.vehicles");
  const counts = fleetStatusCounts();
  const recentWorkOrders = [...workOrders]
    .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate))
    .slice(0, 5);

  return (
    <>
      <PageHero
        eyebrow="Fleet Overview"
        title="Your fleet, at a glance."
        description={`Vehicles, work orders, fuel, and trips as of ${fleetAsOf}.`}
        aside={
          canViewVehicles ? (
            <Link
              to={modulePath("fleet", "vehicles")}
              className={buttonVariants()}
            >
              <Truck className="h-4 w-4" aria-hidden />
              View vehicles
            </Link>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Active Vehicles"
          value={String(counts.active)}
          icon={Truck}
          tone="present"
          hint={`${vehicles.length} total fleet`}
        />
        <StatCard
          label="In Maintenance"
          value={String(counts.maintenance)}
          icon={Wrench}
          tone="late"
          hint="Currently in the shop"
        />
        <StatCard
          label="Open Work Orders"
          value={String(openWorkOrders.length)}
          icon={ClipboardList}
          tone="primary"
          hint={`${overdueWorkOrders.length} overdue`}
        />
        <StatCard
          label="Fuel Cost (This Month)"
          value={pesoK(fuelCostThisMonth)}
          icon={Fuel}
          tone="absent"
          hint={`${litresThisMonth}L consumed`}
        />
        <StatCard
          label="Distance (This Month)"
          value={`${distanceThisMonth.toLocaleString("en-PH")} km`}
          icon={Route}
          tone="primary"
          hint="Across all trips"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Fleet Status</CardTitle>
            <CardDescription>{vehicles.length} vehicles total</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {FLEET_STATUSES.map((status) => (
              <div key={status} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate text-sm capitalize text-muted-foreground">
                  {status}
                </span>
                <div className="h-6 flex-1 overflow-hidden rounded-md bg-muted">
                  <div
                    className="h-full rounded-md bg-hue"
                    style={{ width: `${(counts[status] / vehicles.length) * 100}%` }}
                  />
                </div>
                <span className="figure w-20 shrink-0 text-right text-xs font-semibold text-foreground">
                  {counts[status]}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <QuickLinks
          title="Quick Links"
          items={[
            { label: "Vehicles", to: modulePath("fleet", "vehicles"), icon: Truck, feature: "fleet.vehicles" },
            { label: "Work Orders", to: modulePath("fleet", "workorders"), icon: Wrench, feature: "fleet.workorders" },
            { label: "Fuel Monitoring", to: modulePath("fleet", "fuel"), icon: Fuel, feature: "fleet.fuel" },
            { label: "Reports", to: modulePath("fleet", "reports"), icon: ClipboardList, feature: "fleet.reports" },
          ]}
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Recent Work Orders</CardTitle>
          <CardDescription>Latest maintenance activity</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentWorkOrders.map((w) => (
            <div
              key={w.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{w.description}</p>
                <p className="text-xs text-muted-foreground">
                  {vehicleLabel(w.vehicleId)} · {w.scheduledDate}
                </p>
              </div>
              <Badge variant={WORK_ORDER_BADGE_VARIANT[w.status]}>
                {WORK_ORDER_STATUS_LABEL[w.status]}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------
// Inventory & Purchasing — stock value, low-stock alerts, and open requests.
// ---------------------------------------------------------------------------

/** Keep the alert card skimmable; its heading is honest about being a preview, not the full list. */
const LOW_STOCK_DISPLAY_LIMIT = 5;

function InventoryDashboard() {
  const company = useCurrentCompany();
  const canViewItems = isFeatureSubscribed(company, "inventory.items");
  const low = lowStockItems();
  const categoryBreakdown = stockValueByCategory();
  const categoryMax = Math.max(...categoryBreakdown.map((c) => c.value), 1);

  return (
    <>
      <PageHero
        eyebrow="Inventory Overview"
        title="Your stock, at a glance."
        description={`Stock levels, movements, and purchase requests as of ${inventoryAsOf}.`}
        aside={
          canViewItems ? (
            <Link
              to={modulePath("inventory", "items")}
              className={buttonVariants()}
            >
              <Package className="h-4 w-4" aria-hidden />
              View items
            </Link>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Stock Value"
          value={pesoK(stockValue())}
          icon={Boxes}
          tone="primary"
          hint={peso(stockValue())}
        />
        <StatCard
          label="Low Stock Items"
          value={String(low.length)}
          icon={AlertTriangle}
          tone="absent"
          hint="At or below reorder level"
        />
        <StatCard
          label="Pending Purchase Requests"
          value={String(pendingRequests.length)}
          icon={ShoppingCart}
          tone="late"
          hint="Awaiting approval"
        />
        <StatCard
          label="Stock Movements (This Month)"
          value={String(movementsThisMonth.length)}
          icon={ArrowLeftRight}
          tone="present"
          hint={`${movementsThisMonth.filter((m) => m.type === "in").length} in · ${movementsThisMonth.filter((m) => m.type === "out").length} out`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Stock Value by Category</CardTitle>
            <CardDescription>{items.length} items across every warehouse</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {categoryBreakdown.map((c) => (
              <div key={c.category} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate text-sm text-muted-foreground">
                  {c.category}
                </span>
                <div className="h-6 flex-1 overflow-hidden rounded-md bg-muted">
                  <div
                    className="h-full rounded-md bg-hue"
                    style={{ width: `${(c.value / categoryMax) * 100}%` }}
                  />
                </div>
                <span className="figure w-20 shrink-0 text-right text-xs font-semibold text-foreground">
                  {pesoK(c.value)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <QuickLinks
          title="Quick Links"
          items={[
            { label: "Items", to: modulePath("inventory", "items"), icon: Package, feature: "inventory.items" },
            { label: "Stock Movements", to: modulePath("inventory", "movements"), icon: ArrowLeftRight, feature: "inventory.movements" },
            { label: "Purchase Requests", to: modulePath("inventory", "requests"), icon: ShoppingCart, feature: "inventory.requests" },
            { label: "Suppliers", to: modulePath("inventory", "suppliers"), icon: Contact, feature: "inventory.suppliers" },
            { label: "Reports", to: modulePath("inventory", "reports"), icon: ClipboardList, feature: "inventory.reports" },
          ]}
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Low Stock Alert</CardTitle>
          <CardDescription>
            {low.length > LOW_STOCK_DISPLAY_LIMIT
              ? `Top ${LOW_STOCK_DISPLAY_LIMIT} of ${low.length} items at or below their reorder level`
              : "Items at or below their reorder level"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {low.slice(0, LOW_STOCK_DISPLAY_LIMIT).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {item.sku} · {item.warehouse}
                </p>
              </div>
              <Badge variant="absent" className="figure">
                {item.quantity} / {item.reorderLevel}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}
