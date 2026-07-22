import type { ReactElement } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardList,
  Contact,
  Download,
  FileBarChart,
  FileSpreadsheet,
  Fuel,
  Landmark,
  Package,
  Receipt,
  Route,
  Scale,
  ShoppingCart,
  TrendingUp,
  Truck,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { moduleKeyFromPath, type ModuleKey } from "@/shared/config/modules";
import {
  currentRun,
  employeeById,
  employees,
  headcountByDepartment,
  headcountByStatus,
  payrollTrend,
  type Department,
} from "@/entities/payroll";
import {
  accountTypeBreakdown,
  arAging,
  booksAsOf,
  netIncome,
  totalExpense,
  totalIncome,
  trialBalanceTotals,
} from "@/entities/accounting";
import {
  distanceThisMonth,
  fleetAsOf,
  fuelCostThisMonth,
  litresThisMonth,
  totalMaintenanceCost,
  trips,
  vehicleUtilisation,
  workOrderStatusCounts,
  workOrders,
  type WorkOrder,
} from "@/entities/fleet";
import {
  inventoryAsOf,
  lowStockItems,
  movements,
  purchaseRequests,
  requestStatusCounts,
  stockValue,
  stockValueByCategory,
  suppliers,
  type PurchaseRequest,
} from "@/entities/inventory";
import { peso, pesoK } from "@/shared/lib/currency";

// ---------------------------------------------------------------------------
// Shared "available reports" catalog — same card grid, different report list
// per module.
// ---------------------------------------------------------------------------

interface ReportDef {
  icon: LucideIcon;
  name: string;
  desc: string;
}

