import {
  AlertTriangle,
  ClipboardCheck,
  Link2,
  Plus,
  ScanLine,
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
  goodsReceipts,
  itemBarcode,
  itemById,
  mismatchedReceipts,
  postedReceipts,
  postedToApValue,
  receiptValue,
  receiptVariance,
  supplierById,
  type GoodsReceiptStatus,
  type ReceiptCondition,
  type ThreeWayMatch,
} from "@/entities/inventory";
import { peso, pesoK } from "@/shared/lib/currency";

const STATUS_LABEL: Record<GoodsReceiptStatus, string> = {
  draft: "Draft",
  posted: "Posted",
};

const STATUS_BADGE_VARIANT: Record<GoodsReceiptStatus, "secondary" | "present"> = {
  draft: "secondary",
  posted: "present",
};

const MATCH_LABEL: Record<ThreeWayMatch, string> = {
  matched: "3-Way Matched",
  mismatch: "Mismatch",
  pending: "Awaiting Invoice",
};

const MATCH_BADGE_VARIANT: Record<ThreeWayMatch, "present" | "absent" | "late"> = {
  matched: "present",
  mismatch: "absent",
  pending: "late",
};

const CONDITION_LABEL: Record<ReceiptCondition, string> = {
  good: "Good",
  damaged: "Damaged",
  short: "Short",
};

const CONDITION_BADGE_VARIANT: Record<ReceiptCondition, "present" | "absent" | "late"> = {
  good: "present",
  damaged: "absent",
  short: "late",
};

function supplierName(id: string): string {
  return supplierById(id)?.name ?? id;
}

