import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  CalendarRange,
  Check,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  FilterX,
  Pencil,
  Play,
  Plus,
  Receipt,
  Search,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { modulePath, moduleKeyFromPath } from "@/shared/config/modules";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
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
import { cn } from "@/shared/lib/utils";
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
import { useCurrentCompany } from "@/entities/company";
import { isFeatureSubscribed } from "@/entities/subscription";
import {
  DEPARTMENTS as DEPARTMENT_LIST,
  PAYROLL_STATUS_ORDER,
  PAY_SCHEDULES,
  approveRun,
  createRun,
  deleteRun,
  editedEmployeeIds,
  formatDateLabel,
  formatPeriodLabel,
  editedLineCount,
  employeeById,
  isCreatedRun,
  nextStatusAction,
  recomputeRun,
  runTotals,
  updateRunLine,
  updateRunMeta,
  useRuns,
  type LinePatch,
  type PayrollRun,
  type PayrollStatus,
  type PayslipLine,
  type RunDatesInput,
} from "@/entities/payroll";
import { peso, pesoK } from "@/shared/lib/currency";

const ALL = "All";

/** How many runs to show before the list collapses behind "Show all". */
const RUNS_PREVIEW = 6;

type RunSort = "newest" | "oldest" | "net-desc" | "net-asc" | "status";

const RUN_SORTS: { key: RunSort; label: string }[] = [
  { key: "newest", label: "Newest first" },
  { key: "oldest", label: "Oldest first" },
  { key: "net-desc", label: "Net (high → low)" },
  { key: "net-asc", label: "Net (low → high)" },
  { key: "status", label: "Status" },
];

type LineSort = "name" | "net-desc" | "net-asc" | "gross-desc";

const LINE_SORTS: { key: LineSort; label: string }[] = [
  { key: "name", label: "Name (A–Z)" },
  { key: "net-desc", label: "Net (high → low)" },
  { key: "net-asc", label: "Net (low → high)" },
  { key: "gross-desc", label: "Gross (high → low)" },
];

const statusBadge: Record<PayrollStatus, "present" | "late" | "secondary" | "outline"> = {
  Draft: "outline",
  "For Approval": "late",
  Approved: "secondary",
  Paid: "present",
};

