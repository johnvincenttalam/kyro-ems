import { Fragment, useState } from "react";
import { CheckCircle2, Download, FileBarChart, Landmark, TrendingUp, Wallet } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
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
import { cn } from "@/shared/lib/utils";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  balanceSheet,
  booksAsOf,
  cashFlow,
  incomeStatement,
  type StatementLine,
} from "@/entities/accounting";
import { peso, pesoK } from "@/shared/lib/currency";

type StatementTab = "income" | "balance" | "cashflow";

const TABS: { value: StatementTab; label: string }[] = [
  { value: "income", label: "Income Statement" },
  { value: "balance", label: "Balance Sheet" },
  { value: "cashflow", label: "Cash Flow" },
];

const PERIODS = ["July 2026 (MTD)", "Q2 2026", "FY 2026 — to date"];

/** One line of a statement: a label on the left, a figure on the right. */
function LineRow({
  line,
  indent,
}: {
  line: StatementLine;
  indent?: boolean;
}) {
  return (
    <TableRow>
      <TableCell className={cn("text-sm", indent ? "pl-9" : "pl-5 font-medium")}>
        {line.label}
      </TableCell>
      <TableCell className="figure pr-5 text-right text-sm">
        {peso(line.amount, 0)}
      </TableCell>
    </TableRow>
  );
}

function TotalRow({
  label,
  amount,
  emphasis,
}: {
  label: string;
  amount: number;
  emphasis?: boolean;
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        className={cn(
          "border-t border-border pl-5 text-sm font-semibold",
          emphasis && "text-base",
        )}
      >
        {label}
      </TableCell>
      <TableCell
        className={cn(
          "figure border-t border-border pr-5 text-right text-sm font-semibold",
          emphasis && "text-base",
        )}
      >
        {peso(amount, 0)}
      </TableCell>
    </TableRow>
  );
}

function SectionRow({ label }: { label: string }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        colSpan={2}
        className="bg-muted/50 pl-5 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground"
      >
        {label}
      </TableCell>
    </TableRow>
  );
}

function IncomeStatementView() {
  const is = incomeStatement();
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-5">Account</TableHead>
          <TableHead className="pr-5 text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <SectionRow label="Revenue" />
        {is.revenue.map((l) => (
          <LineRow key={l.label} line={l} indent />
        ))}
        <TotalRow label="Total revenue" amount={is.totalRevenue} />

        <SectionRow label="Cost of sales" />
        {is.costOfSales.map((l) => (
          <LineRow key={l.label} line={l} indent />
        ))}
        <TotalRow label="Total cost of sales" amount={is.totalCostOfSales} />
        <TotalRow label="Gross profit" amount={is.grossProfit} />

        <SectionRow label="Operating expenses" />
        {is.operatingExpenses.map((l) => (
          <LineRow key={l.label} line={l} indent />
        ))}
        <TotalRow label="Total operating expenses" amount={is.totalOperatingExpenses} />
        <TotalRow label="Net income" amount={is.netIncome} emphasis />
      </TableBody>
    </Table>
  );
}

function BalanceSheetView() {
  const bs = balanceSheet();
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-5">Account</TableHead>
            <TableHead className="pr-5 text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <SectionRow label="Assets" />
          {bs.assets.map((l) => (
            <LineRow key={l.label} line={l} indent />
          ))}
          <TotalRow label="Total assets" amount={bs.totalAssets} emphasis />

          <SectionRow label="Liabilities" />
          {bs.liabilities.map((l) => (
            <LineRow key={l.label} line={l} indent />
          ))}
          <TotalRow label="Total liabilities" amount={bs.totalLiabilities} />

          <SectionRow label="Equity" />
          {bs.equity.map((l) => (
            <LineRow key={l.label} line={l} indent />
          ))}
          <TotalRow label="Total equity" amount={bs.totalEquity} />
          <TotalRow
            label="Total liabilities and equity"
            amount={bs.totalLiabilitiesAndEquity}
            emphasis
          />
        </TableBody>
      </Table>

      <div
        className={cn(
          "m-5 flex items-center gap-3 rounded-lg px-4 py-3",
          bs.balanced ? "bg-present-muted" : "bg-absent-muted",
        )}
      >
        <CheckCircle2
          className={cn(
            "h-4 w-4 shrink-0",
            bs.balanced ? "text-present" : "text-absent",
          )}
          aria-hidden
        />
        <p
          className={cn(
            "text-sm font-medium",
            bs.balanced ? "text-present-ink" : "text-absent-ink",
          )}
        >
          {bs.balanced ? "Balanced — " : "Out of balance — "}
          <span className="figure">
            {peso(bs.totalAssets, 0)} assets = {peso(bs.totalLiabilitiesAndEquity, 0)}{" "}
            liabilities and equity
          </span>
        </p>
      </div>
    </>
  );
}

function CashFlowView() {
  const cf = cashFlow();
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-5">Activity</TableHead>
          <TableHead className="pr-5 text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {cf.sections.map((section) => (
          <Fragment key={section.label}>
            <SectionRow label={section.label} />
            {section.lines.map((l) => (
              <LineRow key={l.label} line={l} indent />
            ))}
            <TotalRow
              label={`Net cash from ${section.label.toLowerCase()}`}
              amount={section.subtotal}
            />
          </Fragment>
        ))}
        <TotalRow label="Net change in cash" amount={cf.netChange} emphasis />
        <LineRow line={{ label: "Cash at beginning of period", amount: cf.beginningCash }} />
        <TotalRow label="Cash at end of period" amount={cf.endingCash} emphasis />
      </TableBody>
    </Table>
  );
}

export default function AccountingStatementsPage() {
  useDocumentTitle("Financial Statements");

  const [tab, setTab] = useState<StatementTab>("income");
  const [period, setPeriod] = useState(PERIODS[2]);

  const is = incomeStatement();
  const bs = balanceSheet();
  const cf = cashFlow();

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Financial Statements"
        description={`Income statement, balance sheet, and cash flow derived from the posted books as of ${booksAsOf}.`}
        actions={
          <>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERIODS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Download className="h-4 w-4" />
              Export
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={pesoK(is.totalRevenue)}
          icon={TrendingUp}
          tone="present"
          hint={peso(is.totalRevenue, 0)}
        />
        <StatCard
          label="Net Income"
          value={pesoK(is.netIncome)}
          icon={FileBarChart}
          tone={is.netIncome >= 0 ? "present" : "absent"}
          hint={peso(is.netIncome, 0)}
        />
        <StatCard
          label="Total Assets"
          value={pesoK(bs.totalAssets)}
          icon={Landmark}
          tone="primary"
          hint={bs.balanced ? "Assets = liabilities + equity" : "Out of balance"}
        />
        <StatCard
          label="Cash at Period End"
          value={pesoK(cf.endingCash)}
          icon={Wallet}
          tone="primary"
          hint={`Net change: ${peso(cf.netChange, 0)}`}
        />
      </div>

      <div
        className="mt-4 inline-flex rounded-lg border border-border bg-card p-1"
        role="radiogroup"
        aria-label="Statement"
      >
        {TABS.map((t) => (
          <button
            key={t.value}
            role="radio"
            aria-checked={tab === t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tab === t.value
                ? "bg-primary text-primary-foreground shadow-soft"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card className="mt-3">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>{TABS.find((t) => t.value === tab)?.label}</CardTitle>
          <Badge variant="outline" className="figure">
            {period}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            {tab === "income" ? <IncomeStatementView /> : null}
            {tab === "balance" ? <BalanceSheetView /> : null}
            {tab === "cashflow" ? <CashFlowView /> : null}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
