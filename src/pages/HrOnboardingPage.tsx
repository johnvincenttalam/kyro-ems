import { CheckCircle2, DoorOpen, LogOut, UserPlus } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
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
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { employeeById } from "@/entities/payroll";
import {
  checklistProgress,
  EXIT_BADGE,
  exitClearances,
  onboardingTasks,
  openOnboarding,
  type ChecklistItem,
} from "@/entities/hr";

function Progress({ items }: { items: ChecklistItem[] }) {
  const { done, total, pct } = checklistProgress(items);
  return (
    <div className="w-44">
      <div className="flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full",
              pct === 100 ? "bg-present" : "bg-hue",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="figure w-10 text-right text-xs text-muted-foreground">
          {pct}%
        </span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        <span className="figure">
          {done}/{total}
        </span>{" "}
        items done
      </p>
    </div>
  );
}

function ChecklistPills({ items }: { items: ChecklistItem[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Badge
          key={item.label}
          variant={item.done ? "present" : "outline"}
          className={cn(!item.done && "text-muted-foreground")}
        >
          {item.done ? (
            <CheckCircle2 className="h-3 w-3" aria-hidden />
          ) : null}
          {item.label}
        </Badge>
      ))}
    </div>
  );
}

export default function HrOnboardingPage() {
  useDocumentTitle("Onboarding & Exit");

  const completedOnboarding = onboardingTasks.length - openOnboarding.length;
  const clearedExits = exitClearances.filter((e) => e.status === "Cleared").length;
  const pendingExits = exitClearances.length - clearedExits;

  return (
    <>
      <PageHeader
        eyebrow="Onboarding & Exit"
        title="Onboarding & Offboarding Workflows"
        description="New-hire checklists from day one, and exit clearance for leavers — every step tracked to completion."
        actions={
          <Button>
            <UserPlus className="h-4 w-4" />
            Start Onboarding
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Onboarding In Progress"
          value={String(openOnboarding.length)}
          icon={UserPlus}
          tone="late"
          hint="Checklists not yet complete"
        />
        <StatCard
          label="Onboarding Completed"
          value={String(completedOnboarding)}
          icon={CheckCircle2}
          tone="present"
          hint="All items signed off"
        />
        <StatCard
          label="Exits In Clearance"
          value={String(pendingExits)}
          icon={LogOut}
          tone="absent"
          hint="Clearance still open"
        />
        <StatCard
          label="Exits Cleared"
          value={String(clearedExits)}
          icon={DoorOpen}
          hint="Final pay released"
        />
      </div>

      {/* Onboarding */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>New Hire Onboarding</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employee</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>Buddy</TableHead>
                  <TableHead>Checklist</TableHead>
                  <TableHead className="pr-5">Progress</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {onboardingTasks.map((t) => {
                  const employee = employeeById(t.employeeId)!;
                  const buddy = employeeById(t.buddyId)!;
                  const { pct } = checklistProgress(t.items);
                  return (
                    <TableRow key={t.id}>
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
                            <p className="truncate text-xs text-muted-foreground">
                              {employee.position} · {employee.department}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="figure text-sm">{t.startDate}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {buddy.fullName}
                      </TableCell>
                      <TableCell>
                        <ChecklistPills items={t.items} />
                      </TableCell>
                      <TableCell className="pr-5">
                        <div className="flex items-center gap-3">
                          <Progress items={t.items} />
                          {pct === 100 ? (
                            <Badge variant="present">Complete</Badge>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Exit clearance */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Exit Clearance</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employee</TableHead>
                  <TableHead>Last Day</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Exit Interview</TableHead>
                  <TableHead>Clearance Items</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exitClearances.map((x) => {
                  const employee = employeeById(x.employeeId)!;
                  const overdue = x.status === "Overdue";
                  return (
                    <TableRow
                      key={x.id}
                      className={cn(overdue && "bg-absent-muted/40")}
                    >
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
                            <p className="truncate text-xs text-muted-foreground">
                              {employee.position} · {employee.department}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="figure text-sm">{x.lastDay}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {x.reason}
                      </TableCell>
                      <TableCell>
                        <Badge variant={x.exitInterview ? "present" : "secondary"}>
                          {x.exitInterview ? "Done" : "Not scheduled"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Progress items={x.items} />
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={EXIT_BADGE[x.status]}>{x.status}</Badge>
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
