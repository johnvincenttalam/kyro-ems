import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Mail, Pencil, Printer, PrinterCheck, Search, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Card, CardContent } from "@/shared/ui/card";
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
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { toast } from "@/shared/lib/toast";
import {
  DEPARTMENTS as DEPARTMENT_LIST,
  employeeById,
  updateRunLine,
  useRuns,
  type Employee,
  type LinePatch,
  type PayrollRun,
  type PayslipLine,
} from "@/entities/payroll";
import { peso } from "@/shared/lib/currency";

const ALL = "All";

export default function PayslipsPage() {
  useDocumentTitle("Payslips");
  const [params] = useSearchParams();
  const runs = useRuns();

  const [runId, setRunId] = useState<string>("");
  const [selectedId, setSelectedId] = useState(params.get("emp") ?? "");
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState<string>(ALL);
  const [editOpen, setEditOpen] = useState(false);
  const [printIds, setPrintIds] = useState<string[] | null>(null);

  const run = runs.find((r) => r.id === runId) ?? runs[0];

  // Every payslip in the selected run, resolved to its employee.
  const runSlips = useMemo(
    () =>
      run.lines
        .map((l) => ({ l, emp: employeeById(l.employeeId) }))
        .filter((r): r is { l: PayslipLine; emp: Employee } => r.emp !== undefined),
    [run],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return runSlips.filter(({ emp }) => {
      if (dept !== ALL && emp.department !== dept) return false;
      if (!q) return true;
      return (
        emp.fullName.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        emp.position.toLowerCase().includes(q)
      );
    });
  }, [runSlips, query, dept]);

  const active =
    filtered.find((r) => r.emp.id === selectedId) ?? filtered[0] ?? runSlips[0];

  const printSlips = printIds
    ? runSlips.filter((r) => printIds.includes(r.emp.id))
    : [];

  // Populate the print region, then print on the next frame so the DOM is ready.
  useEffect(() => {
    if (!printIds || printIds.length === 0) return;
    const id = requestAnimationFrame(() => {
      window.print();
      setPrintIds(null);
    });
    return () => cancelAnimationFrame(id);
  }, [printIds]);

  const activeFilters = (query.trim() ? 1 : 0) + (dept !== ALL ? 1 : 0);

  return (
    <>
      <PageHeader
        eyebrow={run.period}
        title="Payslips"
        description="View, edit, print, and batch-print employee payslips for any payroll run."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => (active ? setPrintIds([active.emp.id]) : undefined)}
              disabled={!active}
            >
              <Printer className="h-4 w-4" />
              Print this
            </Button>
            <Button
              onClick={() => setPrintIds(filtered.map((r) => r.emp.id))}
              disabled={filtered.length === 0}
            >
              <PrinterCheck className="h-4 w-4" />
              Print all ({filtered.length})
            </Button>
          </>
        }
      />

      {/* Run + filter bar */}
      <Card className="mb-4">
        <CardContent className="flex flex-col gap-2 p-4 lg:flex-row lg:items-center">
          <div className="lg:w-72">
            <Select value={run.id} onValueChange={setRunId}>
              <SelectTrigger aria-label="Payroll run">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {runs.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.period} · {r.status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, ID, or position…"
              className="h-10 pl-9"
            />
          </div>
          <div className="lg:w-52">
            <Select value={dept} onValueChange={setDept}>
              <SelectTrigger aria-label="Department">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Departments</SelectItem>
                {DEPARTMENT_LIST.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        {/* Employee list */}
        <Card className="h-fit">
          <CardContent className="p-3">
            <p className="mb-2 px-1 text-xs text-muted-foreground">
              {filtered.length} of {runSlips.length} employees
              {activeFilters ? " · filtered" : ""}
            </p>
            <div className="max-h-[560px] space-y-1 overflow-y-auto scrollbar-thin">
              {filtered.map(({ emp }) => {
                const isActive = emp.id === active?.emp.id;
                return (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedId(emp.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                      isActive ? "bg-accent" : "hover:bg-muted/60",
                    )}
                  >
                    <InitialsAvatar initials={emp.initials} hue={emp.hue} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{emp.fullName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {emp.id} · {emp.department}
                      </p>
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 ? (
                <p className="px-2.5 py-6 text-center text-sm text-muted-foreground">
                  No employees match.
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* Payslip */}
        <Card>
          <CardContent className="p-0">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
              <p className="text-sm text-muted-foreground">
                Payslip · {run.period} · {run.cutoff}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditOpen(true)}
                  disabled={!active}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    active
                      ? toast.success({
                          title: "Payslip emailed",
                          description: `Sent to ${active.emp.email} (demo).`,
                        })
                      : undefined
                  }
                  disabled={!active}
                >
                  <Mail className="h-4 w-4" />
                  Email
                </Button>
                <Button
                  size="sm"
                  onClick={() => (active ? setPrintIds([active.emp.id]) : undefined)}
                  disabled={!active}
                >
                  <Printer className="h-4 w-4" />
                  Print / PDF
                </Button>
              </div>
            </div>

            {/* Slip body */}
            <div className="p-6">
              {active ? (
                <PayslipDocument emp={active.emp} line={active.l} run={run} />
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No payslip to show for this run.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Print region — hidden on screen; the ONLY thing that prints. */}
      <div data-print-root className="hidden print:block">
        {printSlips.map((r, i) => (
          <div
            key={r.emp.id}
            className={i < printSlips.length - 1 ? "break-after-page" : ""}
          >
            <PayslipDocument emp={r.emp} line={r.l} run={run} />
          </div>
        ))}
      </div>

      {active ? (
        <PayslipEditDialog
          key={`${run.id}-${active.emp.id}`}
          open={editOpen}
          run={run}
          emp={active.emp}
          line={active.l}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            toast.success({
              title: "Payslip updated",
              description: `${active.emp.fullName}'s figures were recomputed on ${run.period}.`,
            });
          }}
        />
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------

function PayslipDocument({
  emp,
  line,
  run,
}: {
  emp: Employee;
  line: PayslipLine;
  run: PayrollRun;
}) {
  const earnings = [
    ["Basic Pay", line.basic],
    ["Allowance", line.allowance],
    ["Overtime", line.overtimePay],
    ["Holiday Pay", line.holidayPay],
    ["Night Differential", line.nightDiff],
  ] as const;

  const deductions = [
    ["SSS", line.sss],
    ["PhilHealth", line.philhealth],
    ["Pag-IBIG", line.pagibig],
    ["Withholding Tax", line.tax],
    ["Loans / Advances", line.loans],
  ] as const;

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-border p-6 print:max-w-none print:rounded-none print:border-0">
      {/* Company header */}
      <div className="flex items-start justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <p className="font-display text-lg font-semibold">[Client Company Name]</p>
            <p className="text-xs text-muted-foreground">Payslip · {run.cutoff}</p>
          </div>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <p>Pay Period</p>
          <p className="font-medium text-foreground">{run.period}</p>
          <p className="mt-1">Pay Date</p>
          <p className="font-medium text-foreground">{run.payDate}</p>
        </div>
      </div>

      {/* Employee row */}
      <div className="grid gap-3 border-b border-border py-4 sm:grid-cols-2">
        <SlipField label="Employee" value={emp.fullName} />
        <SlipField label="Employee ID" value={emp.id} />
        <SlipField label="Position" value={emp.position} />
        <SlipField label="Department" value={emp.department} />
        <SlipField label="TIN" value={emp.tin} />
        <SlipField label="Bank Account" value={emp.bankAccount} />
      </div>

      {/* Earnings / deductions */}
      <div className="grid gap-6 py-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-present-ink">
            Earnings
          </p>
          <div className="space-y-1.5">
            {earnings.map(([label, val]) => (
              <Row key={label} label={label} value={val} />
            ))}
          </div>
          <div className="mt-2 flex justify-between border-t border-border pt-2 text-sm font-semibold">
            <span>Gross Pay</span>
            <span className="figure">{peso(line.grossPay)}</span>
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-absent-ink">
            Deductions
          </p>
          <div className="space-y-1.5">
            {deductions.map(([label, val]) => (
              <Row key={label} label={label} value={val} />
            ))}
          </div>
          <div className="mt-2 flex justify-between border-t border-border pt-2 text-sm font-semibold">
            <span>Total Deductions</span>
            <span className="figure">{peso(line.totalDeductions)}</span>
          </div>
        </div>
      </div>

      {/* Net pay */}
      <div className="flex items-center justify-between rounded-lg bg-primary px-5 py-4 text-primary-foreground">
        <span className="font-display text-sm font-semibold uppercase tracking-wide">
          Net Pay
        </span>
        <span className="figure text-2xl font-bold">{peso(line.netPay)}</span>
      </div>

      <p className="mt-4 text-center text-[11px] text-muted-foreground">
        This is a system-generated payslip. Figures shown are demo data.
      </p>
    </div>
  );
}

function SlipField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className="truncate text-sm font-medium text-foreground">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="figure text-foreground">{value ? peso(value) : "—"}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------

const EARNINGS: { key: keyof LinePatch; label: string }[] = [
  { key: "basic", label: "Basic pay" },
  { key: "allowance", label: "Allowance" },
  { key: "overtimePay", label: "Overtime" },
  { key: "holidayPay", label: "Holiday pay" },
  { key: "nightDiff", label: "Night differential" },
];

const DEDUCTIONS: { key: keyof LinePatch; label: string }[] = [
  { key: "sss", label: "SSS" },
  { key: "philhealth", label: "PhilHealth" },
  { key: "pagibig", label: "Pag-IBIG" },
  { key: "tax", label: "Withholding tax" },
  { key: "loans", label: "Loans / advances" },
  { key: "otherDeductions", label: "Other deductions" },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

function PayslipEditDialog({
  open,
  run,
  emp,
  line,
  onClose,
  onSaved,
}: {
  open: boolean;
  run: PayrollRun;
  emp: Employee;
  line: PayslipLine;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<LinePatch>(() => toPatch(line));

  function set(key: keyof LinePatch, value: number) {
    setForm((f) => ({ ...f, [key]: value }));
  }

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

  function submit() {
    updateRunLine(run.id, emp.id, form);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit payslip — {emp.fullName}</DialogTitle>
          <DialogDescription>
            {run.period} · {run.cutoff}. Editing here updates this run's register
            too; gross and net recompute from the parts.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-present-ink">
              Earnings
            </p>
            <div className="space-y-3">
              {EARNINGS.map((f) => (
                <PesoField
                  key={f.key}
                  id={`ps-${f.key}`}
                  label={f.label}
                  value={form[f.key] ?? 0}
                  onChange={(v) => set(f.key, v)}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-absent-ink">
              Deductions
            </p>
            <div className="space-y-3">
              {DEDUCTIONS.map((f) => (
                <PesoField
                  key={f.key}
                  id={`ps-${f.key}`}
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
            Save payslip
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
