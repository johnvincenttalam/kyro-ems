import { ArrowRight, Gauge, MapPin, Route } from "lucide-react";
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
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  avgTripDistanceThisMonth,
  completedTripsThisMonth,
  distanceThisMonth,
  tripDurationHours,
  tripsNewestFirst,
  vehicleById,
  TRIP_BADGE_VARIANT,
  TRIP_STATUS_LABEL,
} from "@/entities/fleet";

export default function FleetTripsPage() {
  useDocumentTitle("Trip Logs");

  const rows = tripsNewestFirst();

  return (
    <>
      <PageHeader
        eyebrow="Fleet Maintenance"
        title="Trip Logs"
        description={`${rows.length} trips recorded — every run logged against its vehicle's odometer, so mileage is measured, not estimated.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Distance This Month"
          value={`${distanceThisMonth.toLocaleString("en-PH")} km`}
          icon={Route}
          tone="primary"
          hint="Month to date"
        />
        <StatCard
          label="Trips Completed"
          value={String(completedTripsThisMonth)}
          icon={MapPin}
          tone="present"
          hint="Month to date"
        />
        <StatCard
          label="Average Distance / Trip"
          value={`${avgTripDistanceThisMonth.toLocaleString("en-PH")} km`}
          icon={Gauge}
          tone="late"
          hint="Completed trips only"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Trips</CardTitle>
          <CardDescription>
            Start and end odometer readings are the source of the distance — the two must agree
            with the vehicle's own reading before a trip closes.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Trip</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead className="text-right">Odometer</TableHead>
                  <TableHead className="text-right">Distance</TableHead>
                  <TableHead className="text-right">Duration</TableHead>
                  <TableHead className="text-right">Fuel used</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((trip) => {
                  const vehicle = vehicleById(trip.vehicleId);
                  return (
                    <TableRow key={trip.id}>
                      <TableCell className="figure pl-5 text-sm font-medium">{trip.id}</TableCell>
                      <TableCell className="text-sm">
                        <span className="figure font-medium">
                          {vehicle?.plateNumber ?? trip.vehicleId}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {vehicle?.model ?? "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{trip.driver}</TableCell>
                      <TableCell className="figure text-sm">
                        {trip.startTime.slice(0, 10)}
                      </TableCell>
                      <TableCell className="text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          {trip.origin}
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                            aria-hidden
                          />
                          {trip.destination}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {trip.purpose}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {trip.startOdometer.toLocaleString("en-PH")} →{" "}
                        {trip.endOdometer.toLocaleString("en-PH")}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {trip.distanceKm.toLocaleString("en-PH")} km
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {tripDurationHours(trip)} h
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {trip.fuelUsedLitres} L
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={TRIP_BADGE_VARIANT[trip.status]}>
                          {TRIP_STATUS_LABEL[trip.status]}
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
