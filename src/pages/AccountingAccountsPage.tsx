import { useMemo, useState } from "react";
import { BookOpen } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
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
  accounts,
  accountTypeBreakdown,
  type Account,
  type AccountType,
} from "@/entities/accounting";
import { peso, pesoK } from "@/shared/lib/currency";

const TYPE_LABELS: Record<AccountType, string> = {
  asset: "Asset",
  liability: "Liability",
  equity: "Equity",
  income: "Income",
  expense: "Expense",
};

const TYPE_BADGE_VARIANT: Record<
  AccountType,
  "present" | "absent" | "late" | "secondary"
> = {
  asset: "present",
  liability: "absent",
  equity: "secondary",
  income: "present",
  expense: "late",
};

const TYPES: AccountType[] = ["asset", "liability", "equity", "income", "expense"];

export default function AccountingAccountsPage() {
  useDocumentTitle("Chart of Accounts");
  const [typeFilter, setTypeFilter] = useState<"All" | AccountType>("All");
  const breakdown = accountTypeBreakdown();

  const filtered = useMemo(
    () => (typeFilter === "All" ? accounts : accounts.filter((a) => a.type === typeFilter)),
    [typeFilter],
  );

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Chart of Accounts"
        description={`${accounts.length} accounts across asset, liability, equity, income, and expense.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {breakdown.map((b) => (
          <StatCard
            key={b.type}
            label={TYPE_LABELS[b.type]}
            value={pesoK(b.total)}
            icon={BookOpen}
            tone={b.type === "liability" || b.type === "expense" ? "absent" : "present"}
            hint={peso(b.total)}
          />
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Accounts</CardTitle>
            <Select
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v as "All" | AccountType)}
            >
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Types</SelectItem>
                {TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="pr-5 text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((a: Account) => (
                  <TableRow key={a.id}>
                    <TableCell className="figure pl-5 text-sm font-medium">
                      {a.code}
                    </TableCell>
                    <TableCell className="text-sm">{a.name}</TableCell>
                    <TableCell>
                      <Badge variant={TYPE_BADGE_VARIANT[a.type]}>{TYPE_LABELS[a.type]}</Badge>
                    </TableCell>
                    <TableCell className="figure pr-5 text-right text-sm font-medium">
                      {peso(a.balance, 0)}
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
