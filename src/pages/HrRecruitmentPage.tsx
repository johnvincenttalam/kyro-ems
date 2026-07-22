import { Briefcase, Plus, Star, UserCheck, UserSearch } from "lucide-react";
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
  activeApplicants,
  applicants,
  APPLICANT_STAGE_BADGE,
  applicantsInStage,
  hiredApplicants,
  openRequisitions,
  openSeats,
  pipelineCounts,
  REQUISITION_BADGE,
  requisitions,
} from "@/entities/hr";

/** Star rating rendered as filled/empty pips — a figure, not a decoration. */
function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
      <span className="figure text-sm">{value}.0</span>
      <span className="text-xs text-muted-foreground">/5</span>
    </span>
  );
}

export default function HrRecruitmentPage() {
  useDocumentTitle("Recruitment");

  const counts = pipelineCounts();

  return (
    <>
      <PageHeader
        eyebrow="Recruitment"
        title="Recruitment & Applicant Tracking"
        description="Open requisitions and the applicant pipeline — from application through screening, interview, and offer."
        actions={
          <Button>
            <Plus className="h-4 w-4" />
            New Requisition
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open Requisitions"
          value={String(openRequisitions.length)}
          icon={Briefcase}
          tone="primary"
          hint={`${requisitions.length} raised this year`}
        />
        <StatCard
          label="Seats To Fill"
          value={String(openSeats)}
          icon={UserSearch}
          tone="late"
          hint="Across every open requisition"
        />
        <StatCard
          label="Active Applicants"
          value={String(activeApplicants.length)}
          icon={UserSearch}
          hint={`${applicants.length} total applications`}
        />
        <StatCard
          label="Hired"
          value={String(hiredApplicants.length)}
          icon={UserCheck}
          tone="present"
          hint="Offers accepted"
        />
      </div>

      {/* Pipeline — one column per stage, applicants stacked inside. */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Applicant Pipeline</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto px-5 pb-5">
            <div className="flex min-w-[900px] gap-3">
              {counts.map(({ stage, count }) => (
                <div key={stage} className="flex-1">
                  <div className="mb-2 flex items-center justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      {stage}
                    </span>
                    <span className="figure text-sm font-semibold">{count}</span>
                  </div>
                  <div className="space-y-2">
                    {applicantsInStage(stage).map((a) => (
                      <div
                        key={a.id}
                        className="rounded-lg border border-border bg-card p-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <InitialsAvatar
                            initials={a.initials}
                            hue={a.hue}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{a.name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {a.position}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="figure text-[11px] text-muted-foreground">
                            {a.appliedDate}
                          </span>
                          <Rating value={a.rating} />
                        </div>
                      </div>
                    ))}
                    {count === 0 ? (
                      <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                        No applicants
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Requisitions */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Open Requisitions</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Requisition</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Headcount</TableHead>
                  <TableHead className="text-right">Filled</TableHead>
                  <TableHead>Hiring Manager</TableHead>
                  <TableHead>Target Date</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requisitions.map((r) => {
                  const manager = employeeById(r.hiringManagerId)!;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="pl-5">
                        <p className="text-sm font-medium">{r.position}</p>
                        <p className="figure text-xs text-muted-foreground">
                          {r.id}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {r.department}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {r.headcount}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm font-medium",
                          r.filled < r.headcount && "text-late-ink",
                        )}
                      >
                        {r.filled}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar
                            initials={manager.initials}
                            hue={manager.hue}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm">{manager.fullName}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {manager.position}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {r.targetDate}
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={REQUISITION_BADGE[r.status]}>
                          {r.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Applicant register */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Applicants</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Applicant</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Applied</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead className="pr-5">Stage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applicants.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-2.5">
                        <InitialsAvatar initials={a.initials} hue={a.hue} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{a.name}</p>
                          <p className="figure truncate text-xs text-muted-foreground">
                            {a.id}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{a.position}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {a.source}
                    </TableCell>
                    <TableCell className="figure text-sm text-muted-foreground">
                      {a.appliedDate}
                    </TableCell>
                    <TableCell>
                      <Rating value={a.rating} />
                    </TableCell>
                    <TableCell className="pr-5">
                      <Badge variant={APPLICANT_STAGE_BADGE[a.stage]}>
                        {a.stage}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
