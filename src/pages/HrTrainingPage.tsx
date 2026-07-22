import { Award, BookOpen, GraduationCap, Plus, Timer } from "lucide-react";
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
import { employeeById, employees } from "@/entities/payroll";
import {
  averageTrainingScore,
  courseById,
  daysUntil,
  EXPIRY_WINDOW_DAYS,
  trainedEmployees,
  trainingCourses,
  trainingHours,
  trainingRecords,
  trainingSpend,
  type TrainingType,
} from "@/entities/hr";
import { peso, pesoK } from "@/shared/lib/currency";

const TYPE_BADGE: Record<TrainingType, "secondary" | "outline" | "default"> = {
  Internal: "secondary",
  External: "outline",
  Online: "outline",
  Certification: "default",
};

export default function HrTrainingPage() {
  useDocumentTitle("Training");

  const coverage = Math.round((trainedEmployees / employees.length) * 100);
  const records = [...trainingRecords].sort((a, b) =>
    b.completedDate.localeCompare(a.completedDate),
  );

  return (
    <>
      <PageHeader
        eyebrow="Training"
        title="Training & Development"
        description="The course catalog and every employee's completed training — scores, certificates, and renewal dates."
        actions={
          <Button>
            <Plus className="h-4 w-4" />
            Add Course
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Courses In Catalog"
          value={String(trainingCourses.length)}
          icon={BookOpen}
          tone="primary"
          hint={`${trainingRecords.length} completions logged`}
        />
        <StatCard
          label="Training Hours"
          value={String(trainingHours)}
          icon={Timer}
          hint="Total hours delivered"
        />
        <StatCard
          label="Training Spend"
          value={pesoK(trainingSpend)}
          icon={GraduationCap}
          tone="late"
          hint={peso(trainingSpend)}
        />
        <StatCard
          label="Workforce Covered"
          value={`${coverage}%`}
          icon={Award}
          tone={coverage >= 50 ? "present" : "absent"}
          hint={`${trainedEmployees} of ${employees.length} employees · avg score ${averageTrainingScore}`}
        />
      </div>

      {/* Catalog */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Training Catalog</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Course</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Hours</TableHead>
                  <TableHead className="text-right">Cost / Seat</TableHead>
                  <TableHead className="pr-5 text-right">Completions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trainingCourses.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="pl-5">
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="figure text-xs text-muted-foreground">{c.id}</p>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {c.provider}
                    </TableCell>
                    <TableCell>
                      <Badge variant={TYPE_BADGE[c.type]}>{c.type}</Badge>
                    </TableCell>
                    <TableCell className="figure text-right text-sm">
                      {c.hours}
                    </TableCell>
                    <TableCell className="figure text-right text-sm">
                      {c.cost === 0 ? "—" : peso(c.cost, 0)}
                    </TableCell>
                    <TableCell className="figure pr-5 text-right text-sm">
                      {trainingRecords.filter((r) => r.courseId === c.id).length}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Employee records */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Employee Training Records</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employee</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead className="pr-5">Certificate Expiry</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r) => {
                  const employee = employeeById(r.employeeId)!;
                  const course = courseById(r.courseId)!;
                  const days =
                    r.certificateExpiry === null
                      ? null
                      : daysUntil(r.certificateExpiry);
                  const expired = days !== null && days < 0;
                  const expiring =
                    days !== null && days >= 0 && days <= EXPIRY_WINDOW_DAYS;
                  return (
                    <TableRow
                      key={r.id}
                      className={cn(
                        expired && "bg-absent-muted/40",
                        expiring && "bg-late-muted/40",
                      )}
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
                              {employee.department}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm">{course.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {course.provider} ·{" "}
                          <span className="figure">{course.hours}h</span>
                        </p>
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {r.completedDate}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm font-medium",
                          r.score < 80 && "text-late-ink",
                        )}
                      >
                        {r.score}
                      </TableCell>
                      <TableCell className="pr-5">
                        {r.certificateExpiry === null ? (
                          <span className="text-sm text-muted-foreground">
                            No expiry
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="figure text-sm">
                              {r.certificateExpiry}
                            </span>
                            {expired ? (
                              <Badge variant="absent">Expired</Badge>
                            ) : expiring ? (
                              <Badge variant="late">
                                <span className="figure">{days}</span>d left
                              </Badge>
                            ) : (
                              <Badge variant="present">Valid</Badge>
                            )}
                          </div>
                        )}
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
