import { Truck, Wrench, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent } from "@/shared/ui/card";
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
import { vehicles, fleetStatusCounts, type Vehicle } from "@/entities/fleet";

const STATUS_LABEL: Record<Vehicle["status"], string> = {
  active: "Active",
  maintenance: "Maintenance",
  retired: "Retired",
};

const STATUS_BADGE_VARIANT: Record<Vehicle["status"], "present" | "late" | "secondary"> = {
  active: "present",
  maintenance: "late",
  retired: "secondary",
};

export default function FleetVehiclesPage() {
  useDocumentTitle("Vehicles");
  const counts = fleetStatusCounts();

  return (
    <>
      <PageHeader
        eyebrow="Fleet Maintenance"
        title="Vehicles"
        description={`${vehicles.length} vehicles across the fleet — pickups, vans, trucks, and motorcycles.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Vehicles"
          value={String(vehicles.length)}
          icon={Truck}
          tone="primary"
          hint="Entire fleet"
        />
        <StatCard
          label="In Maintenance"
          value={String(counts.maintenance)}
          icon={Wrench}
          tone="late"
          hint="Currently in the shop"
        />
        <StatCard
          label="Active"
          value={String(counts.active)}
          icon={CheckCircle2}
          tone="present"
          hint="On the road"
        />
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Plate Number</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned Driver</TableHead>
                  <TableHead className="pr-5 text-right">Odometer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="pl-5 text-sm font-medium">{v.plateNumber}</TableCell>
                    <TableCell className="text-sm">{v.model}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{v.type}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE_VARIANT[v.status]}>
                        {STATUS_LABEL[v.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{v.assignedDriver}</TableCell>
                    <TableCell className="figure pr-5 text-right text-sm">
                      {v.odometer.toLocaleString("en-PH")} km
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
