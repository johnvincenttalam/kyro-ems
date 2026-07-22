import { BadgeCheck, CalendarClock, ShieldAlert, Wallet } from "lucide-react";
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
  annualRenewalCost,
  expiredRenewals,
  expiringRenewals,
  renewalCostDue,
  renewalRecords,
  renewals,
  EXPIRY_BADGE_VARIANT,
  EXPIRY_LABEL,
  EXPIRY_ROW_TINT,
} from "@/entities/fleet";
import { peso, pesoK } from "@/shared/lib/currency";

function expiryHint(days: number): string {
  if (days < 0) return `${Math.abs(days)} days overdue`;
  if (days === 0) return "expires today";
  return `in ${days} days`;
}

export default function FleetRenewalsPage() {
  useDocumentTitle("Renewals & Alerts");

  const records = renewalRecords();
  const valid = records.length - expiredRenewals.length - expiringRenewals.length;

  return (
    <>
      <PageHeader
        eyebrow="Fleet Maintenance"
        title="Renewals & Alerts"
        description={`${renewals.length} compliance documents tracked across the fleet — LTO registration, CTPL and comprehensive insurance, LTFRB franchises, and emission tests. Anything expired or lapsing sorts to the top.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Expired"
          value={String(expiredRenewals.length)}
          icon={ShieldAlert}
          tone="absent"
          hint="Vehicle is not compliant today"
        />
        <StatCard
          label="Expiring Within 60 Days"
          value={String(expiringRenewals.length)}
          icon={CalendarClock}
          tone="late"
          hint="File before the lapse"
        />
        <StatCard
          label="Cost to Clear"
          value={pesoK(renewalCostDue)}
          icon={Wallet}
          tone="late"
          hint={`${peso(renewalCostDue, 0)} — expired + expiring`}
        />
        <StatCard
          label="Valid"
          value={String(valid)}
          icon={BadgeCheck}
          tone="present"
          hint={`${pesoK(annualRenewalCost)} in annual renewal cost`}
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Compliance Renewals</CardTitle>
          <CardDescription>
            The LTO renews a vehicle in the month matching the last digit of its plate — that
            month is shown against each registration, because it is the one date nobody gets to
            choose.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Vehicle</TableHead>
                  <TableHead>Document</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Reference no.</TableHead>
                  <TableHead>Renewal month</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead className="text-right">Premium / fee</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map(({ renewal, vehicle, daysToExpiry, status, renewalMonth }) => (
                  <TableRow key={renewal.id} className={cn(EXPIRY_ROW_TINT[status])}>
                    <TableCell className="pl-5">
                      <p className="figure text-sm font-medium">{vehicle.plateNumber}</p>
                      <p className="truncate text-xs text-muted-foreground">{vehicle.model}</p>
                    </TableCell>
                    <TableCell className="text-sm font-medium">{renewal.kind}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {renewal.provider}
                    </TableCell>
                    <TableCell className="figure text-sm text-muted-foreground">
                      {renewal.referenceNo}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {renewalMonth ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      <span className="figure">{renewal.expiryDate}</span>
                      <span
                        className={cn(
                          "figure block text-xs",
                          status === "expired"
                            ? "text-absent-ink"
                            : status === "expiring"
                              ? "text-late-ink"
                              : "text-muted-foreground",
                        )}
                      >
                        {expiryHint(daysToExpiry)}
                      </span>
                    </TableCell>
                    <TableCell className="figure text-right text-sm">
                      {peso(renewal.amount, 0)}
                    </TableCell>
                    <TableCell className="pr-5">
                      <Badge variant={EXPIRY_BADGE_VARIANT[status]}>{EXPIRY_LABEL[status]}</Badge>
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
