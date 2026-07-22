import { useMemo, useState } from "react";
import {
  Banknote,
  Eye,
  FilterX,
  HandCoins,
  PiggyBank,
  Plus,
  Search,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Input } from "@/shared/ui/input";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
import { EmptyState } from "@/shared/ui/EmptyState";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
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
  DEPARTMENTS as DEPARTMENT_LIST,
  LOAN_STATUSES,
  LOAN_TYPES,
  employeeById,
  loans,
  type Employee,
  type Loan,
  type LoanType,
} from "@/entities/payroll";
import { peso } from "@/shared/lib/currency";

const ALL = "All";

const loanIcon: Record<LoanType, typeof Banknote> = {
  "SSS Loan": Banknote,
  "Pag-IBIG Loan": PiggyBank,
  "Company Loan": Wallet,
  "Cash Advance": HandCoins,
};

type SortKey = "balance-desc" | "monthly-desc" | "progress-desc" | "recent" | "name";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "balance-desc", label: "Balance (high → low)" },
  { key: "monthly-desc", label: "Monthly (high → low)" },
  { key: "progress-desc", label: "Progress (most paid)" },
  { key: "recent", label: "Start date (recent)" },
  { key: "name", label: "Name (A–Z)" },
];

function progressPct(l: Loan): number {
  return l.principal > 0
    ? Math.round(((l.principal - l.balance) / l.principal) * 100)
    : 0;
}

/** startDate + termMonths → the scheduled payoff date (ISO). */
function payoffDate(l: Loan): string {
  const d = new Date(`${l.startDate}T00:00:00`);
  d.setMonth(d.getMonth() + l.termMonths);
  return d.toISOString().slice(0, 10);
}

