import { AlertTriangle, HandCoins, Timer, Users } from "lucide-react";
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
  arAging,
  booksAsOf,
  daysPastDue,
  outstandingInvoices,
  overdueInvoices,
  receivablesByCustomer,
  totalOverdue,
  totalReceivable,
} from "@/entities/accounting";
import { peso, pesoK } from "@/shared/lib/currency";

/** Collection status is a function of how far past due the invoice is. */
function collectionStatus(days: number): {
  label: string;
  variant: "present" | "late" | "absent";
} {
  if (days <= 0) return { label: "On track", variant: "present" };
  if (days <= 30) return { label: "Follow up", variant: "late" };
  return { label: "Escalated", variant: "absent" };
}

export default function AccountingReceivablesPage() {
  useDocumentTitle("Receivables (AR)");

  const aging = arAging();
  const agingMax = Math.max(...aging.map((b) => b.amount), 1);
  const customers = receivablesByCustomer();
  const avgDaysOutstanding = Math.round(
    outstandingInvoices.reduce((sum, i) => sum + Math.max(0, daysPastDue(i.dueDate)), 0) /
      Math.max(1, outstandingInvoices.length),
  );

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Receivables (AR)"
        description={`Customer ledger and aging as of ${booksAsOf} — ${outstandingInvoices.length} open invoices across ${customers.length} customers.`}
        actions={
          <Button variant="outline">
            <HandCoins className="h-4 w-4" />
            Record Collection
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Receivable"
          value={pesoK(totalReceivable)}
          icon={HandCoins}
          tone="primary"
          hint={peso(totalReceivable, 0)}
        />
        <StatCard
          label="Overdue"
          value={pesoK(totalOverdue)}
          icon={AlertTriangle}
          tone="absent"
          hint={`${overdueInvoices.length} invoices past due`}
        />
        <StatCard
          label="Avg. Days Outstanding"
          value={String(avgDaysOutstanding)}
          icon={Timer}
          tone="late"
          hint="Across open invoices"
        />
        <StatCard
          label="Customers with Balance"
          value={String(customers.length)}
          icon={Users}
          tone="present"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Aging Buckets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {aging.map((bucket) => (
              <div key={bucket.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{bucket.label}</span>
                  <span className="figure font-medium">
                    {peso(bucket.amount, 0)}{" "}
                    <span className="figure text-xs text-muted-foreground">
                      ({bucket.count})
                    </span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    aria-hidden
                    className="h-full rounded-full bg-hue"
                    style={{ width: `${(bucket.amount / agingMax) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm font-medium">
              <span>Total</span>
              <span className="figure">{peso(totalReceivable, 0)}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Outstanding by Customer</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Customer</TableHead>
                    <TableHead className="text-right">Invoices</TableHead>
                    <TableHead className="text-right">Outstanding</TableHead>
                    <TableHead className="text-right">Overdue</TableHead>
                    <TableHead className="pr-5 text-right">Oldest (days)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((c) => (
                    <TableRow key={c.customer}>
                      <TableCell className="pl-5 text-sm font-medium">
                        {c.customer}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {c.invoices.length}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(c.outstanding, 0)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm",
                          c.overdue > 0 ? "text-absent-ink" : "text-muted-foreground",
                        )}
                      >
                        {peso(c.overdue, 0)}
                      </TableCell>
                      <TableCell className="figure pr-5 text-right text-sm">
                        {c.oldestDays}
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
          <CardTitle>AR Ledger</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Invoice</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Days Outstanding</TableHead>
                  <TableHead>Aging</TableHead>
                  <TableHead className="pr-5">Collection</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...outstandingInvoices]
                  .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                  .map((inv) => {
                    const days = daysPastDue(inv.dueDate);
                    const status = collectionStatus(days);
                    return (
                      <TableRow key={inv.id}>
                        <TableCell className="pl-5 text-sm font-medium">
                          {inv.number}
                        </TableCell>
                        <TableCell className="text-sm">{inv.customer}</TableCell>
                        <TableCell className="figure text-sm text-muted-foreground">
                          {inv.issueDate}
                        </TableCell>
                        <TableCell className="figure text-sm text-muted-foreground">
                          {inv.dueDate}
                        </TableCell>
                        <TableCell className="figure text-right text-sm font-medium">
                          {peso(inv.amount, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm">
                          {days > 0 ? days : "—"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {agingBucketLabel(inv.dueDate)}
                        </TableCell>
                        <TableCell className="pr-5">
                          <Badge variant={status.variant}>{status.label}</Badge>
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
