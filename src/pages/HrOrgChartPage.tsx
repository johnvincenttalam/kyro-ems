import { Building2, Network, Users } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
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
import { employeeById, employees, type Employee } from "@/entities/payroll";
import { departments, orgTree, subtreeSize, type OrgNode } from "@/entities/hr";

/** One person on the chart. `emphasis` widens the card for the upper tiers. */
function PersonCard({
  employee,
  emphasis = "member",
  reportsTo,
  directReports,
}: {
  employee: Employee;
  emphasis?: "root" | "head" | "member";
  reportsTo?: Employee;
  directReports?: number;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-card px-3 py-2.5 text-left",
        emphasis === "root"
          ? "w-64 border-hue/40 bg-hue/5"
          : emphasis === "head"
            ? "w-56 border-border"
            : "w-full border-border",
      )}
    >
      <div className="flex items-center gap-2.5">
        <InitialsAvatar
          initials={employee.initials}
          hue={employee.hue}
          size={emphasis === "member" ? "sm" : "md"}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {employee.fullName}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {employee.position}
          </p>
        </div>
      </div>
      {emphasis !== "member" ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{employee.department}</Badge>
          {typeof directReports === "number" && directReports > 0 ? (
            <Badge variant="outline">
              <span className="figure">{directReports}</span> reports
            </Badge>
          ) : null}
        </div>
      ) : null}
      <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
        {reportsTo ? `Reports to ${reportsTo.fullName}` : "Head of organisation"}
      </p>
    </div>
  );
}

/** A department head plus the vertical rail of its members. */
function HeadBranch({
  node,
  isFirst,
  isLast,
  manager,
}: {
  node: OrgNode;
  isFirst: boolean;
  isLast: boolean;
  manager: Employee;
}) {
  return (
    <div className="relative flex w-64 shrink-0 flex-col items-center px-3">
      {/* Connector: half-width rules to the siblings, a stem down to the card. */}
      <div className="flex h-6 w-full" aria-hidden>
        <span
          className={cn(
            "h-full flex-1",
            !isFirst && "border-t border-border",
          )}
        />
        <span
          className={cn("h-full flex-1", !isLast && "border-t border-border")}
        />
      </div>
      <span
        aria-hidden
        className="absolute left-1/2 top-0 h-6 w-px -translate-x-1/2 bg-border"
      />

      <PersonCard
        employee={node.employee}
        emphasis="head"
        reportsTo={manager}
        directReports={node.reports.length}
      />

      {node.reports.length > 0 ? (
        <>
          <span aria-hidden className="h-4 w-px bg-border" />
          <div className="w-full space-y-2 border-l border-border pl-4">
            {node.reports.map((child) => (
              <div key={child.employee.id} className="relative">
                <span
                  aria-hidden
                  className="absolute -left-4 top-1/2 h-px w-4 bg-border"
                />
                <PersonCard
                  employee={child.employee}
                  reportsTo={node.employee}
                />
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

export default function HrOrgChartPage() {
  useDocumentTitle("Org Chart");

  const tree = orgTree();
  const heads = tree.reports;
  const deepest = heads.reduce((max, h) => Math.max(max, h.reports.length), 0);

  return (
    <>
      <PageHeader
        eyebrow="Org Chart"
        title="Organisational Chart & Reporting Lines"
        description="The reporting hierarchy built straight from the 201 files — one people list, no second org to keep in sync."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Headcount"
          value={String(employees.length)}
          icon={Users}
          tone="primary"
          hint={`${subtreeSize(tree)} people report into the GM`}
        />
        <StatCard
          label="Departments"
          value={String(departments.length)}
          icon={Building2}
          hint="Each with a named head"
        />
        <StatCard
          label="Department Heads"
          value={String(heads.length)}
          icon={Network}
          tone="present"
          hint="Direct reports to the GM"
        />
        <StatCard
          label="Widest Team"
          value={String(deepest)}
          icon={Users}
          tone="late"
          hint="Largest span of control"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Reporting Hierarchy</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {/* The chart is wider than any viewport — it scrolls inside its card
              rather than pushing the page layout sideways. */}
          <div className="overflow-x-auto px-5 pb-5">
            <div className="flex min-w-max flex-col items-center">
              <PersonCard
                employee={tree.employee}
                emphasis="root"
                directReports={heads.length}
              />
              <span aria-hidden className="h-6 w-px bg-border" />
              <div className="flex items-start">
                {heads.map((head, i) => (
                  <HeadBranch
                    key={head.employee.id}
                    node={head}
                    manager={tree.employee}
                    isFirst={i === 0}
                    isLast={i === heads.length - 1}
                  />
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Reporting Lines</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Department</TableHead>
                  <TableHead>Head</TableHead>
                  <TableHead>Reports To</TableHead>
                  <TableHead className="text-right">Direct Reports</TableHead>
                  <TableHead className="pr-5 text-right">Headcount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {heads.map((head) => {
                  const manager = head.managerId
                    ? employeeById(head.managerId)
                    : undefined;
                  return (
                    <TableRow key={head.employee.id}>
                      <TableCell className="pl-5 text-sm font-medium">
                        {head.employee.department}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar
                            initials={head.employee.initials}
                            hue={head.employee.hue}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm">
                              {head.employee.fullName}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {head.employee.position}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {manager ? manager.fullName : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {head.reports.length}
                      </TableCell>
                      <TableCell className="figure pr-5 text-right text-sm font-medium">
                        {head.reports.length + 1}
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
