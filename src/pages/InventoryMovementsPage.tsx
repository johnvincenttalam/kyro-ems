import { PageHeader } from "@/shared/ui/PageHeader";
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
import { movements, itemLabel, type StockMovement } from "@/entities/inventory";

const TYPE_LABEL: Record<StockMovement["type"], string> = {
  in: "In",
  out: "Out",
  transfer: "Transfer",
  adjustment: "Adjustment",
};

const TYPE_BADGE_VARIANT: Record<
  StockMovement["type"],
  "present" | "secondary" | "default" | "late"
> = {
  in: "present",
  out: "secondary",
  transfer: "default",
  adjustment: "late",
};

export default function InventoryMovementsPage() {
  useDocumentTitle("Stock Movements");

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Purchasing"
        title="Stock Movements"
        description={`${movements.length} stock movements recorded across receipts, issues, transfers, and adjustments.`}
      />

      <Card className="mt-4">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Item</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="pr-5">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="pl-5 text-sm font-medium">
                      {itemLabel(m.itemId)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={TYPE_BADGE_VARIANT[m.type]}>{TYPE_LABEL[m.type]}</Badge>
                    </TableCell>
                    <TableCell className="figure text-right text-sm">
                      {m.quantity}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{m.reason}</TableCell>
                    <TableCell className="figure pr-5 text-sm">{m.date}</TableCell>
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
