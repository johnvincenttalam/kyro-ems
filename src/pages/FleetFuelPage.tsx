import { Coins, Fuel, Gauge, TrendingUp } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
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
  fleetAsOf,
  fleetCostPerKm,
  fleetKmPerLitre,
  fuelCostChangePct,
  fuelCostSamePeriodLastMonth,
  fuelCostThisMonth,
  fuelEfficiency,
  fuelLogs,
  fuelLogsNewestFirst,
  litresChangePct,
  litresSamePeriodLastMonth,
  litresThisMonth,
  vehicleLabel,
} from "@/entities/fleet";
import { peso } from "@/shared/lib/currency";

const litres = (n: number) => `${n.toLocaleString("en-PH")} L`;
const km = (n: number) => `${n.toLocaleString("en-PH")} km`;
/** Always one decimal — "3 km/L" next to "8.2 km/L" breaks the column's grid. */
const kmPerL = (n: number) => `${n.toFixed(1)} km/L`;

/** "+12.4%" / "−3.1%" — the sign is the point, so it is never dropped. */
function signedPct(n: number): string {
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}%`;
}

export default function FleetFuelPage() {
  useDocumentTitle("Fuel Monitoring");

  const efficiency = fuelEfficiency();
  const logs = fuelLogsNewestFirst();
  const bestKmPerLitre = efficiency.reduce((best, r) => Math.max(best, r.kmPerLitre), 0);

  const rows = [
    {
      label: "Fuel cost",
      now: peso(fuelCostThisMonth, 0),
      before: peso(fuelCostSamePeriodLastMonth, 0),
      pct: fuelCostChangePct,
    },
    {
      label: "Litres pumped",
      now: litres(litresThisMonth),
      before: litres(litresSamePeriodLastMonth),
      pct: litresChangePct,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Fleet Maintenance"
        title="Fuel Monitoring"
        description={`${fuelLogs.length} pump receipts logged. Consumption, cost, and efficiency are measured tank-to-tank against each vehicle's own odometer.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* No `delta` on these two: StatCard paints an "up" delta green, and a
            rise in fuel *cost* is not good news. The month-over-month card
            below carries the direction with the right colour. */}
        <StatCard
          label="Fuel Cost (This Month)"
          value={peso(fuelCostThisMonth, 0)}
          icon={Fuel}
          tone="absent"
          hint={`${signedPct(fuelCostChangePct)} vs the same days last month`}
        />
        <StatCard
          label="Litres Consumed"
          value={litres(litresThisMonth)}
          icon={Gauge}
          tone="late"
          hint={`${signedPct(litresChangePct)} vs the same days last month`}
        />
        <StatCard
          label="Fleet Efficiency"
          value={kmPerL(fleetKmPerLitre)}
          icon={TrendingUp}
          tone="primary"
          hint="Distance and litres pooled, not averaged"
        />
        <StatCard
          label="Cost per Kilometre"
          value={peso(fleetCostPerKm, 2)}
          icon={Coins}
          tone="present"
          hint="Fuel only — excludes maintenance"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Efficiency by Vehicle</CardTitle>
            <CardDescription>
              Distance is the odometer span between the first and last fill of the month; the
              litres counted are every fill after the first. A vehicle with a single fill has no
              span yet and is left out.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Vehicle</TableHead>
                    <TableHead className="text-right">Fills</TableHead>
                    <TableHead className="text-right">Litres</TableHead>
                    <TableHead className="text-right">Distance</TableHead>
                    <TableHead>Efficiency</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="pr-5 text-right">Cost / km</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {efficiency.map((row) => (
                    <TableRow key={row.vehicle.id}>
                      <TableCell className="pl-5">
                        <p className="figure text-sm font-medium">{row.vehicle.plateNumber}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {row.vehicle.model}
                        </p>
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {row.fills}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {litres(row.litres)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {km(row.distanceKm)}
                      </TableCell>
                      <TableCell className="w-44">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-hue"
                              style={{
                                width: `${
                                  bestKmPerLitre > 0
                                    ? Math.round((row.kmPerLitre / bestKmPerLitre) * 100)
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                          <span className="figure w-[68px] shrink-0 text-right text-xs font-medium text-foreground">
                            {kmPerL(row.kmPerLitre)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(row.cost, 0)}
                      </TableCell>
                      <TableCell className="figure pr-5 text-right text-sm font-medium">
                        {peso(row.costPerKm, 2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Month over Month</CardTitle>
            <CardDescription>
              Month-to-date against the same slice of last month. Comparing 13 days against a
              whole June would read as a collapse in fuel spend that never happened.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {rows.map((row) => (
              <div key={row.label} className="rounded-lg border border-border p-3">
                <p className="text-xs font-medium text-muted-foreground">{row.label}</p>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <p className="figure text-xl font-semibold text-foreground">{row.now}</p>
                  <p
                    className={cn(
                      "figure text-sm font-medium",
                      row.pct > 0 ? "text-absent-ink" : "text-present-ink",
                    )}
                  >
                    {signedPct(row.pct)}
                  </p>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  vs <span className="figure">{row.before}</span> to the same day last month
                </p>
              </div>
            ))}
            <p className="text-xs leading-relaxed text-muted-foreground">
              Figures are measured to <span className="figure">{fleetAsOf}</span>. A rise in fuel
              cost is red because it is a cost, not because it is a surprise — distance driven is
              on Trip Logs.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Fuel Logs</CardTitle>
          <CardDescription>
            Every fill, newest first — litres, cost, and the odometer reading at the pump.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Vehicle</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Litres</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                  <TableHead className="text-right">Price / litre</TableHead>
                  <TableHead className="pr-5 text-right">Odometer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="pl-5 text-sm font-medium">
                      {vehicleLabel(f.vehicleId)}
                    </TableCell>
                    <TableCell className="figure text-sm">{f.date}</TableCell>
                    <TableCell className="figure text-right text-sm">{litres(f.litres)}</TableCell>
                    <TableCell className="figure text-right text-sm">{peso(f.cost, 0)}</TableCell>
                    <TableCell className="figure text-right text-sm text-muted-foreground">
                      {peso(f.cost / f.litres, 2)}
                    </TableCell>
                    <TableCell className="figure pr-5 text-right text-sm">
                      {km(f.odometer)}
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
