import { useMemo, useState } from "react";
import { CalendarClock, Coins, FilterX, Plus, Search, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { toast } from "@/shared/lib/toast";
import {
  BANK_NAMES,
  PAY_SCHEDULES,
  TAX_STATUSES,
  dailyRateOf,
  hasSalaryStructure,
  hourlyRateOf,
  upsertSalaryStructure,
  useEmployeeDirectory,
  useSalaryStructures,
  type Employee,
  type NewSalaryStructureInput,
  type SalaryStructure,
} from "@/entities/payroll";
import { peso, pesoK } from "@/shared/lib/currency";

type SortKey = "name" | "basic-desc" | "basic-asc" | "effective";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "name", label: "Name (A–Z)" },
  { key: "basic-desc", label: "Basic (high → low)" },
  { key: "basic-asc", label: "Basic (low → high)" },
  { key: "effective", label: "Effective (recent)" },
];

const ALL = "All";

export default function PayrollSalaryPage() {
  useDocumentTitle("Salary Setup");
  const structures = useSalaryStructures();
  const employees = useEmployeeDirectory();

  const [query, setQuery] = useState("");
  const [schedule, setSchedule] = useState<string>(ALL);
  const [taxStatus, setTaxStatus] = useState<string>(ALL);
  const [bank, setBank] = useState<string>(ALL);
  const [sort, setSort] = useState<SortKey>("name");
  const [creating, setCreating] = useState(false);

  const empById = useMemo(
    () => new Map(employees.map((e) => [e.id, e])),
    [employees],
  );

  const activeFilters =
    (query.trim() ? 1 : 0) +
    (schedule !== ALL ? 1 : 0) +
    (taxStatus !== ALL ? 1 : 0) +
    (bank !== ALL ? 1 : 0);

  function clearFilters() {
    setQuery("");
    setSchedule(ALL);
    setTaxStatus(ALL);
    setBank(ALL);
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = structures
      .map((s) => ({ s, emp: empById.get(s.employeeId) }))
      // An orphan structure (employee removed) has nothing to render — drop it
      // rather than crash on a missing name.
      .filter((r): r is { s: SalaryStructure; emp: Employee } => r.emp !== undefined)
      .filter(({ s, emp }) => {
        if (schedule !== ALL && s.schedule !== schedule) return false;
        if (taxStatus !== ALL && s.taxStatus !== taxStatus) return false;
        if (bank !== ALL && s.bank !== bank) return false;
        if (!q) return true;
        return (
          emp.fullName.toLowerCase().includes(q) ||
          emp.id.toLowerCase().includes(q) ||
          emp.position.toLowerCase().includes(q)
        );
      });

    switch (sort) {
      case "basic-desc":
        list.sort((a, b) => b.s.basicSalary - a.s.basicSalary);
        break;
      case "basic-asc":
        list.sort((a, b) => a.s.basicSalary - b.s.basicSalary);
        break;
      case "effective":
        list.sort((a, b) => b.s.effectiveDate.localeCompare(a.s.effectiveDate));
        break;
      default:
        list.sort((a, b) => a.emp.fullName.localeCompare(b.emp.fullName));
    }
    return list;
  }, [structures, empById, query, schedule, taxStatus, bank, sort]);

  const summary = useMemo(() => {
    const totalBasic = structures.reduce((sum, s) => sum + s.basicSalary, 0);
    return {
      count: structures.length,
      totalBasic,
      averageBasic: structures.length
        ? Math.round(totalBasic / structures.length)
        : 0,
      semiMonthly: structures.filter((s) => s.schedule === "Semi-monthly").length,
      monthly: structures.filter((s) => s.schedule === "Monthly").length,
    };
  }, [structures]);

  return (
    <>
      <PageHeader
        eyebrow="Employee Database"
        title="Salary Setup"
        description="Compensation structure per employee — basic pay, rates, allowances, statutory bases, and the ATM account salary is credited to."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" />
            New Salary Structure
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Employees on Payroll"
          value={String(summary.count)}
          icon={Users}
          hint="With an active salary structure"
        />
        <StatCard
          label="Total Monthly Basic"
          value={pesoK(summary.totalBasic)}
          icon={Wallet}
          tone="primary"
          hint={peso(summary.totalBasic)}
        />
        <StatCard
          label="Average Basic Salary"
          value={pesoK(summary.averageBasic)}
          icon={Coins}
          tone="present"
          hint={peso(summary.averageBasic)}
        />
        <StatCard
          label="Semi-monthly Paid"
          value={String(summary.semiMonthly)}
          icon={CalendarClock}
          tone="late"
          hint={`${summary.monthly} paid monthly`}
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
                placeholder="Search name, ID, or position…"
                className="h-10 pl-9"
              />
            </div>
            <FilterSelect
              label="Schedule"
              value={schedule}
              onChange={setSchedule}
              options={PAY_SCHEDULES}
              allLabel="All Schedules"
              className="lg:w-40"
            />
            <FilterSelect
              label="Tax status"
              value={taxStatus}
              onChange={setTaxStatus}
              options={TAX_STATUSES}
              allLabel="All Tax Statuses"
              className="lg:w-44"
            />
            <FilterSelect
              label="Bank"
              value={bank}
              onChange={setBank}
              options={BANK_NAMES}
              allLabel="All Banks"
              className="lg:w-36"
            />
            <FilterSelect
              label="Sort"
              value={sort}
              onChange={(v) => setSort(v as SortKey)}
              options={SORTS.map((s) => ({ value: s.key, label: s.label }))}
              className="lg:w-48"
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Showing {rows.length} of {structures.length} structures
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

      {rows.length === 0 ? (
        <Card className="mt-4">
          <CardContent className="py-4">
            <EmptyState
              icon={Search}
              title="No structures match"
              description="Try a broader search or clear the filters."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="mt-4">
            <CardHeader>
              <div className="space-y-1.5">
                <CardTitle>Compensation Structure</CardTitle>
                <CardDescription>
                  Allowances feed gross pay; de minimis benefits are non-taxable
                  and excluded from the withholding-tax base.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-5">Employee</TableHead>
                      <TableHead>Schedule</TableHead>
                      <TableHead className="text-right">Basic (monthly)</TableHead>
                      <TableHead className="text-right">Daily</TableHead>
                      <TableHead className="text-right">Hourly</TableHead>
                      <TableHead className="text-right">COLA</TableHead>
                      <TableHead className="text-right">Transport</TableHead>
                      <TableHead className="text-right">Meal</TableHead>
                      <TableHead className="text-right">De minimis</TableHead>
                      <TableHead>Tax status</TableHead>
                      <TableHead className="pr-5">Effective</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(({ s, emp }) => (
                      <TableRow key={s.employeeId}>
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
                                {emp.position}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{s.schedule}</Badge>
                        </TableCell>
                        <TableCell className="figure text-right text-sm font-medium">
                          {peso(s.basicSalary, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm text-muted-foreground">
                          {peso(s.dailyRate, 2)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm text-muted-foreground">
                          {peso(s.hourlyRate, 2)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm text-muted-foreground">
                          {peso(s.cola, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm text-muted-foreground">
                          {peso(s.transportAllowance, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm text-muted-foreground">
                          {peso(s.mealAllowance, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm text-present-ink">
                          {peso(s.deMinimis, 0)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {s.taxStatus}
                        </TableCell>
                        <TableCell className="figure pr-5 text-sm text-muted-foreground">
                          {s.effectiveDate || "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <div className="space-y-1.5">
                <CardTitle>Statutory Bases & Payroll Account</CardTitle>
                <CardDescription>
                  The monthly salary credit each agency charges its premium on,
                  plus the bank account net pay is credited to.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-5">Employee</TableHead>
                      <TableHead>TIN</TableHead>
                      <TableHead className="text-right">SSS base</TableHead>
                      <TableHead className="text-right">PhilHealth base</TableHead>
                      <TableHead className="text-right">Pag-IBIG base</TableHead>
                      <TableHead>Bank</TableHead>
                      <TableHead className="pr-5">Account</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map(({ s, emp }) => (
                      <TableRow key={s.employeeId}>
                        <TableCell className="pl-5 text-sm font-medium">
                          {emp.fullName}
                        </TableCell>
                        <TableCell className="figure text-sm text-muted-foreground">
                          {emp.tin}
                        </TableCell>
                        <TableCell className="figure text-right text-sm">
                          {peso(s.sssBase, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm">
                          {peso(s.philhealthBase, 0)}
                        </TableCell>
                        <TableCell className="figure text-right text-sm">
                          {peso(s.pagibigBase, 0)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{s.bank}</Badge>
                        </TableCell>
                        <TableCell className="figure pr-5 text-sm text-muted-foreground">
                          {s.bankAccount}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <NewSalaryDialog
        open={creating}
        employees={employees}
        onClose={() => setCreating(false)}
        onSaved={(structure, replaced) => {
          setCreating(false);
          const emp = empById.get(structure.employeeId);
          toast.success({
            title: `Salary structure ${replaced ? "updated" : "saved"}`,
            description: `${emp?.fullName ?? structure.employeeId} · ${peso(
              structure.basicSalary,
              0,
            )} monthly basic, effective ${structure.effectiveDate || "—"}.`,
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
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[] | { value: string; label: string }[];
  allLabel?: string;
  className?: string;
}) {
  const opts = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={className}>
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

function NewSalaryDialog({
  open,
  employees,
  onClose,
  onSaved,
}: {
  open: boolean;
  employees: Employee[];
  onClose: () => void;
  onSaved: (structure: SalaryStructure, replaced: boolean) => void;
}) {
  const [form, setForm] = useState<NewSalaryStructureInput>(() =>
    defaultsFor(employees[0]),
  );

  function set<K extends keyof NewSalaryStructureInput>(
    key: K,
    value: NewSalaryStructureInput[K],
  ) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // Switching employee reseeds the money fields from that person's record —
  // basic pay, allowance split, bank — so the form starts from something real.
  function pickEmployee(id: string) {
    const emp = employees.find((e) => e.id === id);
    if (emp) setForm(defaultsFor(emp));
  }

  const valid = form.employeeId !== "" && form.basicSalary > 0;
  const replacing = form.employeeId ? hasSalaryStructure(form.employeeId) : false;

  function submit() {
    if (!valid) return;
    const wasReplacing = hasSalaryStructure(form.employeeId);
    const saved = upsertSalaryStructure(form);
    onSaved(saved, wasReplacing);
    setForm(defaultsFor(employees[0]));
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setForm(defaultsFor(employees[0]));
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Salary Structure</DialogTitle>
          <DialogDescription>
            Set an employee's compensation. Daily and hourly rates and the
            statutory bases are derived from basic pay automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-foreground">Employee</span>
            <Select value={form.employeeId} onValueChange={pickEmployee}>
              <SelectTrigger aria-label="Employee">
                <SelectValue placeholder="Choose an employee" />
              </SelectTrigger>
              <SelectContent>
                {employees.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.fullName} · {e.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {replacing ? (
              <p className="text-xs text-late-ink">
                This employee already has a structure — saving replaces it with a
                new effective-dated one.
              </p>
            ) : null}
          </div>

          <NumberField
            id="sal-basic"
            label="Basic salary (monthly)"
            value={form.basicSalary}
            onChange={(v) => set("basicSalary", v)}
            required
          />
          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-foreground">Schedule</span>
            <Select
              value={form.schedule}
              onValueChange={(v) => set("schedule", v as NewSalaryStructureInput["schedule"])}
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

          <NumberField
            id="sal-cola"
            label="COLA"
            value={form.cola}
            onChange={(v) => set("cola", v)}
          />
          <NumberField
            id="sal-transport"
            label="Transport allowance"
            value={form.transportAllowance}
            onChange={(v) => set("transportAllowance", v)}
          />
          <NumberField
            id="sal-meal"
            label="Meal allowance"
            value={form.mealAllowance}
            onChange={(v) => set("mealAllowance", v)}
          />
          <NumberField
            id="sal-deminimis"
            label="De minimis (non-taxable)"
            value={form.deMinimis}
            onChange={(v) => set("deMinimis", v)}
          />

          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-foreground">Tax status</span>
            <Select
              value={form.taxStatus}
              onValueChange={(v) => set("taxStatus", v as NewSalaryStructureInput["taxStatus"])}
            >
              <SelectTrigger aria-label="Tax status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TAX_STATUSES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-foreground">Bank</span>
            <Select
              value={form.bank}
              onValueChange={(v) => set("bank", v as NewSalaryStructureInput["bank"])}
            >
              <SelectTrigger aria-label="Bank">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BANK_NAMES.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <TextField
            id="sal-account"
            label="Bank account"
            value={form.bankAccount}
            onChange={(v) => set("bankAccount", v)}
            placeholder="**** 0000"
          />
          <TextField
            id="sal-effective"
            label="Effective date"
            type="date"
            value={form.effectiveDate}
            onChange={(v) => set("effectiveDate", v)}
          />
        </div>

        {/* Derived, shown read-only so the officer sees the computed rates. */}
        <div className="rounded-lg border border-border bg-muted/30 p-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Derived from basic pay
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Derived label="Daily rate" value={peso(dailyRateOf(form.basicSalary), 2)} />
            <Derived label="Hourly rate" value={peso(hourlyRateOf(form.basicSalary), 2)} />
            <Derived
              label="Monthly allowance"
              value={peso(
                form.cola + form.transportAllowance + form.mealAllowance,
                0,
              )}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!valid} onClick={submit}>
            <Plus className="h-4 w-4" />
            {replacing ? "Replace structure" : "Save structure"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Seed the form from an employee's own record — real numbers to start from. */
function defaultsFor(emp: Employee | undefined): NewSalaryStructureInput {
  if (!emp) {
    return {
      employeeId: "",
      basicSalary: 0,
      schedule: "Semi-monthly",
      cola: 0,
      transportAllowance: 0,
      mealAllowance: 0,
      deMinimis: 0,
      taxStatus: "Single",
      bank: "BDO",
      bankAccount: "",
      effectiveDate: "",
    };
  }
  const cola = 1000;
  const transportAllowance = 600;
  const mealAllowance = Math.max(emp.allowance - cola - transportAllowance, 0);
  return {
    employeeId: emp.id,
    basicSalary: emp.basicSalary,
    schedule: emp.schedule,
    cola,
    transportAllowance,
    mealAllowance,
    deMinimis: 2000,
    taxStatus: "Single",
    bank: "BDO",
    bankAccount: emp.bankAccount,
    effectiveDate: "",
  };
}

function Derived({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className="figure truncate text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  onChange,
  required,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  required?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {required ? <span className="ml-0.5 text-late-ink">*</span> : null}
      </label>
      <Input
        id={id}
        type="number"
        min={0}
        inputMode="numeric"
        value={value === 0 ? "" : String(value)}
        placeholder="0"
        onChange={(e) => onChange(Number(e.target.value) || 0)}
      />
    </div>
  );
}