function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function LoansPage() {
  useDocumentTitle("Loans & Deductions");

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>(ALL);
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [deptFilter, setDeptFilter] = useState<string>(ALL);
  const [sort, setSort] = useState<SortKey>("balance-desc");
  const [viewing, setViewing] = useState<Loan | null>(null);

  const activeAll = loans.filter((l) => l.status === "Active");
  const outstanding = activeAll.reduce((s, l) => s + l.balance, 0);
  const monthly = activeAll.reduce((s, l) => s + l.monthlyAmortization, 0);
  const advances = activeAll.filter((l) => l.type === "Cash Advance").length;

  const activeFilters =
    (query.trim() ? 1 : 0) +
    (typeFilter !== ALL ? 1 : 0) +
    (statusFilter !== ALL ? 1 : 0) +
    (deptFilter !== ALL ? 1 : 0);

  function clearFilters() {
    setQuery("");
    setTypeFilter(ALL);
    setStatusFilter(ALL);
    setDeptFilter(ALL);
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = loans
      .map((l) => ({ l, emp: employeeById(l.employeeId) }))
      .filter((r): r is { l: Loan; emp: Employee } => r.emp !== undefined)
      .filter(({ l, emp }) => {
        if (typeFilter !== ALL && l.type !== typeFilter) return false;
        if (statusFilter !== ALL && l.status !== statusFilter) return false;
        if (deptFilter !== ALL && emp.department !== deptFilter) return false;
        if (!q) return true;
        return (
          emp.fullName.toLowerCase().includes(q) ||
          emp.id.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q) ||
          l.type.toLowerCase().includes(q)
        );
      });

    switch (sort) {
      case "monthly-desc":
        list.sort((a, b) => b.l.monthlyAmortization - a.l.monthlyAmortization);
        break;
      case "progress-desc":
        list.sort((a, b) => progressPct(b.l) - progressPct(a.l));
        break;
      case "recent":
        list.sort((a, b) => b.l.startDate.localeCompare(a.l.startDate));
        break;
      case "name":
        list.sort((a, b) => a.emp.fullName.localeCompare(b.emp.fullName));
        break;
      default:
        list.sort((a, b) => b.l.balance - a.l.balance);
    }
    return list;
  }, [query, typeFilter, statusFilter, deptFilter, sort]);

  return (
    <>
      <PageHeader
        eyebrow="Deductions"
        title="Loans & Cash Advances"
        description="Track government loans, company loans, and cash advances with automatic amortization."
        actions={
          <Button>
            <Plus className="h-4 w-4" />
            New Loan
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active Loans" value={String(activeAll.length)} icon={Banknote} />
        <StatCard
          label="Total Outstanding"
          value={peso(outstanding, 0)}
          icon={Wallet}
          tone="absent"
        />
        <StatCard
          label="Monthly Amortization"
          value={peso(monthly, 0)}
          icon={PiggyBank}
          tone="primary"
        />
        <StatCard
          label="Cash Advances"
          value={String(advances)}
          icon={HandCoins}
          tone="late"
        />
      </div>

      {/* Filter bar */}
      <Card className="mt-4">
        <CardContent className="p-4">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search employee, ID, or loan ID…"
                className="h-10 pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              <FilterSelect
                label="Type"
                value={typeFilter}
                onChange={setTypeFilter}
                options={LOAN_TYPES}
                allLabel="All Types"
              />
              <FilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={LOAN_STATUSES}
                allLabel="All Statuses"
              />
              <FilterSelect
                label="Department"
                value={deptFilter}
                onChange={setDeptFilter}
                options={DEPARTMENT_LIST}
                allLabel="All Departments"
              />
              <FilterSelect
                label="Sort"
                value={sort}
                onChange={(v) => setSort(v as SortKey)}
                options={SORTS.map((s) => ({ value: s.key, label: s.label }))}
              />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Showing {rows.length} of {loans.length} loans
              {activeFilters
                ? ` · ${activeFilters} filter${activeFilters > 1 ? "s" : ""} active`
                : ""}
            </p>
            {activeFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <FilterX className="h-4 w-4" />
                Clear filters
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Search}
                title="No loans match"
                description="Try a broader search or clear the filters."
                action={
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Principal</TableHead>
                    <TableHead className="text-right">Monthly</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-5 text-right">View</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map(({ l, emp }) => {
                    const Icon = loanIcon[l.type];
                    const pct = progressPct(l);
                    return (
                      <TableRow key={l.id}>
                        <TableCell className="pl-5">
                          <div className="flex items-center gap-2.5">
                            <InitialsAvatar
                              initials={emp.initials}
                              hue={emp.hue}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {emp.fullName}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {l.id}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 text-sm">
                            <Icon className="h-4 w-4 text-muted-foreground" />
                            {l.type}
                          </span>
                        </TableCell>
                        <TableCell className="figure text-right text-sm">
                          {peso(l.principal, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm">
                          {peso(l.monthlyAmortization, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm font-medium">
                          {peso(l.balance, 0)}
                        </TableCell>
                        <TableCell className="w-40">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-hue"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="figure w-8 text-right text-xs text-muted-foreground">
                              {pct}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={l.status === "Active" ? "late" : "present"}>
                            {l.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setViewing(l)}
                            aria-label={`View ${l.id}`}
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <LoanDetailDialog loan={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

// ---------------------------------------------------------------------------

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[] | { value: string; label: string }[];
  allLabel?: string;
}) {
  const opts = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allLabel ? <SelectItem value={ALL}>{allLabel}</SelectItem> : null}
        {opts.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// ---------------------------------------------------------------------------

function LoanDetailDialog({
  loan,
  onClose,
}: {
  loan: Loan | null;
  onClose: () => void;
}) {
  const emp = loan ? employeeById(loan.employeeId) : undefined;
  return (
    <Dialog open={loan !== null} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-w-lg">
        {loan && emp ? <LoanDetail loan={loan} emp={emp} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function LoanDetail({ loan, emp }: { loan: Loan; emp: Employee }) {
  const Icon = loanIcon[loan.type];
  const paid = loan.principal - loan.balance;
  const pct = progressPct(loan);
  // Per-cutoff deduction: half the monthly amortization, capped at the balance.
  const perCutoff = Math.min(loan.monthlyAmortization / 2, loan.balance);
  const monthsLeft =
    loan.monthlyAmortization > 0
      ? Math.ceil(loan.balance / loan.monthlyAmortization)
      : 0;

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-4">
          <InitialsAvatar initials={emp.initials} hue={emp.hue} size="lg" />
          <div className="min-w-0">
            <DialogTitle>{emp.fullName}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              {emp.position} · {emp.department}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant="secondary">{loan.id}</Badge>
              <Badge variant={loan.status === "Active" ? "late" : "present"}>
                {loan.status}
              </Badge>
            </div>
          </div>
        </div>
      </DialogHeader>

      <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3">
        <Icon className="h-5 w-5 text-hue" aria-hidden />
        <span className="text-sm font-medium text-foreground">{loan.type}</span>
      </div>

      {/* Repayment progress */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            <span className="figure text-foreground">{peso(paid, 0)}</span> paid
          </span>
          <span className="figure">{pct}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-hue" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Principal" value={peso(loan.principal)} strong />
        <Field label="Outstanding balance" value={peso(loan.balance)} strong />
        <Field label="Monthly amortization" value={peso(loan.monthlyAmortization)} />
        <Field label="Per cutoff (÷2)" value={peso(perCutoff)} />
        <Field label="Term" value={`${loan.termMonths} months`} />
        <Field
          label="Est. cutoffs remaining"
          value={loan.status === "Completed" ? "—" : String(monthsLeft * 2)}
        />
        <Field label="Start date" value={fmtDate(loan.startDate)} />
        <Field label="Scheduled payoff" value={fmtDate(payoffDate(loan))} />
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Half the monthly amortization is deducted each cutoff and applied to the
        balance; the last deduction is capped so the loan closes cleanly at zero.
      </p>
    </>
  );
}

function Field({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p
        className={
          strong
            ? "figure truncate text-base font-semibold text-foreground"
            : "figure truncate text-sm text-foreground"
        }
      >
        {value}
      </p>
    </div>
  );
}
