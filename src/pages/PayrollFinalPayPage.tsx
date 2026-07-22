import { useMemo, useState } from "react";
import {
  CalendarPlus,
  FilterX,
  Gift,
  Pencil,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Input } from "@/shared/ui/input";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
import { EmptyState } from "@/shared/ui/EmptyState";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { toast } from "@/shared/lib/toast";
import { cn } from "@/shared/lib/utils";
import {
  DEPARTMENTS as DEPARTMENT_LIST,
  THIRTEENTH_MONTH_TAX_EXEMPT_CAP,
  THIRTEENTH_RELEASE_STATUSES,
  bulkReleaseThirteenth,
  employeeById,
  finalPayRecords,
  setThirteenthReleases,
  updateThirteenth,
  useThirteenth,
  type ClearanceStatus,
  type Employee,
  type ThirteenthRelease,
  type ThirteenthReleaseStatus,
  type ThirteenthRow,
} from "@/entities/payroll";
import { peso, pesoK } from "@/shared/lib/currency";

const ALL = "All";

const clearanceVariant: Record<
  ClearanceStatus,
  "present" | "late" | "absent" | "secondary"
> = {
  Released: "present",
  Cleared: "present",
  "In Progress": "late",
  Pending: "absent",
};

const releaseVariant: Record<ThirteenthReleaseStatus, "present" | "late" | "absent"> = {
  Released: "present",
  Partial: "late",
  Unpaid: "absent",
};

type SortKey = "name" | "due-desc" | "remaining-desc" | "excess-desc";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "name", label: "Name (A–Z)" },
  { key: "due-desc", label: "13th month due (high)" },
  { key: "remaining-desc", label: "Remaining (high)" },
  { key: "excess-desc", label: "Taxable excess (high)" },
];

function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
}

