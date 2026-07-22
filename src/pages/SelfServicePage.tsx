import { useState, type ReactElement } from "react";
import {
  CalendarPlus,
  Clock,
  Download,
  Plane,
  Receipt,
  Stethoscope,
  UserCog,
} from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
import { cn } from "@/shared/lib/utils";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  currentRun,
  leaveRequests,
  lineFor,
  loans,
  selfEmployee,
} from "@/entities/payroll";
import { peso } from "@/shared/lib/currency";

const LEAVE_BALANCES = [
  { type: "Vacation Leave", used: 4, total: 15, icon: Plane },
  { type: "Sick Leave", used: 2, total: 15, icon: Stethoscope },
];

/**
 * Self-service used to be a module of its own, with `payslips`, `attendance`,
 * and `requests` as three separate nav items, and this component picked which
 * one to render off the URL. The proposal doesn't sell self-service separately
 * — it's a bullet under Human Resource — so it collapsed into the single
 * `hr.selfservice` nav item, and the three views became tabs inside it.
 *
 * They stay three distinct components rather than one long scroll: an employee
 * opening their portal wants one of these three things, not all of them.
 */
const TABS = [
  { key: "payslips", label: "My Payslips" },
  { key: "attendance", label: "My Attendance" },
  { key: "requests", label: "My Requests" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

// ---------------------------------------------------------------------------
// My Payslips — the employee's own latest payslip breakdown.
// ---------------------------------------------------------------------------

function MyPayslips(): ReactElement {
  // Self-service is an HR nav item now, so the payslip deep-link always points
  // into HR's workspace — no need to resolve the module from the URL.
  const emp = selfEmployee;
  const line = lineFor(emp.id)!;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Latest Payslip</CardTitle>
          <Badge variant="secondary">{currentRun.period}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4 rounded-xl border border-border p-4">
          <InitialsAvatar initials={emp.initials} hue={emp.hue} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold">{emp.fullName}</p>
            <p className="text-sm text-muted-foreground">
              {emp.position} · {emp.department}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Net Pay</p>
            <p className="figure text-2xl font-semibold text-present-ink">
              {peso(line.netPay)}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Mini label="Gross Pay" value={peso(line.grossPay)} />
          <Mini label="Deductions" value={peso(line.totalDeductions)} />
          <Mini label="SSS" value={peso(line.sss)} />
          <Mini label="Withholding Tax" value={peso(line.tax)} />
        </div>

        {/*
          This used to deep-link into a payslips *register*. That register is
          Payroll's (`payroll.payslips`) — it lists every employee's pay — so
          sending a self-service user there would either leak the whole payroll
          or, more likely, bounce them off the module gate. An employee's own
          payslip is the card they're already looking at.
        */}
        <div className="mt-4 flex gap-2">
          <Button className="flex-1">
            <Receipt className="h-4 w-4" />
            View Payslip
          </Button>
          <Button variant="outline" className="flex-1">
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// My Attendance — the employee's own time-in-service and leave balances.
// ---------------------------------------------------------------------------

function MyAttendance(): ReactElement {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            This Period
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-3">
          <Mini label="Days Present" value="11" />
          <Mini label="Overtime" value="6h" />
          <Mini label="Late" value="0" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Leave Balances</CardTitle>
            <Button size="sm" variant="ghost">
              <CalendarPlus className="h-4 w-4" />
              File
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {LEAVE_BALANCES.map((lb) => {
            const remaining = lb.total - lb.used;
            const Icon = lb.icon;
            return (
              <div key={lb.type}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2 font-medium">
                    <Icon className="h-4 w-4 text-primary" />
                    {lb.type}
                  </span>
                  <span className="figure text-muted-foreground">{remaining} left</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-hue"
                    style={{ width: `${(remaining / lb.total) * 100}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lb.used} used of {lb.total} days
                </p>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Requests — the employee's own leave requests and loans.
// ---------------------------------------------------------------------------

function MyRequests(): ReactElement {
  const emp = selfEmployee;
  const myLoans = loans.filter((l) => l.employeeId === emp.id);
  const myLeaves = leaveRequests.filter((l) => l.employeeId === emp.id);

  return (
    <Card>
      <CardHeader>
        <CardTitle>My Requests & Loans</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {myLeaves.length === 0 && myLoans.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No active requests or loans.
          </p>
        ) : (
          <>
            {myLeaves.map((lv) => (
              <div
                key={lv.id}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
              >
                <span>
                  {lv.type} · {lv.days}d
                </span>
                <Badge
                  variant={
                    lv.status === "Approved"
                      ? "present"
                      : lv.status === "Pending"
                        ? "late"
                        : "absent"
                  }
                >
                  {lv.status}
                </Badge>
              </div>
            ))}
            {myLoans.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
              >
                <span>{l.type}</span>
                <span className="text-muted-foreground">
                  Balance <span className="figure">{peso(l.balance, 0)}</span>
                </span>
              </div>
            ))}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------

const tabContent: Record<TabKey, () => ReactElement> = {
  payslips: MyPayslips,
  attendance: MyAttendance,
  requests: MyRequests,
};

export default function SelfServicePage() {
  useDocumentTitle("My Portal");
  const emp = selfEmployee;
  const [tab, setTab] = useState<TabKey>("payslips");
  const Content = tabContent[tab];

  return (
    <>
      <PageHero
        eyebrow="Employee Self-Service"
        title={`Hi, ${emp.firstName}!`}
        description="View your payslips, file leaves, and manage your information — all in one place."
        aside={
          <Button>
            <UserCog className="h-4 w-4" />
            Update Info
          </Button>
        }
      />

      <div
        role="radiogroup"
        aria-label="Self-service section"
        className="mb-4 inline-flex rounded-lg border border-border bg-muted/40 p-1"
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="radio"
            aria-checked={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tab === t.key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Content />
    </>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
        {label}
      </p>
      <p className="figure mt-0.5 text-base font-semibold">{value}</p>
    </div>
  );
}
