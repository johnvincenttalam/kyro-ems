import {
  Banknote,
  Car,
  Landmark,
  Pencil,
  Receipt,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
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
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  booksAsOf,
  expenseVouchers,
  pendingVouchers,
  totalDisbursed,
  totalExpenseVat,
  totalExpenseWithholding,
  type ExpenseSource,
  type ExpenseStatus,
  type ExpenseVoucher,
  type PaymentMethod,
} from "@/entities/accounting";
import { peso, pesoK } from "@/shared/lib/currency";

const STATUS_LABEL: Record<ExpenseStatus, string> = {
  draft: "Draft",
  approved: "Approved",
  released: "Released",
};

const STATUS_VARIANT: Record<ExpenseStatus, "secondary" | "late" | "present"> = {
  draft: "secondary",
  approved: "late",
  released: "present",
};

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cheque: "Cheque",
  bank: "Bank Transfer",
  cash: "Cash",
};

const METHOD_ICON: Record<PaymentMethod, LucideIcon> = {
  cheque: Receipt,
  bank: Landmark,
  cash: Banknote,
};

const SOURCE_ICON: Record<ExpenseSource, LucideIcon> = {
  manual: Pencil,
  fleet: Car,
  payroll: Users,
};

const SOURCE_LABEL: Record<ExpenseSource, string> = {
  manual: "Manual",
  fleet: "Auto-posted from Fleet",
  payroll: "Auto-posted from Payroll",
};

/** Fleet posts fuel and repair vouchers; Payroll posts the net-pay voucher. */
function SourceMarker({ voucher }: { voucher: ExpenseVoucher }) {
  const Icon = SOURCE_ICON[voucher.source];
  const auto = voucher.source !== "manual";

  if (!auto) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3 shrink-0" aria-hidden />
        {SOURCE_LABEL[voucher.source]}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-present-muted px-2 py-0.5 text-xs font-medium text-present-ink">
      <Icon className="h-3 w-3 shrink-0" aria-hidden />
      {SOURCE_LABEL[voucher.source]}
      {voucher.sourceRef ? (
        <span className="figure">({voucher.sourceRef})</span>
      ) : null}
    </span>
  );
}

export default function AccountingExpensesPage() {
  useDocumentTitle("Expenses & Disbursements");

  const totalAmount = expenseVouchers.reduce((sum, v) => sum + v.amount, 0);
  const autoPosted = expenseVouchers.filter((v) => v.source !== "manual").length;

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Expenses & Disbursements"
        description={`${expenseVouchers.length} disbursement vouchers as of ${booksAsOf} — ${autoPosted} posted automatically by Fleet and Payroll.`}
        actions={
          <Button variant="outline">
            <Wallet className="h-4 w-4" />
            New Voucher
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Expenses"
          value={pesoK(totalAmount)}
          icon={Wallet}
          tone="primary"
          hint={`Net of VAT — ${peso(totalAmount, 0)}`}
        />
        <StatCard
          label="Released Disbursements"
          value={pesoK(totalDisbursed)}
          icon={Banknote}
          tone="present"
          hint={peso(totalDisbursed, 0)}
        />
        <StatCard
          label="Pending Approval"
          value={String(pendingVouchers.length)}
          icon={Receipt}
          tone="late"
          hint="Draft or approved, not yet released"
        />
        <StatCard
          label="Withholding Tax"
          value={peso(totalExpenseWithholding, 0)}
          icon={Landmark}
          tone="absent"
          hint={`Input VAT: ${peso(totalExpenseVat, 0)}`}
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Disbursement Vouchers</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Voucher No.</TableHead>
                  <TableHead>Payee</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">VAT</TableHead>
                  <TableHead className="text-right">Withholding</TableHead>
                  <TableHead className="text-right">Net Paid</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Cheque No.</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-5">Source</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenseVouchers.map((v) => {
                  const MethodIcon = METHOD_ICON[v.method];
                  return (
                    <TableRow key={v.id}>
                      <TableCell className="pl-5 text-sm font-medium">{v.number}</TableCell>
                      <TableCell className="text-sm">{v.payee}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {v.category}
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {v.date}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(v.amount, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {peso(v.vat, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {peso(v.withholdingTax, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(v.netPaid, 0)}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-sm">
                          <MethodIcon
                            className="h-4 w-4 shrink-0 text-muted-foreground"
                            aria-hidden
                          />
                          {METHOD_LABEL[v.method]}
                        </span>
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {v.chequeNo ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[v.status]}>
                          {STATUS_LABEL[v.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-5">
                        <SourceMarker voucher={v} />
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
