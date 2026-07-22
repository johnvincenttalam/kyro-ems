import { AlertTriangle, Receipt, Wallet } from "lucide-react";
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
  invoices,
  overdueInvoices,
  totalOverdue,
  totalReceivable,
  type Invoice,
  type InvoiceStatus,
} from "@/entities/accounting";
import { peso } from "@/shared/lib/currency";

const STATUS_BADGE_VARIANT: Record<InvoiceStatus, "secondary" | "default" | "present" | "absent"> = {
  draft: "secondary",
  sent: "default",
  paid: "present",
  overdue: "absent",
};

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  paid: "Paid",
  overdue: "Overdue",
};

export default function AccountingInvoicesPage() {
  useDocumentTitle("Invoices");
  const draftCount = invoices.filter((i) => i.status === "draft").length;
  const customerCount = new Set(invoices.map((i) => i.customer)).size;

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Invoices / Accounts Receivable"
        description={`${invoices.length} invoices issued to ${customerCount} customers.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Receivable"
          value={peso(totalReceivable, 0)}
          icon={Wallet}
          tone="primary"
          hint="Sent + overdue"
        />
        <StatCard
          label="Overdue Invoices"
          value={String(overdueInvoices.length)}
          icon={AlertTriangle}
          tone="absent"
          hint={peso(totalOverdue, 0)}
        />
        <StatCard label="Draft Invoices" value={String(draftCount)} icon={Receipt} tone="late" />
        <StatCard label="Total Invoices" value={String(invoices.length)} icon={Receipt} tone="present" />
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv: Invoice) => (
                  <TableRow key={inv.id}>
                    <TableCell className="pl-5 text-sm font-medium">{inv.number}</TableCell>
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
                    <TableCell className="pr-5">
                      <Badge variant={STATUS_BADGE_VARIANT[inv.status]}>
                        {STATUS_LABEL[inv.status]}
                      </Badge>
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
