import { CalendarClock, ClipboardCheck, Gauge, Target } from "lucide-react";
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
  APPRAISAL_BADGE,
  appraisalCycles,
  appraisals,
  averageRating,
  dueAppraisals,
  RATING_BADGE,
  ratingLabel,
  weightedAttainment,
  type KpiScore,
} from "@/entities/hr";

/** A KPI hits when the actual clears the target — except where lower is better. */
function kpiMet(kpi: KpiScore): boolean {
  const lowerIsBetter =
    kpi.unit === "days" ||
    kpi.unit === "findings" ||
    kpi.unit === "incidents" ||
    kpi.unit === "tickets" ||
    kpi.unit === "hours" ||
    kpi.unit === "₱K" ||
    kpi.name.startsWith("Attrition") ||
    kpi.name.startsWith("Defect") ||
    kpi.name.startsWith("Damaged");
  return lowerIsBetter ? kpi.actual <= kpi.target : kpi.actual >= kpi.target;
}

function KpiRow({ kpi }: { kpi: KpiScore }) {
  const met = kpiMet(kpi);
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border py-1.5 last:border-0">
      <span className="min-w-0 truncate text-xs text-muted-foreground">
        {kpi.name}
        <span className="figure ml-1.5">
          ({Math.round(kpi.weight * 100)}%)
        </span>
      </span>
      <span className="shrink-0 text-xs">
        <span className="figure text-muted-foreground">{kpi.target}</span>
        <span className="mx-1 text-muted-foreground">→</span>
        <span
          className={cn(
            "figure font-medium",
            met ? "text-present-ink" : "text-absent-ink",
          )}
        >
          {kpi.actual}
        </span>
        <span className="ml-1 text-muted-foreground">{kpi.unit}</span>
      </span>
    </div>
  );
}

export default function HrPerformancePage() {
  useDocumentTitle("Performance");

  const finalized = appraisals.length - dueAppraisals.length;
  const needsImprovement = appraisals.filter(
    (a) => ratingLabel(a.rating) === "Needs Improvement",
  ).length;
  const openCycle = appraisalCycles.find((c) => c.status === "Open");

  return (
    <>
      <PageHeader
        eyebrow="Performance"
        title="Appraisals & KPI Tracking"
        description="Weighted KPIs per employee, target versus actual, and an overall rating that carries into the next review cycle."
        actions={
          <Button>
            <ClipboardCheck className="h-4 w-4" />
            Start Appraisal
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Reviews In Cycle"
          value={String(appraisals.length)}
          icon={ClipboardCheck}
          tone="primary"
          hint={openCycle ? `${openCycle.name} · ${openCycle.period}` : "No open cycle"}
        />
        <StatCard
          label="Pending Reviews"
          value={String(dueAppraisals.length)}
          icon={CalendarClock}
          tone="late"
          hint={openCycle ? `Due ${openCycle.dueDate}` : "—"}
        />
        <StatCard
          label="Finalized"
          value={String(finalized)}
          icon={ClipboardCheck}
          tone="present"
          hint="Signed off by the reviewer"
        />
        <StatCard
          label="Average Rating"
          value={averageRating.toFixed(1)}
          icon={Gauge}
          tone={needsImprovement > 0 ? "absent" : "present"}
          hint={`${needsImprovement} employee(s) need improvement`}
        />
      </div>

      {/* Cycles */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Appraisal Cycles</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Cycle</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Reviews</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appraisalCycles.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="pl-5">
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="figure text-xs text-muted-foreground">{c.id}</p>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {c.period}
                    </TableCell>
                    <TableCell className="figure text-sm">{c.dueDate}</TableCell>
                    <TableCell className="figure text-right text-sm">
                      {appraisals.filter((a) => a.cycleId === c.id).length}
                    </TableCell>
                    <TableCell className="pr-5">
                      <Badge variant={c.status === "Open" ? "late" : "present"}>
                        {c.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Reviews */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Employee Reviews</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employee</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Reviewer</TableHead>
                  <TableHead className="min-w-[280px]">KPIs (target → actual)</TableHead>
                  <TableHead className="text-right">Attainment</TableHead>
                  <TableHead>Overall Rating</TableHead>
                  <TableHead>Next Review</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appraisals.map((a) => {
                  const employee = employeeById(a.employeeId)!;
                  const reviewer = employeeById(a.reviewerId)!;
                  const label = ratingLabel(a.rating);
                  const attainment = weightedAttainment(a);
                  return (
                    <TableRow key={a.id}>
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
                      <TableCell className="text-sm text-muted-foreground">
                        {a.period}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {reviewer.fullName}
                      </TableCell>
                      <TableCell>
                        <div className="min-w-[280px]">
                          {a.kpis.map((k) => (
                            <KpiRow key={k.name} kpi={k} />
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {attainment}%
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="figure text-sm font-semibold">
                            {a.rating.toFixed(1)}
                          </span>
                          <Badge variant={RATING_BADGE[label]}>{label}</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {a.nextReviewDate}
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={APPRAISAL_BADGE[a.status]}>{a.status}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <Target className="h-3.5 w-3.5" aria-hidden />
        Attainment is the weighted sum of each KPI&apos;s actual against its
        target, capped at 130% so one runaway metric cannot carry a review.
      </p>
    </>
  );
}
