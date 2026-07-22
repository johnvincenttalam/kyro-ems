import { AlertTriangle, Boxes, Package } from "lucide-react";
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
import { cn } from "@/shared/lib/utils";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { items, isLowStock, lowStockItems, stockValue } from "@/entities/inventory";
import { peso, pesoK } from "@/shared/lib/currency";

export default function InventoryItemsPage() {
  useDocumentTitle("Items");
  const lowStock = lowStockItems();

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Purchasing"
        title="Items / Stock"
        description={`${items.length} items on hand across every warehouse — ${lowStock.length} at or below reorder level.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Items"
          value={String(items.length)}
          icon={Package}
          tone="primary"
          hint="SKUs tracked"
        />
        <StatCard
          label="Low Stock Items"
          value={String(lowStock.length)}
          icon={AlertTriangle}
          tone="absent"
          hint="At or below reorder level"
        />
        <StatCard
          label="Total Stock Value"
          value={pesoK(stockValue())}
          icon={Boxes}
          tone="present"
          hint={peso(stockValue())}
        />
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>UOM</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Reorder Level</TableHead>
                  <TableHead className="text-right">Unit Cost</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const low = isLowStock(item);
                  return (
                    <TableRow key={item.id} className={cn(low && "bg-absent-muted/40")}>
                      <TableCell className="pl-5 text-sm font-medium">{item.sku}</TableCell>
                      <TableCell className="text-sm">{item.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{item.category}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{item.uom}</TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {item.reorderLevel}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(item.unitCost, 2)}
                      </TableCell>
                      <TableCell className="text-sm">{item.warehouse}</TableCell>
                      <TableCell className="pr-5">
                        {low ? (
                          <Badge variant="absent">Low Stock</Badge>
                        ) : (
                          <Badge variant="present">OK</Badge>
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
