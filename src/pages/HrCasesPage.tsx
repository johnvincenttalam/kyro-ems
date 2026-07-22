import { AlertOctagon, FileCheck2, Gavel, Plus, Scale } from "lucide-react";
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
  CASE_BADGE,
  casesThisMonth,
  disciplinaryCases,
  graveCases,
  openCases,
  SEVERITY_BADGE,
  type CaseResolution,
} from "@/entities/hr";

const RESOLUTION_BADGE: Record<
  CaseResolution,
  "secondary" | "late" | "absent" | "present"
> = {
  "Verbal Warning": "secondary",
  "Written Warning": "late",
  Suspension: "late",
  Termination: "absent",
  Dismissed: "present",
};

export default function HrCasesPage() {
  useDocumentTitle("Disciplinary Cases");

  const closed = disciplinaryCases.length - openCases.length;

  /** Open cases first, then newest filing — the queue reads top-down. */
  const rows = [...disciplinaryCases].sort((a, b) => {
    const aOpen = a.status === "Closed" ? 1 : 0;
    const bOpen = b.status === "Closed" ? 1 : 0;
    if (aOpen !== bOpen) return aOpen - bOpen;
    return b.dateFiled.localeCompare(a.dateFiled);
  });

  return (
    <>
      <PageHeader
        eyebrow="Disciplinary Cases"
        title="Disciplinary & Case Management"
        description="Offences, notices to explain, hearings, and resolutions — the full due-process trail for every case."
        actions={
          <Button>
            <Plus className="h-4 w-4" />
            File Case
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open Cases"
          value={String(openCases.length)}
          icon={Gavel}
          tone="absent"
          hint="Open or under investigation"
        />
        <StatCard
          label="Grave Offences"
          value={String(graveCases.length)}
          icon={AlertOctagon}
          tone="late"
          hint="Termination-level severity"
        />
        <StatCard
          label="Filed This Month"
          value={String(casesThisMonth.length)}
          icon={Scale}
          hint="New NTEs issued"
        />
        <StatCard
          label="Closed"
          value={String(closed)}
          icon={FileCheck2}
          tone="present"
          hint="Resolved with due process"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Case Register</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Case No.</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead className="min-w-[220px]">Offense</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Filed</TableHead>
                  <TableHead>NTE Issued</TableHead>
                  <TableHead>Response</TableHead>
                  <TableHead>Hearing</TableHead>
                  <TableHead>Resolution</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => {
                  const employee = employeeById(c.employeeId)!;
                  return (
                    <TableRow
                      key={c.id}
                      className={cn(
                        c.severity === "Grave" &&
                          c.status !== "Closed" &&
                          "bg-absent-muted/40",
                      )}
                    >
                      <TableCell className="figure pl-5 text-sm font-medium">
                        {c.id}
                      </TableCell>
                      <TableCell>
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
                      <TableCell>
                        <p className="text-sm">{c.offense}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.category}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={SEVERITY_BADGE[c.severity]}>
                          {c.severity}
                        </Badge>
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {c.dateFiled}
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {c.nteIssued}
                      </TableCell>
                      <TableCell className="text-sm">
                        {c.employeeResponse ? (
                          <span className="figure text-muted-foreground">
                            {c.employeeResponse}
                          </span>
                        ) : (
                          <Badge variant="late">Awaiting</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {c.hearingDate ? (
                          <span className="figure text-muted-foreground">
                            {c.hearingDate}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            Not scheduled
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {c.resolution ? (
                          <Badge variant={RESOLUTION_BADGE[c.resolution]}>
                            {c.resolution}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={CASE_BADGE[c.status]}>{c.status}</Badge>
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