export default function PayrollFinalPayPage() {
  useDocumentTitle("13th Month & Final Pay");
  const rows = useThirteenth();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [deptFilter, setDeptFilter] = useState<string>(ALL);
  const [overCapOnly, setOverCapOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("name");
  const [editing, setEditing] = useState<ThirteenthRow | null>(null);
  const [releasing, setReleasing] = useState(false);

  const activeFilters =
    (query.trim() ? 1 : 0) +
    (statusFilter !== ALL ? 1 : 0) +
    (deptFilter !== ALL ? 1 : 0) +
    (overCapOnly ? 1 : 0);

  function clearFilters() {
    setQuery("");
    setStatusFilter(ALL);
    setDeptFilter(ALL);
    setOverCapOnly(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows
      .map((r) => ({ r, emp: employeeById(r.employeeId) }))
      .filter((x): x is { r: ThirteenthRow; emp: Employee } => x.emp !== undefined)
      .filter(({ r, emp }) => {
        if (statusFilter !== ALL && r.status !== statusFilter) return false;
        if (deptFilter !== ALL && emp.department !== deptFilter) return false;
        if (overCapOnly && r.taxableExcess <= 0) return false;
        if (!q) return true;
        return (
          emp.fullName.toLowerCase().includes(q) ||
          emp.id.toLowerCase().includes(q)
        );
      });
    switch (sort) {
      case "due-desc":
        list.sort((a, b) => b.r.amountDue - a.r.amountDue);
        break;
      case "remaining-desc":
        list.sort((a, b) => b.r.remaining - a.r.remaining);
        break;
      case "excess-desc":
        list.sort((a, b) => b.r.taxableExcess - a.r.taxableExcess);
        break;
      default:
        list.sort((a, b) => a.emp.fullName.localeCompare(b.emp.fullName));
    }
    return list;
  }, [rows, query, statusFilter, deptFilter, overCapOnly, sort]);

  const summary = useMemo(() => {
    let accrued = 0,
      released = 0,
      remaining = 0,
      overCap = 0,
      excess = 0;
    for (const r of rows) {
      accrued += r.amountDue;
      released += r.released;
      remaining += r.remaining;
      if (r.taxableExcess > 0) {
        overCap += 1;
        excess += r.taxableExcess;
      }
    }
    return { accrued, released, remaining, overCap, excess };
  }, [rows]);

  // Bulk release targets the current filtered view — release only who's shown.
  const releasable = filtered.filter(({ r }) => r.remaining > 0);

  return (
    <>
      <PageHeader
        eyebrow="Statutory Benefits"
        title="13th Month & Final Pay"
        description="13th month accrued per employee, released on the dates the company actually pays it — split it (half mid-year, half December) or release in full. Plus final pay for separated employees."
        actions={
          <Button onClick={() => setReleasing(true)}>
            <Gift className="h-4 w-4" />
            Release 13th Month
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="13th Month Accrued"
          value={pesoK(summary.accrued)}
          icon={Gift}
          tone="primary"
          hint={peso(summary.accrued)}
        />
        <StatCard
          label="Released"
          value={pesoK(summary.released)}
          icon={CalendarPlus}
          tone="present"
          hint={peso(summary.released)}
        />
        <StatCard
          label="Remaining"
          value={pesoK(summary.remaining)}
          icon={Wallet}
          tone="late"
          hint={peso(summary.remaining)}
        />
        <StatCard
          label="Above the ₱90K Cap"
          value={String(summary.overCap)}
          icon={ShieldCheck}
          tone="absent"
          hint={`${peso(summary.excess)} taxable excess`}
        />
      </div>

      {/* (a) 13th month computation + releases */}
      <Card className="mt-4">
        <CardHeader className="space-y-3">
          <div className="space-y-1.5">
            <CardTitle>13th Month Computation & Releases</CardTitle>
            <CardDescription>
              Total basic salary earned in the year ÷ 12. Tax-exempt up to{" "}
              <span className="figure">
                {peso(THIRTEENTH_MONTH_TAX_EXEMPT_CAP, 0)}
              </span>{" "}
              combined with other benefits; the excess is taxable. Release it on
              any date — in one payment or several.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or ID…"
                className="h-10 pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex">
              <FilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={THIRTEENTH_RELEASE_STATUSES as unknown as string[]}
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
              <Button
                type="button"
                variant={overCapOnly ? "default" : "outline"}
                onClick={() => setOverCapOnly((v) => !v)}
                aria-pressed={overCapOnly}
              >
                <ShieldCheck className="h-4 w-4" />
                Over cap
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Showing {filtered.length} of {rows.length} employees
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
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Search}
                title="No employees match"
                description="Try a broader search or clear the filters."
                action={
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="max-h-[560px] overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Employee</TableHead>
                    <TableHead className="text-right">Months</TableHead>
                    <TableHead className="text-right">13th month due</TableHead>
                    <TableHead className="text-right">Released</TableHead>
                    <TableHead className="text-right">Remaining</TableHead>
                    <TableHead className="text-right">Other benefits</TableHead>
                    <TableHead className="text-right">Taxable excess</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-5 text-right">Manage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(({ r, emp }) => (
                    <TableRow key={r.employeeId}>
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
                              {emp.id} · {emp.department}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {r.monthsWorked}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-semibold">
                        {peso(r.amountDue, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-present-ink">
                        {r.released ? peso(r.released, 0) : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-late-ink">
                        {r.remaining ? peso(r.remaining, 0) : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {peso(r.otherBenefits, 0)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm",
                          r.taxableExcess > 0
                            ? "font-medium text-absent-ink"
                            : "text-muted-foreground",
                        )}
                      >
                        {r.taxableExcess > 0 ? peso(r.taxableExcess, 0) : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <Badge variant={releaseVariant[r.status]} className="w-fit">
                            {r.status}
                          </Badge>
                          {r.releases.length > 0 ? (
                            <span className="figure text-[11px] text-muted-foreground">
                              {r.releases.map((x) => fmtDate(x.date)).join(", ")}
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing(r)}
                          aria-label={`Manage 13th month for ${emp.fullName}`}
                        >
                          <Pencil className="h-4 w-4" />
                          Manage
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* (b) Final pay & clearance */}
      <Card className="mt-4">
        <CardHeader>
          <div className="space-y-1.5">
            <CardTitle>Final Pay & Clearance</CardTitle>
            <CardDescription>
              Separated employees — unpaid salary, unused leave conversion, and
              pro-rated 13th month, less any outstanding loan balance.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employee</TableHead>
                  <TableHead>Last day</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead className="text-right">Last salary</TableHead>
                  <TableHead className="text-right">Leave conversion</TableHead>
                  <TableHead className="text-right">Pro-rated 13th</TableHead>
                  <TableHead className="text-right">Less: loans</TableHead>
                  <TableHead className="text-right">Less: other</TableHead>
                  <TableHead className="text-right">Net final pay</TableHead>
                  <TableHead className="pr-5">Clearance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {finalPayRecords.map((r) => {
                  const emp = employeeById(r.employeeId)!;
                  return (
                    <TableRow key={r.id}>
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
                              {r.id} · {emp.department}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="figure whitespace-nowrap text-sm">
                        {r.lastDay}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {r.reason}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(r.lastSalary, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(r.leaveConversion, 0)}
                        <span className="block text-[11px] text-muted-foreground">
                          {r.unusedLeaveDays} days
                        </span>
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(r.proratedThirteenth, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-absent-ink">
                        {r.outstandingLoans ? peso(r.outstandingLoans, 0) : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-absent-ink">
                        {r.otherDeductions ? peso(r.otherDeductions, 0) : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-semibold text-present-ink">
                        {peso(r.netFinalPay, 0)}
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={clearanceVariant[r.clearanceStatus]}>
                          {r.clearanceStatus}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <BulkReleaseDialog
        open={releasing}
        targets={releasable}
        onClose={() => setReleasing(false)}
        onReleased={(count, dateLabel) => {
          setReleasing(false);
          toast.success({
            title: "13th month released",
            description: `Released to ${count} employee${count === 1 ? "" : "s"} on ${dateLabel}.`,
          });
        }}
      />

      <ManageThirteenthDialog
        key={editing?.employeeId ?? "none"}
        row={editing}
        onClose={() => setEditing(null)}
        onSaved={(name) => {
          setEditing(null);
          toast.success({
            title: "13th month updated",
            description: `${name}'s accrual and releases were saved.`,
          });
        }}
      />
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
      <SelectTrigger aria-label={label} className="lg:w-40">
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

const PORTIONS = [
  { value: "50", label: "Half (50%)" },
  { value: "100", label: "Full remaining" },
  { value: "custom", label: "Custom %" },
];

function BulkReleaseDialog({
  open,
  targets,
  onClose,
  onReleased,
}: {
  open: boolean;
  targets: { r: ThirteenthRow; emp: Employee }[];
  onClose: () => void;
  onReleased: (count: number, dateLabel: string) => void;
}) {
  const [date, setDate] = useState("");
  const [portion, setPortion] = useState("50");
  const [customPct, setCustomPct] = useState(50);

  const pct = portion === "custom" ? customPct : Number(portion);
  const valid = date !== "" && pct > 0;
  const preview = targets.reduce(
    (s, { r }) => s + Math.min((r.amountDue * pct) / 100, r.remaining),
    0,
  );

  function submit() {
    if (!valid) return;
    const ids = targets.map((t) => t.r.employeeId);
    const count = bulkReleaseThirteenth(ids, date, pct);
    onReleased(count, date ? fmtLongDate(date) : "");
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Release 13th Month</DialogTitle>
          <DialogDescription>
            Release a portion on a chosen date to the {targets.length} employee
            {targets.length === 1 ? "" : "s"} in view with a balance. Do it again
            in December for the rest — each release is capped at what's left.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-1.5">
            <label htmlFor="rel-date" className="text-sm font-medium text-foreground">
              Release date <span className="text-late-ink">*</span>
            </label>
            <Input
              id="rel-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-foreground">Portion</span>
            <Select value={portion} onValueChange={setPortion}>
              <SelectTrigger aria-label="Portion">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PORTIONS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {portion === "custom" ? (
            <div className="grid gap-1.5">
              <label htmlFor="rel-pct" className="text-sm font-medium text-foreground">
                Percent of accrued
              </label>
              <Input
                id="rel-pct"
                type="number"
                min={1}
                max={100}
                value={customPct === 0 ? "" : String(customPct)}
                onChange={(e) => setCustomPct(Number(e.target.value) || 0)}
              />
            </div>
          ) : null}

          <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Employees</span>
              <span className="figure font-medium">{targets.length}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted-foreground">Est. total to release</span>
              <span className="figure font-semibold text-foreground">
                {peso(preview)}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!valid || targets.length === 0} onClick={submit}>
            <Gift className="h-4 w-4" />
            Release
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------

const round2 = (n: number) => Math.round(n * 100) / 100;

function ManageThirteenthDialog({
  row,
  onClose,
  onSaved,
}: {
  row: ThirteenthRow | null;
  onClose: () => void;
  onSaved: (name: string) => void;
}) {
  const emp = row ? employeeById(row.employeeId) : undefined;
  const [amountDue, setAmountDue] = useState(row?.amountDue ?? 0);
  const [otherBenefits, setOtherBenefits] = useState(row?.otherBenefits ?? 0);
  const [releases, setReleases] = useState<ThirteenthRelease[]>(row?.releases ?? []);
  const [newDate, setNewDate] = useState("");
  const [newAmount, setNewAmount] = useState(0);

  if (!row || !emp) {
    return (
      <Dialog open={false} onOpenChange={() => onClose()}>
        <DialogContent />
      </Dialog>
    );
  }

  const released = round2(releases.reduce((s, r) => s + r.amount, 0));
  const remaining = round2(amountDue - released);
  const excess = Math.max(0, round2(amountDue + otherBenefits - THIRTEENTH_MONTH_TAX_EXEMPT_CAP));

  function addRelease() {
    if (!newDate || newAmount <= 0) return;
    setReleases((rs) =>
      [...rs, { date: newDate, amount: round2(newAmount) }].sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    );
    setNewDate("");
    setNewAmount(0);
  }

  function save() {
    updateThirteenth(row!.employeeId, { amountDue, otherBenefits });
    setThirteenthReleases(row!.employeeId, releases);
    onSaved(emp!.fullName);
  }

  return (
    <Dialog open onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>13th Month — {emp.fullName}</DialogTitle>
          <DialogDescription>
            {emp.id} · {emp.department}. Adjust the accrued amount, and release in
            one or more tranches on the dates the company pays.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            id="mng-due"
            label="13th month due"
            value={amountDue}
            onChange={setAmountDue}
          />
          <NumberField
            id="mng-other"
            label="Other benefits"
            value={otherBenefits}
            onChange={setOtherBenefits}
          />
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-muted/30 p-3">
          <Mini label="Released" value={peso(released)} tone="present" />
          <Mini
            label="Remaining"
            value={peso(remaining)}
            tone={remaining < 0 ? "absent" : "late"}
          />
          <Mini label="Taxable excess" value={peso(excess)} tone="absent" />
        </div>

        {/* Release tranches */}
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Releases
          </p>
          {releases.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-3 py-3 text-center text-xs text-muted-foreground">
              Nothing released yet.
            </p>
          ) : (
            <div className="space-y-1.5">
              {releases.map((r, i) => (
                <div
                  key={`${r.date}-${i}`}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                >
                  <span className="figure text-sm">{fmtLongDate(r.date)}</span>
                  <div className="flex items-center gap-2">
                    <span className="figure text-sm font-medium">{peso(r.amount)}</span>
                    <button
                      type="button"
                      onClick={() => setReleases((rs) => rs.filter((_, j) => j !== i))}
                      aria-label={`Remove release on ${r.date}`}
                      className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add a tranche */}
          <div className="mt-2 flex items-end gap-2">
            <div className="grid flex-1 gap-1.5">
              <label htmlFor="mng-newdate" className="text-xs text-muted-foreground">
                Date
              </label>
              <Input
                id="mng-newdate"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="grid flex-1 gap-1.5">
              <label htmlFor="mng-newamt" className="text-xs text-muted-foreground">
                Amount
              </label>
              <div className="flex items-center gap-1">
                <Input
                  id="mng-newamt"
                  type="number"
                  min={0}
                  step="any"
                  value={newAmount === 0 ? "" : String(newAmount)}
                  placeholder="0"
                  onChange={(e) => setNewAmount(Number(e.target.value) || 0)}
                  className="h-9"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setNewAmount(round2(Math.max(0, remaining)))}
                >
                  Rest
                </Button>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={addRelease}
              disabled={!newDate || newAmount <= 0}
            >
              <CalendarPlus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>
            <Pencil className="h-4 w-4" />
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function fmtLongDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function Mini({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "present" | "late" | "absent";
}) {
  const toneClass =
    tone === "present"
      ? "text-present-ink"
      : tone === "late"
        ? "text-late-ink"
        : "text-absent-ink";
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className={cn("figure truncate text-sm font-semibold", toneClass)}>{value}</p>
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <Input
        id={id}
        type="number"
        min={0}
        step="any"
        inputMode="decimal"
        value={value === 0 ? "" : String(value)}
        placeholder="0"
        onChange={(e) => onChange(Number(e.target.value) || 0)}
      />
    </div>
  );
}
