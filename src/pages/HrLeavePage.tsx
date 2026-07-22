import { useState } from "react";
import { CalendarCheck, CalendarOff, Check, Clock, X } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { EmptyState } from "@/shared/ui/EmptyState";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { cn } from "@/shared/lib/utils";
import { toast } from "@/shared/lib/toast";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  employeeById,
  employees,
  leaveRequests,
  type LeaveType,
  type RequestStatus,
} from "@/entities/payroll";
import {
  availableLeaveDays,
  balanceFor,
  LEAVE_TYPES,
  pendingLeaveRequests,
  remainingDays,
  usedLeaveDays,
} from "@/entities/hr";

const STATUS_BADGE: Record<RequestStatus, "late" | "present" | "absent"> = {
  Pending: "late",
  Approved: "present",
  Rejected: "absent",
};

/** Short column head — "Maternity/Paternity" would blow the table open. */
const TYPE_LABEL: Record<LeaveType, string> = {
  Vacation: "Vacation (VL)",
  Sick: "Sick (SL)",
  Emergency: "Emergency",
  "Maternity/Paternity": "Maternity / Paternity",
};

export default function HrLeavePage() {
  useDocumentTitle("Leave Management");

  /** Decisions taken in this session — the mock data itself stays immutable. */
  const [decisions, setDecisions] = useState<Record<string, RequestStatus>>({});

  const statusOf = (id: string, original: RequestStatus): RequestStatus =>
    decisions[id] ?? original;

  /** The queue shrinks as decisions land — a request leaves it once decided. */
  const queue = pendingLeaveRequests.filter(
    (r) => statusOf(r.id, r.status) === "Pending",
  );

  function decide(id: string, status: RequestStatus, name: string) {
    setDecisions((d) => ({ ...d, [id]: status }));
    toast.success({
      title: `Leave ${status.toLowerCase()}`,
      description: `${name}'s request ${id} was marked ${status.toLowerCase()}.`,
    });
  }

  const approvedCount = leaveRequests.filter(
    (r) => statusOf(r.id, r.status) === "Approved",
  ).length;

  return (
    <>
      <PageHeader
        eyebrow="Leave Management"
        title="Leave Balances & Approvals"
        description="Entitlements, consumption, and remaining credits per employee — plus the approval queue for filed leaves."
        actions={
          <Button>
            <CalendarCheck className="h-4 w-4" />
            File Leave
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending Approvals"
          value={String(queue.length)}
          icon={Clock}
          tone="late"
          hint="Awaiting an HR decision"
        />
        <StatCard
          label="Approved Leaves"
          value={String(approvedCount)}
          icon={CalendarCheck}
          tone="present"
          hint="This leave year"
        />
        <StatCard
          label="Leave Days Used"
          value={String(usedLeaveDays)}
          icon={CalendarOff}
          hint="VL, SL, and emergency leave"
        />
        <StatCard
          label="Leave Days Available"
          value={String(availableLeaveDays)}
          icon={CalendarOff}
          tone="primary"
          hint={`Across ${employees.length} employees`}
        />
      </div>

      {/* Approval queue */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Pending Leave Requests</CardTitle>
        </CardHeader>
        <CardContent className={queue.length === 0 ? "p-5" : "p-0"}>
          {queue.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarCheck}
              title="Nothing to approve"
              description="Every filed leave request has been decided."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>From</TableHead>
                    <TableHead>To</TableHead>
                    <TableHead className="text-right">Days</TableHead>
                    <TableHead className="text-right">Remaining</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead className="pr-5 text-right">Decision</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {queue.map((r) => {
                    const employee = employeeById(r.employeeId)!;
                    const balance = balanceFor(r.employeeId, r.type);
                    const left = remainingDays(balance);
                    const short = left < r.days;
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="pl-5">
                          <div className="flex items-center gap-2.5">
                            <InitialsAvatar
                              initials={employee.initials}
                              hue={employee.hue}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {employee.fullName}
                              </p>
                              <p className="figure truncate text-xs text-muted-foreground">
                                {r.id}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{r.type}</TableCell>
                        <TableCell className="figure text-sm text-muted-foreground">
                          {r.from}
                        </TableCell>
                        <TableCell className="figure text-sm text-muted-foreground">
                          {r.to}
                        </TableCell>
                        <TableCell className="figure text-right text-sm font-medium">
                          {r.days}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "figure text-right text-sm",
                            short ? "text-absent-ink" : "text-muted-foreground",
                          )}
                        >
                          {left}
                        </TableCell>
                        <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">
                          {r.reason}
                        </TableCell>
                        <TableCell className="pr-5">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                decide(r.id, "Approved", employee.firstName)
                              }
                            >
                              <Check className="h-4 w-4" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                decide(r.id, "Rejected", employee.firstName)
                              }
                            >
                              <X className="h-4 w-4" />
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Decided requests */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Leave Request History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Request</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead className="text-right">Days</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaveRequests.map((r) => {
                  const employee = employeeById(r.employeeId)!;
                  const status = statusOf(r.id, r.status);
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="figure pl-5 text-sm">{r.id}</TableCell>
                      <TableCell className="text-sm">{employee.fullName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {r.type}
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {r.from} → {r.to}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {r.days}
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={STATUS_BADGE[status]}>{status}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Balance matrix */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Leave Balances</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employee</TableHead>
                  {LEAVE_TYPES.map((t) => (
                    <TableHead key={t} className="text-right">
                      {TYPE_LABEL[t]}
                    </TableHead>
                  ))}
                  <TableHead className="pr-5 text-right">Total Remaining</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((e) => {
                  const balances = LEAVE_TYPES.map((t) => balanceFor(e.id, t));
                  const total = balances
                    .filter((b) => b.type !== "Maternity/Paternity")
                    .reduce((s, b) => s + remainingDays(b), 0);
                  return (
                    <TableRow key={e.id}>
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar
                            initials={e.initials}
                            hue={e.hue}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {e.fullName}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {e.id} · {e.department}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      {balances.map((b) => {
                        const left = remainingDays(b);
                        return (
                          <TableCell key={b.type} className="text-right">
                            <p
                              className={cn(
                                "figure text-sm font-medium",
                                left === 0 && "text-absent-ink",
                              )}
                            >
                              {left}
                            </p>
                            <p className="figure text-xs text-muted-foreground">
                              {b.used} used / {b.entitlement}
                            </p>
                          </TableCell>
                        );
                      })}
                      <TableCell className="figure pr-5 text-right text-sm font-semibold">
                        {total}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
