import { AlertTriangle, CreditCard, PackageCheck, Pencil, Truck } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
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
  agingBucketLabel,
  apAging,
  billOutstanding,
  booksAsOf,
  daysPastDue,
  openBills,
  overdueBills,
  supplierBills,
  totalOverduePayable,
  totalPayable,
  type BillStatus,
  type SupplierBill,
} from "@/entities/accounting";
import { peso, pesoK } from "@/shared/lib/currency";

const STATUS_LABEL: Record<BillStatus, string> = {
  unpaid: "Unpaid",
  partial: "Partial",
  paid: "Paid",
};

const STATUS_VARIANT: Record<BillStatus, "absent" | "late" | "present"> = {
  unpaid: "absent",
  partial: "late",
  paid: "present",
};

/**
 * Bills raised by Inventory & Purchasing land in AP on their own — a goods
 * receipt posts the payable. The marker tells the bookkeeper which rows they
 * never have to key in.
 */
function SourceMarker({ bill }: { bill: SupplierBill }) {
  if (bill.source === "inventory") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-present-muted px-2 py-0.5 text-xs font-medium text-present-ink">
        <PackageCheck className="h-3 w-3 shrink-0" aria-hidden />
        Auto-posted from Inventory ({bill.sourceRef})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Pencil className="h-3 w-3 shrink-0" aria-hidden />
      Manual
    </span>
  );
}

export default function AccountingPayablesPage() {
  useDocumentTitle("Payables (AP)");

  const aging = apAging();
  const autoPosted = supplierBills.filter((b) => b.source === "inventory").length;
  const supplierCount = new Set(openBills.map((b) => b.supplier)).size;

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Payables (AP)"
        description={`Supplier bills as of ${booksAsOf} — ${openBills.length} open across ${supplierCount} suppliers. Purchase orders and goods receipts auto-post to accounts payable.`}
        actions={
          <Button variant="outline">
            <CreditCard className="h-4 w-4" />
            Schedule Payment
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Payable"
          value={pesoK(totalPayable)}
          icon={CreditCard}
          tone="primary"
          hint={peso(totalPayable, 0)}
        />
        <StatCard
          label="Overdue"
          value={pesoK(totalOverduePayable)}
          icon={AlertTriangle}
          tone="absent"
          hint={`${overdueBills.length} bills past due`}
        />
        <StatCard
          label="Open Bills"
          value={String(openBills.length)}
          icon={Truck}
          tone="late"
          hint="Unpaid or partially paid"
        />
        <StatCard
          label="Auto-posted from Inventory"
          value={String(autoPosted)}
          icon={PackageCheck}
          tone="present"
          hint="Raised by a goods receipt"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>AP Aging</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {aging.map((bucket) => (
              <div key={bucket.label} className="rounded-lg border border-border p-3">
                <p className="text-xs font-medium text-muted-foreground">{bucket.label}</p>
                <p className="figure mt-1 text-lg font-semibold">
                  {peso(bucket.amount, 0)}
                </p>
                <p className="figure mt-0.5 text-xs text-muted-foreground">
                  {bucket.count} bills
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Supplier Bills</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Bill No.</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>PO Reference</TableHead>
                  <TableHead>Bill Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead>Aging</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-5">Source</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {supplierBills.map((bill) => {
                  const balance = billOutstanding(bill);
                  const late = bill.status !== "paid" && daysPastDue(bill.dueDate) > 0;
                  return (
                    <TableRow
                      key={bill.id}
                      className={cn(late && "bg-absent-muted/40")}
                    >
                      <TableCell className="pl-5 text-sm font-medium">
                        {bill.number}
                      </TableCell>
                      <TableCell className="text-sm">{bill.supplier}</TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {bill.poReference ?? "—"}
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {bill.billDate}
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {bill.dueDate}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(bill.amount, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(balance, 0)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {bill.status === "paid" ? "—" : agingBucketLabel(bill.dueDate)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[bill.status]}>
                          {STATUS_LABEL[bill.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-5">
                        <SourceMarker bill={bill} />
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
