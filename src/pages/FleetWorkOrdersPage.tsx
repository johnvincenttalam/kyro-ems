import { AlertTriangle, ClipboardList, Wrench } from "lucide-react";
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
import {
  workOrders,
  openWorkOrders,
  overdueWorkOrders,
  totalMaintenanceCost,
  vehicleLabel,
  WORK_ORDER_BADGE_VARIANT,
  WORK_ORDER_STATUS_LABEL,
} from "@/entities/fleet";
import { peso } from "@/shared/lib/currency";

export default function FleetWorkOrdersPage() {
  useDocumentTitle("Work Orders");

  return (
    <>
      <PageHeader
        eyebrow="Fleet Maintenance"
        title="Work Orders"
        description={`${workOrders.length} work orders — ${openWorkOrders.length} open, ${overdueWorkOrders.length} overdue.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Open Work Orders"
          value={String(openWorkOrders.length)}
          icon={ClipboardList}
          tone="primary"
          hint="Pending + ongoing"
        />
        <StatCard
          label="Overdue"
          value={String(overdueWorkOrders.length)}
          icon={AlertTriangle}
          tone="absent"
          hint="Past scheduled date"
        />
        <StatCard
          label="Total Maintenance Cost"
          value={peso(totalMaintenanceCost, 0)}
          icon={Wrench}
          tone="late"
          hint="All work orders"
        />
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Vehicle</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Scheduled Date</TableHead>
                  <TableHead className="pr-5 text-right">Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {workOrders.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="pl-5 text-sm font-medium">
                      {vehicleLabel(w.vehicleId)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{w.description}</TableCell>
                    <TableCell>
                      <Badge variant={WORK_ORDER_BADGE_VARIANT[w.status]}>
                        {WORK_ORDER_STATUS_LABEL[w.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="figure text-sm">{w.scheduledDate}</TableCell>
                    <TableCell className="figure pr-5 text-right text-sm font-medium">
                      {peso(w.cost, 0)}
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