export default function PayrollPage() {
  useDocumentTitle("Payroll Processing");
  const moduleKey = moduleKeyFromPath(useLocation().pathname) ?? "payroll";
  const company = useCurrentCompany();
  const canViewPayslips = isFeatureSubscribed(company, "payroll.payslips");

  const runs = useRuns();
  const [selectedId, setSelectedId] = useState<string>("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [cutoffFilter, setCutoffFilter] = useState<string>(ALL);
  const [yearFilter, setYearFilter] = useState<string>(ALL);
  const [runSort, setRunSort] = useState<RunSort>("newest");
  const [showAllRuns, setShowAllRuns] = useState(false);
  const [editing, setEditing] = useState<PayslipLine | null>(null);
  // Run create/edit dialog. `runForm` null = closed; { run: null } = new run.
  const [runForm, setRunForm] = useState<{ run: PayrollRun | null } | null>(null);

  // Payroll-register (line-level) filters.
  const [regQuery, setRegQuery] = useState("");
  const [regDept, setRegDept] = useState<string>(ALL);
  const [regSort, setRegSort] = useState<LineSort>("name");
  const [editedOnly, setEditedOnly] = useState(false);

  const selected = runs.find((r) => r.id === selectedId) ?? runs[0];
  const totals = runTotals(selected);
  const currentStep = PAYROLL_STATUS_ORDER.indexOf(selected.status);
  const editedCount = editedLineCount(selected.id);
  const isPaid = selected.status === "Paid";
  const approveLabel = nextStatusAction(selected.status);

  const editedIds = useMemo(
    () => new Set(editedEmployeeIds(selected.id)),
    // editedCount changes whenever an edit lands, so it's a safe recompute key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected.id, editedCount],
  );

  const registerLines = useMemo(() => {
    const q = regQuery.trim().toLowerCase();
    const rows = selected.lines
      .map((l) => ({ l, emp: employeeById(l.employeeId) }))
      .filter((r) => {
        if (!r.emp) return false;
        if (regDept !== ALL && r.emp.department !== regDept) return false;
        if (editedOnly && !editedIds.has(r.l.employeeId)) return false;
        if (!q) return true;
        return (
          r.emp.fullName.toLowerCase().includes(q) ||
          r.emp.id.toLowerCase().includes(q) ||
          r.emp.position.toLowerCase().includes(q)
        );
      });
    switch (regSort) {
      case "net-desc":
        rows.sort((a, b) => b.l.netPay - a.l.netPay);
        break;
      case "net-asc":
        rows.sort((a, b) => a.l.netPay - b.l.netPay);
        break;
      case "gross-desc":
        rows.sort((a, b) => b.l.grossPay - a.l.grossPay);
        break;
      default:
        rows.sort((a, b) => (a.emp!.fullName).localeCompare(b.emp!.fullName));
    }
    return rows;
  }, [selected.lines, regQuery, regDept, regSort, editedOnly, editedIds]);

  const regFiltersActive =
    (regQuery.trim() ? 1 : 0) + (regDept !== ALL ? 1 : 0) + (editedOnly ? 1 : 0);

  function clearRegFilters() {
    setRegQuery("");
    setRegDept(ALL);
    setEditedOnly(false);
  }

  // A run's sortable/year key: its ISO period start, falling back to the id.
  const yearOf = (r: PayrollRun) =>
    r.periodStart?.slice(0, 4) ?? r.period.match(/\d{4}/)?.[0] ?? "";
  const startKey = (r: PayrollRun) => r.periodStart ?? r.id;

  const filteredRuns = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = runs.filter((r) => {
      if (statusFilter !== ALL && r.status !== statusFilter) return false;
      if (cutoffFilter !== ALL && r.cutoff !== cutoffFilter) return false;
      if (yearFilter !== ALL && yearOf(r) !== yearFilter) return false;
      if (!q) return true;
      return (
        r.period.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.cutoff.toLowerCase().includes(q)
      );
    });

    // Sort on the ISO period start, so weekly / monthly / off-cycle runs order
    // by real date rather than by a run-id format they may not follow.
    const netOf = (r: PayrollRun) => runTotals(r).net;
    const sorted = [...list];
    switch (runSort) {
      case "oldest":
        sorted.sort((a, b) => startKey(a).localeCompare(startKey(b)));
        break;
      case "net-desc":
        sorted.sort((a, b) => netOf(b) - netOf(a));
        break;
      case "net-asc":
        sorted.sort((a, b) => netOf(a) - netOf(b));
        break;
      case "status":
        sorted.sort(
          (a, b) =>
            PAYROLL_STATUS_ORDER.indexOf(a.status) -
            PAYROLL_STATUS_ORDER.indexOf(b.status),
        );
        break;
      default:
        sorted.sort((a, b) => startKey(b).localeCompare(startKey(a))); // newest
    }
    return sorted;
  }, [runs, query, statusFilter, cutoffFilter, yearFilter, runSort]);

  const years = useMemo(
    () => [...new Set(runs.map(yearOf).filter(Boolean))].sort().reverse(),
    [runs],
  );

  // Cutoff labels aren't a fixed vocabulary anymore — derive them from the runs.
  const cutoffs = useMemo(
    () => [...new Set(runs.map((r) => r.cutoff))].sort(),
    [runs],
  );

  const activeFilters =
    (query.trim() ? 1 : 0) +
    (statusFilter !== ALL ? 1 : 0) +
    (cutoffFilter !== ALL ? 1 : 0) +
    (yearFilter !== ALL ? 1 : 0);
  const visibleRuns = showAllRuns
    ? filteredRuns
    : filteredRuns.slice(0, RUNS_PREVIEW);
  const hiddenRuns = filteredRuns.length - visibleRuns.length;

  function clearRunFilters() {
    setQuery("");
    setStatusFilter(ALL);
    setCutoffFilter(ALL);
    setYearFilter(ALL);
  }

  function handleRecompute() {
    const reset = recomputeRun(selected.id);
    toast.success({
      title: "Payroll recomputed",
      description:
        reset > 0
          ? `${reset} manual edit${reset > 1 ? "s" : ""} discarded — figures restored to the computed baseline.`
          : "Figures are already the computed baseline; nothing to reset.",
    });
  }

  function handleApprove() {
    const next = approveRun(selected.id);
    toast.success({
      title: `Run ${next}`,
      description:
        next === "Paid"
          ? `${selected.period} is marked paid.`
          : `${selected.period} moved to “${next}”.`,
    });
  }

  function handleDeleteRun() {
    const label = selected.period;
    if (deleteRun(selected.id)) {
      setSelectedId(""); // falls back to the newest remaining run
      toast.success({ title: "Run deleted", description: `${label} was removed.` });
    }
  }

  const selectedIsCreated = isCreatedRun(selected.id);

  return (
    <>
      <PageHeader
        eyebrow={`${selected.period} · ${selected.cutoff}`}
        title="Payroll Processing"
        description={`${selected.schedule} run for ${selected.lines.length} employees. Pay date: ${selected.payDate}.`}
        actions={
          <>
            <Button variant="outline" onClick={() => setRunForm({ run: null })}>
              <Plus className="h-4 w-4" />
              New Run
            </Button>
            <Button variant="outline" onClick={handleRecompute} disabled={isPaid}>
              <Play className="h-4 w-4" />
              Recompute
            </Button>
            <Button onClick={handleApprove} disabled={approveLabel === null}>
              <FileCheck2 className="h-4 w-4" />
              {approveLabel ?? "Paid"}
            </Button>
          </>
        }
      />

      {/* Totals for the selected run */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Employees" value={String(selected.lines.length)} icon={Users} />
        <StatCard
          label="Gross Pay"
          value={pesoK(totals.gross)}
          icon={Wallet}
          tone="primary"
          hint={peso(totals.gross)}
        />
        <StatCard
          label="Total Deductions"
          value={pesoK(totals.deductions)}
          icon={Receipt}
          tone="absent"
          hint={peso(totals.deductions)}
        />
        <StatCard
          label="Net Pay"
          value={pesoK(totals.net)}
          icon={Check}
          tone="present"
          hint={peso(totals.net)}
        />
      </div>

      {/* All runs — pick one to work it */}
      <Card className="mt-4">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Payroll Runs</CardTitle>
            {activeFilters ? (
              <Button variant="ghost" size="sm" onClick={clearRunFilters}>
                <FilterX className="h-4 w-4" />
                Clear filters
              </Button>
            ) : null}
          </div>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search period or run ID…"
                className="h-10 pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex">
              <RunFilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={PAYROLL_STATUS_ORDER}
                allLabel="All Statuses"
              />
              <RunFilterSelect
                label="Cutoff"
                value={cutoffFilter}
                onChange={setCutoffFilter}
                options={cutoffs}
                allLabel="All Cutoffs"
              />
              <RunFilterSelect
                label="Year"
                value={yearFilter}
                onChange={setYearFilter}
                options={years}
                allLabel="All Years"
              />
              <RunFilterSelect
                label="Sort"
                value={runSort}
                onChange={(v) => setRunSort(v as RunSort)}
                options={RUN_SORTS.map((s) => ({ value: s.key, label: s.label }))}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="mb-2 text-xs text-muted-foreground">
            Showing {visibleRuns.length} of {filteredRuns.length}
            {filteredRuns.length !== runs.length ? ` (of ${runs.length} total)` : ""} runs
          </p>
          {filteredRuns.length === 0 ? (
            <p className="rounded-lg border border-border px-4 py-6 text-center text-sm text-muted-foreground">
              No runs match. Adjust the search or status filter.
            </p>
          ) : (
            <div className="max-h-[24rem] space-y-2 overflow-y-auto scrollbar-thin">
              {visibleRuns.map((run) => {
                const t = runTotals(run);
                const active = run.id === selected.id;
                return (
                  <button
                    key={run.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedId(run.id)}
                    className={cn(
                      "flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-foreground/25 bg-muted/50"
                        : "border-border hover:border-foreground/15 hover:bg-muted/30",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {run.period}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {run.id} · {run.cutoff} · Pay date {run.payDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="figure text-sm font-semibold text-foreground">
                          {pesoK(t.net)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">net</p>
                      </div>
                      <Badge variant={statusBadge[run.status]}>{run.status}</Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          {filteredRuns.length > RUNS_PREVIEW ? (
            <div className="mt-2 flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAllRuns((v) => !v)}
              >
                {showAllRuns ? (
                  <>
                    <ChevronUp className="h-4 w-4" />
                    Show fewer
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    Show all {filteredRuns.length} runs
                    {hiddenRuns > 0 ? ` (${hiddenRuns} more)` : ""}
                  </>
                )}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Approval workflow for the selected run */}
      <Card className="mt-4">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 overflow-x-auto">
              {PAYROLL_STATUS_ORDER.map((step, i) => (
                <div key={step} className="flex items-center gap-1">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span
                      className={cn(
                        "grid h-7 w-7 place-items-center rounded-full text-xs font-semibold",
                        i <= currentStep
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {i < currentStep ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span
                      className={cn(
                        "text-sm font-medium",
                        i <= currentStep ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {step}
                    </span>
                  </div>
                  {i < PAYROLL_STATUS_ORDER.length - 1 ? (
                    <span
                      className={cn(
                        "mx-2 h-px w-8 shrink-0",
                        i < currentStep ? "bg-primary" : "bg-border",
                      )}
                    />
                  ) : null}
                </div>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setRunForm({ run: selected })}>
                <CalendarRange className="h-4 w-4" />
                Edit dates
              </Button>
              {selectedIsCreated ? (
                <Button variant="outline" size="sm" onClick={handleDeleteRun}>
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              ) : null}
              <Badge variant={statusBadge[selected.status]}>{selected.status}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payroll register for the selected run */}
      <Card className="mt-4">
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Payroll Register — {selected.period}</CardTitle>
            {editedCount > 0 ? (
              <Badge variant="late">
                {editedCount} line{editedCount > 1 ? "s" : ""} manually edited
              </Badge>
            ) : null}
          </div>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={regQuery}
                onChange={(e) => setRegQuery(e.target.value)}
                placeholder="Search employee, ID, or position…"
                className="h-10 pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
              <RunFilterSelect
                label="Department"
                value={regDept}
                onChange={setRegDept}
                options={DEPARTMENT_LIST}
                allLabel="All Departments"
              />
              <RunFilterSelect
                label="Sort"
                value={regSort}
                onChange={(v) => setRegSort(v as LineSort)}
                options={LINE_SORTS.map((s) => ({ value: s.key, label: s.label }))}
              />
              <Button
                type="button"
                variant={editedOnly ? "default" : "outline"}
                onClick={() => setEditedOnly((v) => !v)}
                aria-pressed={editedOnly}
                disabled={editedCount === 0}
              >
                <Pencil className="h-4 w-4" />
                Edited only
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Showing {registerLines.length} of {selected.lines.length} employees
              {regFiltersActive
                ? ` · ${regFiltersActive} filter${regFiltersActive > 1 ? "s" : ""} active`
                : ""}
            </p>
            {regFiltersActive ? (
              <Button variant="ghost" size="sm" onClick={clearRegFilters}>
                <FilterX className="h-4 w-4" />
                Clear filters
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employee</TableHead>
                  <TableHead className="text-right">Basic</TableHead>
                  <TableHead className="text-right">OT/Prem.</TableHead>
                  <TableHead className="text-right">Gross</TableHead>
                  <TableHead className="text-right">SSS</TableHead>
                  <TableHead className="text-right">PhilHealth</TableHead>
                  <TableHead className="text-right">Pag-IBIG</TableHead>
                  <TableHead className="text-right">Tax</TableHead>
                  <TableHead className="text-right">Loans</TableHead>
                  <TableHead className="text-right">Net Pay</TableHead>
                  <TableHead className="pr-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registerLines.map(({ l, emp }) => {
                  const otPrem = l.overtimePay + l.holidayPay + l.nightDiff;
                  const edited = editedIds.has(l.employeeId);
                  return (
                    <TableRow key={l.employeeId}>
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar
                            initials={emp!.initials}
                            hue={emp!.hue}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                              {emp!.fullName}
                              {edited ? (
                                <Badge variant="late" className="shrink-0">
                                  Edited
                                </Badge>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {emp!.id}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(l.basic, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {otPrem ? peso(otPrem, 0) : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(l.grossPay, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {peso(l.sss, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {peso(l.philhealth, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {peso(l.pagibig, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {peso(l.tax, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {l.loans ? peso(l.loans, 0) : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-semibold text-present-ink">
                        {peso(l.netPay, 0)}
                      </TableCell>
                      <TableCell className="pr-5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditing(l)}
                            disabled={isPaid}
                            aria-label={`Edit payroll line for ${emp!.fullName}`}
                          >
                            <Pencil className="h-4 w-4" />
                            Edit
                          </Button>
                          {canViewPayslips && (
                            <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                              <Link
                                to={`${modulePath(moduleKey, "payslips")}?emp=${emp!.id}`}
                                aria-label={`Payslip for ${emp!.fullName}`}
                              >
                                <Receipt className="h-4 w-4" />
                              </Link>
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {registerLines.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={11} className="py-8 text-center text-sm text-muted-foreground">
                      No employees match.{" "}
                      <button
                        type="button"
                        onClick={clearRegFilters}
                        className="font-medium text-foreground underline underline-offset-4"
                      >
                        Clear filters
                      </button>
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <EditLineDialog
        key={editing ? `${selected.id}-${editing.employeeId}` : "none"}
        run={selected}
        line={editing}
        onClose={() => setEditing(null)}
        onSaved={(emp) => {
          setEditing(null);
          toast.success({
            title: "Payroll line updated",
            description: `${emp} · figures recomputed. Recompute the run to discard manual edits.`,
          });
        }}
      />

      <RunFormDialog
        key={runForm?.run ? `edit-${runForm.run.id}` : "new-run"}
        state={runForm}
        onClose={() => setRunForm(null)}
        onSaved={(runId, mode) => {
          setRunForm(null);
          if (mode === "create") setSelectedId(runId);
          toast.success({
            title: mode === "create" ? "Payroll run created" : "Run dates updated",
            description:
              mode === "create"
                ? "A Draft run is ready — review the register, then submit for approval."
                : "The period, cutoff, and pay date were saved.",
          });
        }}
      />
    </>
  );
}

// ---------------------------------------------------------------------------

function blankRunDates(): RunDatesInput {
  return {
    periodStart: "",
    periodEnd: "",
    payDate: "",
    cutoff: "",
    schedule: "Semi-monthly",
  };
}

function RunFormDialog({
  state,
  onClose,
  onSaved,
}: {
  /** null = closed; { run: null } = new run; { run } = edit that run's dates. */
  state: { run: PayrollRun | null } | null;
  onClose: () => void;
  onSaved: (runId: string, mode: "create" | "edit") => void;
}) {
  const run = state?.run ?? null;
  const isEdit = run !== null;
  const [form, setForm] = useState<RunDatesInput>(() =>
    run
      ? {
          periodStart: run.periodStart ?? "",
          periodEnd: run.periodEnd ?? "",
          payDate: run.payDateISO ?? "",
          cutoff: run.cutoff,
          schedule: run.schedule,
        }
      : blankRunDates(),
  );

  function set<K extends keyof RunDatesInput>(key: K, value: RunDatesInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const datesValid =
    form.periodStart !== "" &&
    form.periodEnd !== "" &&
    form.payDate !== "" &&
    form.periodEnd >= form.periodStart;
  const periodPreview = datesValid
    ? formatPeriodLabel(form.periodStart, form.periodEnd)
    : "";

  function submit() {
    if (!datesValid) return;
    if (isEdit) {
      updateRunMeta(run.id, form);
      onSaved(run.id, "edit");
    } else {
      const created = createRun(form);
      onSaved(created.id, "create");
    }
  }

  return (
    <Dialog open={state !== null} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Run Dates" : "New Payroll Run"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Adjust this run's period, cutoff, and pay date. A company's cutoffs aren't always the 1st and 16th."
              : "Set any period — weekly, monthly, or an off-cycle run. It starts as a Draft from the current register, ready to review."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <DateField
            id="run-start"
            label="Period start"
            value={form.periodStart}
            onChange={(v) => set("periodStart", v)}
            required
          />
          <DateField
            id="run-end"
            label="Period end"
            value={form.periodEnd}
            onChange={(v) => set("periodEnd", v)}
            required
          />
          <DateField
            id="run-pay"
            label="Pay date"
            value={form.payDate}
            onChange={(v) => set("payDate", v)}
            required
          />
          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-foreground">Schedule</span>
            <Select
              value={form.schedule}
              onValueChange={(v) => set("schedule", v as RunDatesInput["schedule"])}
            >
              <SelectTrigger aria-label="Schedule">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAY_SCHEDULES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <label htmlFor="run-cutoff" className="text-sm font-medium text-foreground">
              Cutoff label
            </label>
            <Input
              id="run-cutoff"
              value={form.cutoff}
              placeholder="e.g. 1st Cutoff, Weekly · Wk 32, Monthly, Off-cycle"
              onChange={(e) => set("cutoff", e.target.value)}
            />
          </div>
        </div>

        {form.periodStart && form.periodEnd && form.periodEnd < form.periodStart ? (
          <p className="text-xs text-late-ink">
            The period end can't be before the start.
          </p>
        ) : periodPreview ? (
          <p className="text-xs text-muted-foreground">
            Period reads as{" "}
            <span className="font-medium text-foreground">{periodPreview}</span>
            {form.payDate ? (
              <>
                {" "}
                · pay date{" "}
                <span className="font-medium text-foreground">
                  {formatDateLabel(form.payDate)}
                </span>
              </>
            ) : null}
            .
          </p>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!datesValid} onClick={submit}>
            {isEdit ? (
              <>
                <CalendarRange className="h-4 w-4" />
                Save dates
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Create run
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DateField({
  id,
  label,
  value,
  onChange,
  required,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {required ? <span className="ml-0.5 text-late-ink">*</span> : null}
      </label>
      <Input id={id} type="date" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

// ---------------------------------------------------------------------------

function RunFilterSelect({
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

const round2 = (n: number) => Math.round(n * 100) / 100;

const EARNINGS: { key: keyof LinePatch; label: string }[] = [
  { key: "basic", label: "Basic" },
  { key: "allowance", label: "Allowance" },
  { key: "overtimePay", label: "Overtime pay" },
  { key: "holidayPay", label: "Holiday pay" },
  { key: "nightDiff", label: "Night differential" },
];

const DEDUCTIONS: { key: keyof LinePatch; label: string }[] = [
  { key: "sss", label: "SSS" },
  { key: "philhealth", label: "PhilHealth" },
  { key: "pagibig", label: "Pag-IBIG" },
  { key: "tax", label: "Withholding tax" },
  { key: "loans", label: "Loans" },
  { key: "otherDeductions", label: "Other deductions" },
];

function EditLineDialog({
  run,
  line,
  onClose,
  onSaved,
}: {
  run: PayrollRun;
  line: PayslipLine | null;
  onClose: () => void;
  onSaved: (employeeName: string) => void;
}) {
  const [form, setForm] = useState<LinePatch>(() => (line ? toPatch(line) : {}));

  function set(key: keyof LinePatch, value: number) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  if (!line) {
    return (
      <Dialog open={false} onOpenChange={() => onClose()}>
        <DialogContent />
      </Dialog>
    );
  }

  const emp = employeeById(line.employeeId);
  const gross = round2(
    (form.basic ?? 0) +
      (form.allowance ?? 0) +
      (form.overtimePay ?? 0) +
      (form.holidayPay ?? 0) +
      (form.nightDiff ?? 0),
  );
  const deductions = round2(
    (form.sss ?? 0) +
      (form.philhealth ?? 0) +
      (form.pagibig ?? 0) +
      (form.tax ?? 0) +
      (form.loans ?? 0) +
      (form.otherDeductions ?? 0),
  );
  const net = round2(gross - deductions);

  const activeLine = line;
  function submit() {
    updateRunLine(run.id, activeLine.employeeId, form);
    onSaved(emp?.fullName ?? activeLine.employeeId);
  }

  return (
    <Dialog open onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit payroll line — {emp?.fullName ?? line.employeeId}</DialogTitle>
          <DialogDescription>
            {run.period} · {run.id}. Gross, deductions, and net are recomputed
            from the parts.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Earnings
            </p>
            <div className="space-y-3">
              {EARNINGS.map((f) => (
                <PesoField
                  key={f.key}
                  id={`edit-${f.key}`}
                  label={f.label}
                  value={form[f.key] ?? 0}
                  onChange={(v) => set(f.key, v)}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Deductions
            </p>
            <div className="space-y-3">
              {DEDUCTIONS.map((f) => (
                <PesoField
                  key={f.key}
                  id={`edit-${f.key}`}
                  label={f.label}
                  value={form[f.key] ?? 0}
                  onChange={(v) => set(f.key, v)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-muted/30 p-3">
          <Computed label="Gross" value={peso(gross)} />
          <Computed label="Deductions" value={peso(deductions)} />
          <Computed label="Net pay" value={peso(net)} strong />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>
            <Pencil className="h-4 w-4" />
            Save line
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function toPatch(l: PayslipLine): LinePatch {
  return {
    basic: l.basic,
    allowance: l.allowance,
    overtimePay: l.overtimePay,
    holidayPay: l.holidayPay,
    nightDiff: l.nightDiff,
    sss: l.sss,
    philhealth: l.philhealth,
    pagibig: l.pagibig,
    tax: l.tax,
    loans: l.loans,
    otherDeductions: l.otherDeductions,
  };
}

function Computed({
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
        className={cn(
          "figure truncate text-sm font-semibold",
          strong ? "text-present-ink" : "text-foreground",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function PesoField({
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
