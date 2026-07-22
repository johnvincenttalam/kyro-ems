import { CalendarClock, CheckCircle2, Clock, Wrench } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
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
import {
  maintenanceDueList,
  maintenanceSchedules,
  maintenanceStatusCounts,
  MAINTENANCE_BADGE_VARIANT,
  MAINTENANCE_BAR_CLASS,
  MAINTENANCE_STATUS_LABEL,
  type MaintenanceSchedule,
} from "@/entities/fleet";

const km = (n: number) => `${n.toLocaleString("en-PH")} km`;

/** "5,000 km / 6 mo" — whichever comes first is what falls due. */
function intervalLabel(schedule: MaintenanceSchedule): string {
  const parts: string[] = [];
  if (schedule.intervalKm !== null) parts.push(km(schedule.intervalKm));
  if (schedule.intervalMonths !== null) parts.push(`${schedule.intervalMonths} mo`);
  return parts.join(" / ");
}

export default function FleetMaintenancePage() {
  useDocumentTitle("Preventive Maintenance");

  const rows = maintenanceDueList();
  const counts = maintenanceStatusCounts();

  return (
    <>
      <PageHeader
        eyebrow="Fleet Maintenance"
        title="Preventive Maintenance"
        description={`${maintenanceSchedules.length} standing schedules across the fleet — ${counts.due} due now, ${counts["due-soon"]} coming up. Whichever limit is hit first, distance or time, is the one that falls due.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Schedules"
          value={String(maintenanceSchedules.length)}
          icon={CalendarClock}
          tone="primary"
          hint="Across every vehicle"
        />
        <StatCard
          label="Due Now"
          value={String(counts.due)}
          icon={Wrench}
          tone="absent"
          hint="Past the km or time limit"
        />
        <StatCard
          label="Due Soon"
          value={String(counts["due-soon"])}
          icon={Clock}
          tone="late"
          hint="85% or more through the interval"
        />
        <StatCard
          label="Within Interval"
          value={String(counts.ok)}
          icon={CheckCircle2}
          tone="present"
          hint="Nothing to book yet"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Service Schedules</CardTitle>
          <CardDescription>
            The meter shows how far through its interval each service has run — on distance or on
            elapsed time, whichever is closer to falling due. Most overrun first.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Vehicle</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Interval</TableHead>
                  <TableHead>Last service</TableHead>
                  <TableHead>Next due</TableHead>
                  <TableHead className="text-right">Current odometer</TableHead>
                  <TableHead>Interval used</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const { schedule, vehicle, status, progressPct } = row;
                  return (
                    <TableRow key={schedule.id}>
                      <TableCell className="pl-5">
                        <p className="figure text-sm font-medium">{vehicle.plateNumber}</p>
                        <p className="truncate text-xs text-muted-foreground">{vehicle.model}</p>
                      </TableCell>
                      <TableCell className="text-sm">{schedule.serviceType}</TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {intervalLabel(schedule)}
                      </TableCell>
                      <TableCell className="text-sm">
                        <span className="figure">{schedule.lastServiceDate}</span>
                        <span className="figure block text-xs text-muted-foreground">
                          {km(schedule.lastServiceOdometer)}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">
                        <span className="figure">{row.nextDueDate ?? "—"}</span>
                        <span className="figure block text-xs text-muted-foreground">
                          {row.nextDueOdometer === null ? "—" : km(row.nextDueOdometer)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        <span className="figure font-medium">{km(row.currentOdometer)}</span>
                        {row.kmRemaining !== null ? (
                          <span
                            className={cn(
                              "figure block text-xs",
                              row.kmRemaining < 0 ? "text-absent-ink" : "text-muted-foreground",
                            )}
                          >
                            {row.kmRemaining < 0
                              ? `${km(Math.abs(row.kmRemaining))} over`
                              : `${km(row.kmRemaining)} left`}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="w-44">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn("h-full rounded-full", MAINTENANCE_BAR_CLASS[status])}
                              style={{ width: `${Math.min(progressPct, 100)}%` }}
                            />
                          </div>
                          <span className="figure w-10 text-right text-xs text-muted-foreground">
                            {progressPct}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={MAINTENANCE_BADGE_VARIANT[status]}>
                          {MAINTENANCE_STATUS_LABEL[status]}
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
    </>
  );
}