export default function InventoryGrnPage() {
  useDocumentTitle("Goods Receipt");

  const draftCount = goodsReceipts.length - postedReceipts.length;

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Purchasing"
        title="Goods Receipt (GRN)"
        description={`${goodsReceipts.length} goods receipts matched against their purchase orders and supplier invoices. Posting a GRN auto-raises the Accounts Payable bill in Accounting.`}
        actions={
          <>
            <Button variant="outline">
              <ScanLine className="h-4 w-4" />
              Scan Barcode
            </Button>
            <Button>
              <Plus className="h-4 w-4" />
              New GRN
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Goods Receipts"
          value={String(goodsReceipts.length)}
          icon={ClipboardCheck}
          tone="primary"
          hint={`${draftCount} still in draft`}
        />
        <StatCard
          label="Posted to AP"
          value={String(postedReceipts.length)}
          icon={Wallet}
          tone="present"
          hint={`${peso(postedToApValue(), 0)} billed`}
        />
        <StatCard
          label="Three-Way Mismatches"
          value={String(mismatchedReceipts.length)}
          icon={AlertTriangle}
          tone="absent"
          hint="PO ↔ GRN ↔ Invoice disagree"
        />
        <StatCard
          label="Value Received"
          value={pesoK(postedToApValue())}
          icon={Link2}
          tone="late"
          hint="Posted receipts only"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Goods Receipts</CardTitle>
          <CardDescription>
            Every posted GRN carries its three-way match verdict and the Accounts Payable bill it
            raised in Accounting.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">GRN No.</TableHead>
                  <TableHead>PO Reference</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead>Received By</TableHead>
                  <TableHead className="text-right">Lines</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                  <TableHead>3-Way Match</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-5">Accounts Payable</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {goodsReceipts.map((g) => (
                  <TableRow key={g.id}>
                    <TableCell className="figure pl-5 text-sm font-medium">{g.id}</TableCell>
                    <TableCell className="figure text-sm text-muted-foreground">
                      {g.orderId}
                    </TableCell>
                    <TableCell className="text-sm">{supplierName(g.supplierId)}</TableCell>
                    <TableCell className="figure text-sm">{g.receivedDate}</TableCell>
                    <TableCell className="text-sm">{g.receivedBy}</TableCell>
                    <TableCell className="figure text-right text-sm">{g.lines.length}</TableCell>
                    <TableCell className="figure text-right text-sm font-medium">
                      {peso(receiptValue(g), 0)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={MATCH_BADGE_VARIANT[g.match]}>
                        <Link2 className="h-3.5 w-3.5" aria-hidden />
                        {MATCH_LABEL[g.match]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE_VARIANT[g.status]}>
                        {STATUS_LABEL[g.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-5">
                      {g.apBillRef ? (
                        <span className="inline-flex flex-col gap-1">
                          <Badge variant="present">Posted to AP</Badge>
                          <span className="figure text-xs text-muted-foreground">
                            {g.apBillRef}
                          </span>
                        </span>
                      ) : (
                        <Badge variant="outline">Not posted</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Receipt Lines &amp; Delivery Matching</CardTitle>
          <CardDescription>
            Ordered vs received, line by line. Scan the item barcode at the dock to book the
            quantity against its purchase order.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">GRN No.</TableHead>
                  <TableHead>Barcode</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Qty Ordered</TableHead>
                  <TableHead className="text-right">Qty Received</TableHead>
                  <TableHead className="text-right">Variance</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead className="pr-5 text-right">Scan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {goodsReceipts.flatMap((g) =>
                  g.lines.map((line) => {
                    const item = itemById(line.itemId);
                    const variance = receiptVariance(line);
                    return (
                      <TableRow
                        key={`${g.id}-${line.itemId}`}
                        className={cn(variance !== 0 && "bg-absent-muted/40")}
                      >
                        <TableCell className="figure pl-5 text-sm font-medium">{g.id}</TableCell>
                        <TableCell className="figure text-sm text-muted-foreground">
                          {itemBarcode(line.itemId)}
                        </TableCell>
                        <TableCell className="text-sm font-medium">
                          {item?.sku ?? line.itemId}
                        </TableCell>
                        <TableCell className="text-sm">{item?.name ?? line.itemId}</TableCell>
                        <TableCell className="figure text-right text-sm">
                          {line.orderedQty}
                        </TableCell>
                        <TableCell className="figure text-right text-sm font-medium">
                          {line.receivedQty}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "figure text-right text-sm font-medium",
                            variance < 0 ? "text-absent-ink" : "text-muted-foreground",
                          )}
                        >
                          {variance > 0 ? `+${variance}` : variance}
                        </TableCell>
                        <TableCell>
                          <Badge variant={CONDITION_BADGE_VARIANT[line.condition]}>
                            {CONDITION_LABEL[line.condition]}
                          </Badge>
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Scan barcode for ${item?.name ?? line.itemId}`}
                          >
                            <ScanLine className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  }),
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Three-Way Match &amp; Accounts Payable</CardTitle>
          <CardDescription>
            PO ↔ GRN ↔ supplier invoice, side by side. A posted GRN auto-posts to Accounts
            Payable in Accounting — the bill reference is the audit trail back.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">GRN No.</TableHead>
                  <TableHead>Purchase Order</TableHead>
                  <TableHead>Supplier Invoice</TableHead>
                  <TableHead>Verdict</TableHead>
                  <TableHead className="text-right">Value Received</TableHead>
                  <TableHead className="pr-5">AP Bill</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {goodsReceipts.map((g) => (
                  <TableRow key={g.id}>
                    <TableCell className="figure pl-5 text-sm font-medium">{g.id}</TableCell>
                    <TableCell className="figure text-sm">{g.orderId}</TableCell>
                    <TableCell className="figure text-sm text-muted-foreground">
                      {g.invoiceRef ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={MATCH_BADGE_VARIANT[g.match]}>{MATCH_LABEL[g.match]}</Badge>
                    </TableCell>
                    <TableCell className="figure text-right text-sm font-medium">
                      {peso(receiptValue(g), 0)}
                    </TableCell>
                    <TableCell className="pr-5">
                      {g.apBillRef ? (
                        <span className="figure text-sm">{g.apBillRef}</span>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          Posts on GRN approval
                        </span>
                      )}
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
