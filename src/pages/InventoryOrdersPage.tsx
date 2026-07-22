import {
  AlertTriangle,
  CheckCircle2,
  PackageCheck,
  Plus,
  ShoppingCart,
  Wallet,
} from "lucide-react";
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
  itemById,
  itemLabel,
  openOrderValue,
  openOrders,
  orderOrderedQty,
  orderReceivedPct,
  orderReceivedQty,
  orderTotal,
  ordersReceivedThisMonth,
  priceComparisonItemId,
  purchaseOrders,
  quotesForItem,
  reorderSuggestions,
  supplierById,
  type PurchaseOrder,
  type PurchaseOrderStatus,
} from "@/entities/inventory";
import { peso, pesoK } from "@/shared/lib/currency";

const STATUS_LABEL: Record<PurchaseOrderStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  "partially-received": "Partially Received",
  received: "Received",
  cancelled: "Cancelled",
};

const STATUS_BADGE_VARIANT: Record<
  PurchaseOrderStatus,
  "secondary" | "default" | "late" | "present" | "absent"
> = {
  draft: "secondary",
  sent: "default",
  "partially-received": "late",
  received: "present",
  cancelled: "absent",
};

function supplierName(id: string): string {
  return supplierById(id)?.name ?? id;
}

/** A PO you can still receive against. */
function isReceivable(order: PurchaseOrder): boolean {
  return order.status === "sent" || order.status === "partially-received";
}

export default function InventoryOrdersPage() {
  useDocumentTitle("Purchase Orders");

  const suggestions = reorderSuggestions();
  const suggestedSpend = suggestions.reduce((sum, s) => sum + s.estimatedCost, 0);
  const comparison = quotesForItem(priceComparisonItemId);
  const bestPrice = comparison[0]?.unitPrice;
  const comparisonItem = itemById(priceComparisonItemId);

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Purchasing"
        title="Purchase Orders"
        description={`${purchaseOrders.length} purchase orders generated from approved requisitions — ${openOrders.length} still open with suppliers.`}
        actions={
          <Button>
            <Plus className="h-4 w-4" />
            Create PO
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open Purchase Orders"
          value={String(openOrders.length)}
          icon={ShoppingCart}
          tone="late"
          hint="Draft, sent, or partly received"
        />
        <StatCard
          label="Open PO Value"
          value={pesoK(openOrderValue())}
          icon={Wallet}
          tone="primary"
          hint={peso(openOrderValue())}
        />
        <StatCard
          label="Received This Month"
          value={String(ordersReceivedThisMonth.length)}
          icon={CheckCircle2}
          tone="present"
          hint="Fully delivered"
        />
        <StatCard
          label="Items To Reorder"
          value={String(suggestions.length)}
          icon={AlertTriangle}
          tone="absent"
          hint={`${pesoK(suggestedSpend)} suggested spend`}
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Purchase Orders</CardTitle>
          <CardDescription>
            Each PO is raised from an approved purchase requisition and tracked through to
            receipt.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">PO No.</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>PR Reference</TableHead>
                  <TableHead>Order Date</TableHead>
                  <TableHead>Expected Delivery</TableHead>
                  <TableHead className="text-right">Lines</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Receiving</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-5 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchaseOrders.map((o) => {
                  const pct = orderReceivedPct(o);
                  return (
                    <TableRow key={o.id}>
                      <TableCell className="figure pl-5 text-sm font-medium">{o.id}</TableCell>
                      <TableCell className="text-sm">{supplierName(o.supplierId)}</TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {o.requestId}
                      </TableCell>
                      <TableCell className="figure text-sm">{o.orderDate}</TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {o.expectedDelivery}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">{o.lines.length}</TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(orderTotal(o), 0)}
                      </TableCell>
                      <TableCell className="w-48">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                pct === 100 ? "bg-present" : "bg-hue",
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="figure w-20 text-right text-xs text-muted-foreground">
                            {orderReceivedQty(o)}/{orderOrderedQty(o)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_BADGE_VARIANT[o.status]}>
                          {STATUS_LABEL[o.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Button variant="outline" size="sm" disabled={!isReceivable(o)}>
                          <PackageCheck className="h-4 w-4" />
                          Receive
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Reorder Suggestions</CardTitle>
            <CardDescription>
              Items at or below their reorder point, topped back up to twice the reorder level
              and costed against the preferred supplier.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Item</TableHead>
                    <TableHead className="text-right">On Hand</TableHead>
                    <TableHead className="text-right">Reorder Level</TableHead>
                    <TableHead className="text-right">Suggested Qty</TableHead>
                    <TableHead>Preferred Supplier</TableHead>
                    <TableHead className="pr-5 text-right">Est. Cost</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suggestions.map((s) => (
                    <TableRow key={s.itemId} className="bg-absent-muted/40">
                      <TableCell className="pl-5 text-sm font-medium">
                        {itemLabel(s.itemId)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-absent-ink">
                        {s.onHand}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {s.reorderLevel}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {s.suggestedQty}
                      </TableCell>
                      <TableCell className="text-sm">{supplierName(s.supplierId)}</TableCell>
                      <TableCell className="figure pr-5 text-right text-sm font-medium">
                        {peso(s.estimatedCost, 0)}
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
            <CardTitle>Supplier Price Comparison</CardTitle>
            <CardDescription>
              {comparisonItem
                ? `${comparisonItem.sku} — ${comparisonItem.name}: what each supplier quotes, and how long they take.`
                : "Quotes on file for the selected item."}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Supplier</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Lead Time</TableHead>
                    <TableHead>Last Purchased</TableHead>
                    <TableHead className="pr-5" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {comparison.map((q) => (
                    <TableRow key={q.supplierId}>
                      <TableCell className="pl-5 text-sm font-medium">
                        {supplierName(q.supplierId)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(q.unitPrice, 2)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {q.leadTimeDays} days
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {q.lastPurchased}
                      </TableCell>
                      <TableCell className="pr-5">
                        {q.unitPrice === bestPrice ? (
                          <Badge variant="present">Best Price</Badge>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