function ReportCatalog({ reports }: { reports: ReportDef[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reports.map((r) => {
        const Icon = r.icon;
        return (
          <Card
            key={r.name}
            className="group cursor-pointer p-4 transition-colors hover:border-primary/40"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-medium text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.desc}</p>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <Button variant="outline" size="sm" className="flex-1">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </Button>
              <Button variant="outline" size="sm" className="flex-1">
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/** A single labeled horizontal bar row, shared by the department/project charts. */
function BarRow({ label, value, formatted, max }: { label: string; value: number; formatted: string; max: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-32 shrink-0 truncate text-sm text-muted-foreground">{label}</span>
      <div className="h-6 flex-1 overflow-hidden rounded-md bg-muted">
        <div
          className="h-full rounded-md bg-hue"
          style={{ width: `${Math.max((value / max) * 100, 12)}%` }}
        />
      </div>
      <span className="figure w-20 shrink-0 text-right text-xs font-semibold text-foreground">
        {formatted}
      </span>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  Regular: "bg-[hsl(var(--present))]",
  Probationary: "bg-[hsl(var(--late))]",
  Contractual: "bg-hue",
  "Part-time": "bg-muted-foreground",
};

// ---------------------------------------------------------------------------
// Payroll — payroll register, remittances, loan ledger, cost by department.
// ---------------------------------------------------------------------------

const PAYROLL_REPORTS: ReportDef[] = [
  { icon: Receipt, name: "Payroll Register", desc: "Full breakdown per employee, per cutoff" },
  { icon: FileBarChart, name: "Payroll Summary", desc: "Totals by department and cost center" },
  { icon: Landmark, name: "Government Remittance", desc: "SSS, PhilHealth, Pag-IBIG, BIR reports" },
  { icon: Wallet, name: "Loan Ledger", desc: "Outstanding balances and amortization" },
  { icon: Users, name: "Headcount Report", desc: "Employees by department and status" },
  { icon: FileSpreadsheet, name: "13th Month Report", desc: "Year-to-date pro-rated computation" },
];

function PayrollReports(): ReactElement {
  const trendMax = Math.max(...payrollTrend.map((t) => t.amount));
  const statusTotal = employees.length;

  const deptCost = (() => {
    const map = new Map<Department, number>();
    for (const l of currentRun.lines) {
      const emp = employeeById(l.employeeId)!;
      map.set(emp.department, (map.get(emp.department) ?? 0) + l.netPay);
    }
    return [...map.entries()]
      .map(([department, amount]) => ({ department, amount }))
      .sort((a, b) => b.amount - a.amount);
  })();
  const deptMax = Math.max(...deptCost.map((d) => d.amount));

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Reports & Analytics"
        description="Generate payroll reports and view cost analytics across the organization."
        actions={
          <Button variant="outline">
            <Download className="h-4 w-4" />
            Export
          </Button>
        }
      />

      <ReportCatalog reports={PAYROLL_REPORTS} />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Net Payroll Cost by Department
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {deptCost.map((d) => (
              <BarRow key={d.department} label={d.department} value={d.amount} formatted={pesoK(d.amount)} max={deptMax} />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employment Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex h-3 overflow-hidden rounded-full">
              {headcountByStatus().map((s) => (
                <div
                  key={s.status}
                  className={STATUS_COLORS[s.status]}
                  style={{ width: `${(s.count / statusTotal) * 100}%` }}
                  title={`${s.status}: ${s.count}`}
                />
              ))}
            </div>
            <div className="space-y-2">
              {headcountByStatus().map((s) => (
                <div key={s.status} className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${STATUS_COLORS[s.status]}`} />
                    {s.status}
                  </span>
                  <span className="figure font-medium">{s.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Monthly Payroll Cost — 6 Month Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-48 items-end justify-between gap-3">
            {payrollTrend.map((t) => (
              <div key={t.month} className="flex flex-1 flex-col items-center gap-2">
                <span className="figure text-[11px] font-semibold text-muted-foreground">{pesoK(t.amount)}</span>
                <div
                  className="w-full max-w-[48px] rounded-t-md bg-hue"
                  style={{ height: `${(t.amount / trendMax) * 140}px` }}
                />
                <span className="text-xs font-medium text-muted-foreground">{t.month}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Total net payroll this cutoff:{" "}
            <span className="figure font-medium text-foreground">
              {peso(currentRun.lines.reduce((s, l) => s + l.netPay, 0))}
            </span>
          </p>
        </CardContent>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------
// HR — workforce reports: headcount, department mix, new hires, status.
// ---------------------------------------------------------------------------

const HR_REPORTS: ReportDef[] = [
  { icon: Users, name: "Headcount Report", desc: "Employees by department and status" },
  { icon: UserPlus, name: "New Hires Report", desc: "Recently onboarded employees" },
  { icon: Building2, name: "Department Directory", desc: "Org structure and department leads" },
  { icon: FileSpreadsheet, name: "Employee Directory Export", desc: "Full employee list for export" },
  { icon: Briefcase, name: "Employment Status Report", desc: "Regular, probationary, contractual mix" },
  { icon: FileBarChart, name: "Turnover Summary", desc: "Hires vs. separations, year to date" },
];

const HR_NEW_HIRE_TREND_MONTHS = 6;

/** New hires per month for the trailing window, derived from real hire dates. */
function newHiresByMonth(): { month: string; count: number }[] {
  const now = new Date();
  const buckets: { month: string; count: number }[] = [];
  for (let i = HR_NEW_HIRE_TREND_MONTHS - 1; i >= 0; i--) {
    const bucketDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const count = employees.filter((e) => {
      const hired = new Date(e.dateHired);
      return (
        hired.getFullYear() === bucketDate.getFullYear() &&
        hired.getMonth() === bucketDate.getMonth()
      );
    }).length;
    buckets.push({ month: bucketDate.toLocaleString("en-US", { month: "short" }), count });
  }
  return buckets;
}

function HrReports(): ReactElement {
  const depts = headcountByDepartment();
  const deptMax = Math.max(...depts.map((d) => d.count));
  const statusTotal = employees.length;
  const newHireTrend = newHiresByMonth();
  const newHireTrendMax = Math.max(...newHireTrend.map((b) => b.count), 1);
  const totalNewHires = newHireTrend.reduce((s, b) => s + b.count, 0);

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Reports & Analytics"
        description="Workforce reports — headcount, hiring activity, and org structure across every department."
        actions={
          <Button variant="outline">
            <Download className="h-4 w-4" />
            Export
          </Button>
        }
      />

      <ReportCatalog reports={HR_REPORTS} />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Headcount by Department
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {depts.map((d) => (
              <BarRow key={d.department} label={d.department} value={d.count} formatted={String(d.count)} max={deptMax} />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employment Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex h-3 overflow-hidden rounded-full">
              {headcountByStatus().map((s) => (
                <div
                  key={s.status}
                  className={STATUS_COLORS[s.status]}
                  style={{ width: `${(s.count / statusTotal) * 100}%` }}
                  title={`${s.status}: ${s.count}`}
                />
              ))}
            </div>
            <div className="space-y-2">
              {headcountByStatus().map((s) => (
                <div key={s.status} className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${STATUS_COLORS[s.status]}`} />
                    {s.status}
                  </span>
                  <span className="figure font-medium">{s.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>New Hires — {HR_NEW_HIRE_TREND_MONTHS} Month Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-48 items-end justify-between gap-3">
            {newHireTrend.map((b) => (
              <div key={b.month} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground">{b.count}</span>
                <div
                  className="w-full max-w-[48px] rounded-t-md bg-hue"
                  style={{ height: `${Math.max((b.count / newHireTrendMax) * 140, b.count > 0 ? 8 : 0)}px` }}
                />
                <span className="text-xs font-medium text-muted-foreground">{b.month}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            New hires in the last {HR_NEW_HIRE_TREND_MONTHS} months:{" "}
            <span className="font-medium text-foreground">{totalNewHires}</span>
          </p>
        </CardContent>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------
// Accounting — trial balance, income statement, and AR aging.
// ---------------------------------------------------------------------------

const ACCOUNTING_REPORTS: ReportDef[] = [
  { icon: Scale, name: "Trial Balance", desc: "Debit and credit totals by account" },
  { icon: BookOpen, name: "General Ledger", desc: "Posted journal activity by account" },
  { icon: TrendingUp, name: "Income Statement", desc: "Revenue, expenses, and net income" },
  { icon: Landmark, name: "Balance Sheet", desc: "Assets, liabilities, and equity position" },
  { icon: Receipt, name: "AR Aging", desc: "Outstanding invoices by days past due" },
];

function AccountingReports(): ReactElement {
  const breakdown = accountTypeBreakdown();
  const breakdownMax = Math.max(...breakdown.map((b) => Math.abs(b.total)));
  const totals = trialBalanceTotals();
  const aging = arAging();

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Reports & Analytics"
        description={`Trial balance, ledger, and receivables reports as of ${booksAsOf}.`}
        actions={
          <Button variant="outline">
            <Download className="h-4 w-4" />
            Export
          </Button>
        }
      />

      <ReportCatalog reports={ACCOUNTING_REPORTS} />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Trial Balance by Account Type
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {breakdown.map((b) => (
              <BarRow
                key={b.type}
                label={b.type}
                value={Math.abs(b.total)}
                formatted={pesoK(b.total)}
                max={breakdownMax}
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AR Aging</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {aging.map((bucket) => (
              <div key={bucket.label} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{bucket.label}</span>
                <span className="figure font-medium">
                  {peso(bucket.amount, 0)}{" "}
                  <span className="text-xs text-muted-foreground">({bucket.count})</span>
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Income Statement Snapshot</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Income</p>
              <p className="figure mt-1 text-xl font-semibold text-present-ink">
                {peso(totalIncome)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Expense</p>
              <p className="figure mt-1 text-xl font-semibold text-absent-ink">
                {peso(totalExpense)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Net Income</p>
              <p className="figure mt-1 text-xl font-semibold text-foreground">
                {peso(netIncome)}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Trial balance totals: debit{" "}
            <span className="figure">{peso(totals.debit)}</span> = credit{" "}
            <span className="figure">{peso(totals.credit)}</span>
          </p>
        </CardContent>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------
// Fleet Maintenance — vehicle utilization, maintenance cost, fuel, and trips.
// ---------------------------------------------------------------------------

const FLEET_REPORTS: ReportDef[] = [
  { icon: Truck, name: "Vehicle Utilization", desc: "Trips, distance, and cost per vehicle" },
  { icon: Wrench, name: "Maintenance Cost", desc: "Work order spend by vehicle and status" },
  { icon: Fuel, name: "Fuel Consumption", desc: "Litres and cost by vehicle, month to date" },
  { icon: Route, name: "Trip Log", desc: "Trip history — driver, distance, duration" },
  { icon: ClipboardList, name: "Work Order Summary", desc: "Open, ongoing, and completed work orders" },
];

const WORK_ORDER_STATUS_COLORS: Record<WorkOrder["status"], string> = {
  pending: "bg-muted-foreground",
  ongoing: "bg-[hsl(var(--late))]",
  completed: "bg-[hsl(var(--present))]",
};

function FleetReports(): ReactElement {
  const utilisation = [...vehicleUtilisation()]
    .sort((a, b) => b.distanceKm - a.distanceKm)
    .slice(0, 6);
  const utilMax = Math.max(...utilisation.map((u) => u.distanceKm), 1);
  const woCounts = workOrderStatusCounts();
  const woTotal = workOrders.length;

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Reports & Analytics"
        description={`Vehicle utilization, maintenance, and fuel reports as of ${fleetAsOf}.`}
        actions={
          <Button variant="outline">
            <Download className="h-4 w-4" />
            Export
          </Button>
        }
      />

      <ReportCatalog reports={FLEET_REPORTS} />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Vehicle Utilization — Distance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {utilisation.map((u) => (
              <BarRow
                key={u.vehicle.id}
                label={u.vehicle.plateNumber}
                value={u.distanceKm}
                formatted={`${u.distanceKm} km`}
                max={utilMax}
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Work Order Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex h-3 overflow-hidden rounded-full">
              {(["pending", "ongoing", "completed"] as const).map((status) => (
                <div
                  key={status}
                  className={WORK_ORDER_STATUS_COLORS[status]}
                  style={{ width: `${(woCounts[status] / woTotal) * 100}%` }}
                  title={`${status}: ${woCounts[status]}`}
                />
              ))}
            </div>
            <div className="space-y-2">
              {(["pending", "ongoing", "completed"] as const).map((status) => (
                <div key={status} className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2 capitalize">
                    <span className={`h-2.5 w-2.5 rounded-full ${WORK_ORDER_STATUS_COLORS[status]}`} />
                    {status}
                  </span>
                  <span className="figure font-medium">{woCounts[status]}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Fuel & Trip Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Fuel Cost (This Month)</p>
              <p className="figure mt-1 text-xl font-semibold text-absent-ink">
                {peso(fuelCostThisMonth, 0)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Litres Consumed</p>
              <p className="figure mt-1 text-xl font-semibold text-foreground">
                {litresThisMonth.toLocaleString("en-PH")} L
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Distance Travelled</p>
              <p className="figure mt-1 text-xl font-semibold text-foreground">
                {distanceThisMonth.toLocaleString("en-PH")} km
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Maintenance Cost</p>
              <p className="figure mt-1 text-xl font-semibold text-foreground">
                {peso(totalMaintenanceCost, 0)}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            {trips.length} trips and {workOrders.length} work orders on record.
          </p>
        </CardContent>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------
// Inventory & Purchasing — stock on hand, reorder alerts, movement ledger,
// purchase request summary, and supplier spend.
// ---------------------------------------------------------------------------

const INVENTORY_REPORTS: ReportDef[] = [
  { icon: Package, name: "Stock On Hand", desc: "Quantity and value by item and warehouse" },
  { icon: AlertTriangle, name: "Low Stock / Reorder", desc: "Items at or below reorder level" },
  { icon: ArrowLeftRight, name: "Stock Movement Ledger", desc: "Receipts, issues, transfers, and adjustments" },
  { icon: ShoppingCart, name: "Purchase Request Summary", desc: "Requests by status and requesting department" },
  { icon: Contact, name: "Supplier Spend", desc: "Purchasing activity by supplier" },
];

const REQUEST_STATUS_COLORS: Record<PurchaseRequest["status"], string> = {
  pending: "bg-[hsl(var(--late))]",
  approved: "bg-[hsl(var(--present))]",
  rejected: "bg-[hsl(var(--absent))]",
};

function InventoryReports(): ReactElement {
  const categoryBreakdown = stockValueByCategory();
  const categoryMax = Math.max(...categoryBreakdown.map((c) => c.value), 1);
  const reqCounts = requestStatusCounts();
  const reqTotal = purchaseRequests.length;
  const low = lowStockItems();

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Reports & Analytics"
        description={`Stock, movement, and purchasing reports as of ${inventoryAsOf}.`}
        actions={
          <Button variant="outline">
            <Download className="h-4 w-4" />
            Export
          </Button>
        }
      />

      <ReportCatalog reports={INVENTORY_REPORTS} />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Stock Value by Category
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {categoryBreakdown.map((c) => (
              <BarRow
                key={c.category}
                label={c.category}
                value={c.value}
                formatted={pesoK(c.value)}
                max={categoryMax}
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Purchase Request Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex h-3 overflow-hidden rounded-full">
              {(["pending", "approved", "rejected"] as const).map((status) => (
                <div
                  key={status}
                  className={REQUEST_STATUS_COLORS[status]}
                  style={{ width: `${(reqCounts[status] / reqTotal) * 100}%` }}
                  title={`${status}: ${reqCounts[status]}`}
                />
              ))}
            </div>
            <div className="space-y-2">
              {(["pending", "approved", "rejected"] as const).map((status) => (
                <div key={status} className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2 capitalize">
                    <span className={`h-2.5 w-2.5 rounded-full ${REQUEST_STATUS_COLORS[status]}`} />
                    {status}
                  </span>
                  <span className="figure font-medium">{reqCounts[status]}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Stock & Supplier Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Stock Value</p>
              <p className="figure mt-1 text-xl font-semibold text-foreground">
                {peso(stockValue(), 0)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Low Stock Items</p>
              <p className="figure mt-1 text-xl font-semibold text-absent-ink">
                {low.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Stock Movements</p>
              <p className="figure mt-1 text-xl font-semibold text-foreground">
                {movements.length}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Suppliers</p>
              <p className="figure mt-1 text-xl font-semibold text-foreground">
                {suppliers.length}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            {purchaseRequests.length} purchase requests on record.
          </p>
        </CardContent>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------

/**
 * A `Record<ModuleKey, …>` rather than a `switch`/`default: null` — same trap
 * as DashboardPage's exhaustiveness, avoided the same way. `ess` has no
 * `reports` nav item today (so this branch is unreached via the router), but
 * the record still has to name it — a 5th `ModuleKey` that binds a
 * `"…reports"` feature to this page without adding a case here is a compile
 * error, not a blank screen. Its own case renders a real `EmptyState` rather
 * than `null`, so if `ess.reports` is ever wired up, it lands on an honest
 * "nothing here yet" screen instead of a silent blank one.
 */
const reportsContentByModule: Record<ModuleKey, () => ReactElement> = {
  payroll: PayrollReports,
  accounting: AccountingReports,
  hr: HrReports,
  fleet: FleetReports,
  inventory: InventoryReports,
};

export default function ReportsPage() {
  useDocumentTitle("Reports & Analytics");
  const { pathname } = useLocation();
  const moduleKey = moduleKeyFromPath(pathname);

  // Routes are static per module (no `:moduleKey` param); outside `/m/<key>/`
  // there's nothing module-specific to show, so render nothing rather than
  // guessing or crashing.
  if (!moduleKey) return null;
  return reportsContentByModule[moduleKey]();
}
