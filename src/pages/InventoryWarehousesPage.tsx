import { ArrowRight, Boxes, Scale, Truck, Warehouse as WarehouseIcon } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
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
  inTransitTransfers,
  inTransitUnits,
  items,
  itemsInWarehouse,
  stockTransfers,
  stockValue,
  transferRoutes,
  transferValue,
  valuationMethod,
  warehouseAverageUnitCost,
  warehouseLabel,
  warehouseSummaries,
  weightedAverageUnitCost,
  type StockTransfer,
  type WarehouseType,
} from "@/entities/inventory";
import { peso, pesoK } from "@/shared/lib/currency";

const TYPE_LABEL: Record<WarehouseType, string> = {
  main: "Main",
  branch: "Branch",
  transit: "Transit",
};

const TYPE_BADGE_VARIANT: Record<WarehouseType, "default" | "outline" | "late"> = {
  main: "default",
  branch: "outline",
  transit: "late",
};

const TRANSFER_STATUS_LABEL: Record<StockTransfer["status"], string> = {
  "in-transit": "In Transit",
  completed: "Completed",
};

const TRANSFER_STATUS_VARIANT: Record<StockTransfer["status"], "late" | "present"> = {
  "in-transit": "late",
  completed: "present",
};

export default function InventoryWarehousesPage() {
  useDocumentTitle("Warehouses");

  const summaries = warehouseSummaries();
  const stocking = summaries.filter((s) => s.warehouse.type !== "transit");
  const avgCost = weightedAverageUnitCost();

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Purchasing"
        title="Warehouses"
        description={`Real-time stock levels across ${stocking.length} stocking locations, plus goods in transit — stock in, stock out, transfers, and adjustments all settle here.`}
        actions={
          <Button variant="outline">
            <Truck className="h-4 w-4" />
            New Transfer
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Warehouses"
          value={String(stocking.length)}
          icon={WarehouseIcon}
          tone="primary"
          hint="Main + branch stores"
        />
        <StatCard
          label="Total Stock Value"
          value={pesoK(stockValue())}
          icon={Boxes}
          tone="present"
          hint={peso(stockValue())}
        />
        <StatCard
          label="Weighted-Avg Unit Cost"
          value={peso(avgCost, 2)}
          icon={Scale}
          tone="primary"
          hint={`Valuation method: ${valuationMethod}`}
        />
        <StatCard
          label="Units In Transit"
          value={String(inTransitUnits)}
          icon={Truck}
          tone="late"
          hint={`${inTransitTransfers.length} transfers moving`}
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Warehouse Registry</CardTitle>
          <CardDescription>
            Every location stock can sit in, with how full it is right now.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Code</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Units</TableHead>
                  <TableHead className="text-right">Stock Value</TableHead>
                  <TableHead className="pr-5">Capacity Used</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summaries.map((s) => (
                  <TableRow key={s.warehouse.id}>
                    <TableCell className="figure pl-5 text-sm font-medium">
                      {s.warehouse.code}
                    </TableCell>
                    <TableCell className="text-sm font-medium">{s.warehouse.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {s.warehouse.location}
                    </TableCell>
                    <TableCell>
                      <Badge variant={TYPE_BADGE_VARIANT[s.warehouse.type]}>
                        {TYPE_LABEL[s.warehouse.type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{s.warehouse.manager}</TableCell>
                    <TableCell className="figure text-right text-sm">{s.itemCount}</TableCell>
                    <TableCell className="figure text-right text-sm">{s.units}</TableCell>
                    <TableCell className="figure text-right text-sm font-medium">
                      {peso(s.value, 0)}
                    </TableCell>
                    <TableCell className="w-44 pr-5">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              s.capacityUsedPct >= 85 ? "bg-absent" : "bg-hue",
                            )}
                            style={{ width: `${Math.min(s.capacityUsedPct, 100)}%` }}
                          />
                        </div>
                        <span className="figure w-10 text-right text-xs text-muted-foreground">
                          {s.capacityUsedPct}%
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader className="gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Stock Levels by Warehouse</CardTitle>
            <Badge variant="outline">
              <Scale className="h-3.5 w-3.5" aria-hidden />
              Valuation: {valuationMethod}
            </Badge>
          </div>
          <CardDescription>
            {items.length} items valued at a weighted-average unit cost of{" "}
            <span className="figure">{peso(avgCost, 2)}</span> across the whole stock on hand.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Warehouse</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Qty On Hand</TableHead>
                  <TableHead className="text-right">Unit Cost</TableHead>
                  <TableHead className="pr-5 text-right">Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stocking.flatMap((s) =>
                  itemsInWarehouse(s.warehouse.name).map((item) => (
                    <TableRow key={`${s.warehouse.id}-${item.id}`}>
                      <TableCell className="pl-5 text-sm">
                        <span className="figure font-medium">{s.warehouse.code}</span>
                        <span className="ml-2 text-muted-foreground">{s.warehouse.name}</span>
                      </TableCell>
                      <TableCell className="text-sm font-medium">{item.sku}</TableCell>
                      <TableCell className="text-sm">{item.name}</TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(item.unitCost, 2)}
                      </TableCell>
                      <TableCell className="figure pr-5 text-right text-sm">
                        {peso(item.quantity * item.unitCost, 0)}
                      </TableCell>
                    </TableRow>
                  )),
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Transfer Summary</CardTitle>
            <CardDescription>
              Where stock moves between warehouses, aggregated by lane.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Route</TableHead>
                    <TableHead className="text-right">Transfers</TableHead>
                    <TableHead className="text-right">Units</TableHead>
                    <TableHead className="pr-5 text-right">Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transferRoutes().map((r) => (
                    <TableRow key={`${r.fromWarehouseId}-${r.toWarehouseId}`}>
                      <TableCell className="pl-5 text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="font-medium">{warehouseLabel(r.fromWarehouseId)}</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                            aria-hidden
                          />
                          <span className="font-medium">{warehouseLabel(r.toWarehouseId)}</span>
                        </span>
                      </TableCell>
                      <TableCell className="figure text-right text-sm">{r.transfers}</TableCell>
                      <TableCell className="figure text-right text-sm">{r.units}</TableCell>
                      <TableCell className="figure pr-5 text-right text-sm font-medium">
                        {peso(r.value, 0)}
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
            <CardTitle>Recent Transfers</CardTitle>
            <CardDescription>
              {inTransitTransfers.length} of {stockTransfers.length} transfers are still in
              transit and sit in the transit warehouse until received.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Transfer</TableHead>
                    <TableHead>Route</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="pr-5">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockTransfers.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="figure pl-5 text-sm font-medium">{t.id}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {warehouseLabel(t.fromWarehouseId)} → {warehouseLabel(t.toWarehouseId)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">{t.quantity}</TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(transferValue(t), 0)}
                      </TableCell>
                      <TableCell className="figure text-sm">{t.date}</TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={TRANSFER_STATUS_VARIANT[t.status]}>
                          {TRANSFER_STATUS_LABEL[t.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Valuation by Warehouse</CardTitle>
          <CardDescription>
            Weighted-average cost is computed per location, so a branch holding pricier stock
            doesn&apos;t hide behind the company-wide average.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Warehouse</TableHead>
                  <TableHead className="text-right">Units</TableHead>
                  <TableHead className="text-right">Weighted-Avg Unit Cost</TableHead>
                  <TableHead className="text-right">Stock Value</TableHead>
                  <TableHead className="pr-5 text-right">Share of Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stocking.map((s) => {
                  const share = Math.round((s.value / stockValue()) * 100);
                  return (
                    <TableRow key={s.warehouse.id}>
                      <TableCell className="pl-5 text-sm font-medium">
                        {s.warehouse.name}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">{s.units}</TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(warehouseAverageUnitCost(s.warehouse.name), 2)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(s.value, 0)}
                      </TableCell>
                      <TableCell className="figure pr-5 text-right text-sm text-muted-foreground">
                        {share}%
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
