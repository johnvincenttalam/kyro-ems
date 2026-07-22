import { AlertTriangle, IdCard, ShieldAlert, UserRound } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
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
import {
  driverRecords,
  drivers,
  expiredLicences,
  expiringLicences,
  totalDriverViolations,
  DRIVER_BADGE_VARIANT,
  DRIVER_STATUS_LABEL,
  EXPIRY_BADGE_VARIANT,
  EXPIRY_LABEL,
  EXPIRY_ROW_TINT,
} from "@/entities/fleet";

/** "in 23 days" / "18 days ago" — the number is what the alert is actually about. */
function expiryHint(days: number): string {
  if (days < 0) return `${Math.abs(days)} days ago`;
  if (days === 0) return "today";
  return `in ${days} days`;
}

export default function FleetDriversPage() {
  useDocumentTitle("Drivers");

  const records = driverRecords();
  const flagged = expiredLicences.length + expiringLicences.length;

  return (
    <>
      <PageHeader
        eyebrow="Fleet Maintenance"
        title="Drivers"
        description={`${drivers.length} drivers on the roster, each matched to an HR record — ${flagged} licences need attention before they lapse.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Drivers on Roster"
          value={String(drivers.length)}
          icon={UserRound}
          tone="primary"
          hint="Assigned to a vehicle"
        />
        <StatCard
          label="Expired Licences"
          value={String(expiredLicences.length)}
          icon={ShieldAlert}
          tone="absent"
          hint="Not road-legal today"
        />
        <StatCard
          label="Expiring Within 60 Days"
          value={String(expiringLicences.length)}
          icon={IdCard}
          tone="late"
          hint="Book the LTO renewal"
        />
        <StatCard
          label="Violations / Incidents"
          value={String(totalDriverViolations)}
          icon={AlertTriangle}
          tone="late"
          hint="Recorded across the roster"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Driver Records</CardTitle>
          <CardDescription>
            Licence validity is checked against the HR record — the driver and the employee are
            the same person, not two lists. Expired and expiring licences sort to the top.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Driver</TableHead>
                  <TableHead>Licence no.</TableHead>
                  <TableHead>Type / restrictions</TableHead>
                  <TableHead>Licence expiry</TableHead>
                  <TableHead>Licence status</TableHead>
                  <TableHead>Assigned vehicle</TableHead>
                  <TableHead className="text-right">Years of service</TableHead>
                  <TableHead className="text-right">Violations</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map(({ driver, employee, vehicle, daysToExpiry, licenceStatus }) => (
                  <TableRow key={driver.id} className={cn(EXPIRY_ROW_TINT[licenceStatus])}>
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-2.5">
                        <InitialsAvatar
                          initials={employee.initials}
                          hue={employee.hue}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{employee.fullName}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            <span className="figure">{employee.id}</span> · {employee.department}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="figure text-sm">{driver.licenceNumber}</TableCell>
                    <TableCell className="text-sm">
                      {driver.licenceType}
                      <span className="block text-xs text-muted-foreground">
                        Restriction <span className="figure">{driver.restrictionCodes}</span>
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="figure">{driver.licenceExpiry}</span>
                      <span
                        className={cn(
                          "block text-xs",
                          licenceStatus === "expired"
                            ? "text-absent-ink"
                            : licenceStatus === "expiring"
                              ? "text-late-ink"
                              : "text-muted-foreground",
                        )}
                      >
                        <span className="figure">{expiryHint(daysToExpiry)}</span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={EXPIRY_BADGE_VARIANT[licenceStatus]}>
                        {EXPIRY_LABEL[licenceStatus]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {vehicle ? (
                        <>
                          <span className="figure font-medium">{vehicle.plateNumber}</span>
                          <span className="block text-xs text-muted-foreground">
                            {vehicle.model}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell className="figure text-right text-sm">
                      {driver.yearsOfService}
                    </TableCell>
                    <TableCell className="figure text-right text-sm">
                      {driver.violations}
                    </TableCell>
                    <TableCell className="pr-5">
                      <Badge variant={DRIVER_BADGE_VARIANT[driver.status]}>
                        {DRIVER_STATUS_LABEL[driver.status]}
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
