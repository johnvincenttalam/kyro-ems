import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FilterX,
  Fingerprint,
  Moon,
  Pencil,
  Plus,
  Search,
  Timer,
  Upload,
  UserX,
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
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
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
import { cn } from "@/shared/lib/utils";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { timeAgo } from "@/shared/lib/date";
import { toast } from "@/shared/lib/toast";
import {
  DAY_TYPES,
  DEPARTMENTS as DEPARTMENT_LIST,
  DTR_STATUSES,
  PREMIUM_RATES,
  biometricImports,
  dayTypeFor,
  lastBiometricImport,
  upsertDtrEntry,
  useDtrEntries,
  useEmployeeDirectory,
  type DayType,
  type DtrEntry,
  type DtrEntryInput,
  type DtrStatus,
  type Employee,
} from "@/entities/payroll";

const ALL = "All";

const statusVariant: Record<
  DtrStatus,
  "present" | "late" | "absent" | "secondary" | "outline"
> = {
  Present: "present",
  Late: "late",
  Absent: "absent",
  "On Leave": "outline",
  "Rest Day": "secondary",
  Holiday: "secondary",
};

const dayTypeVariant: Record<DayType, "secondary" | "late" | "outline"> = {
  Regular: "secondary",
  "Rest Day": "outline",
  "Special Holiday": "late",
  "Regular Holiday": "late",
};

type SortKey = "date-desc" | "date-asc" | "name" | "late-desc" | "ot-desc";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "date-desc", label: "Date (newest)" },
  { key: "date-asc", label: "Date (oldest)" },
  { key: "name", label: "Name (A–Z)" },
  { key: "late-desc", label: "Late minutes (high)" },
  { key: "ot-desc", label: "Overtime (high)" },
];

const PREMIUMS = [
  { label: "Overtime", rate: `${PREMIUM_RATES.overtime * 100}%`, note: "Of the hourly rate, beyond 8 hours" },
  { label: "Night differential", rate: `+${PREMIUM_RATES.nightDiff * 100}%`, note: "Hours worked 10:00 PM – 6:00 AM" },
  { label: "Rest day", rate: `${PREMIUM_RATES.restDay * 100}%`, note: "Work rendered on a scheduled rest day" },
  { label: "Special holiday", rate: `${PREMIUM_RATES.specialHoliday * 100}%`, note: "Special (non-working) day worked" },
  { label: "Regular holiday", rate: `${PREMIUM_RATES.regularHoliday * 100}%`, note: "Regular holiday worked" },
];

/** Short, readable label for a date, e.g. "Tue, Jul 14". */
function dayLabel(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function PayrollDtrPage() {
  useDocumentTitle("DTR & Biometrics");
  const entries = useDtrEntries();
  const employees = useEmployeeDirectory();

  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<string>(ALL);
  const [dayType, setDayType] = useState<string>(ALL);
  const [dept, setDept] = useState<string>(ALL);
  const [sort, setSort] = useState<SortKey>("date-desc");

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<DtrEntry | null>(null);

  const empById = useMemo(
    () => new Map(employees.map((e) => [e.id, e])),
    [employees],
  );

  const activeFilters =
    (query.trim() ? 1 : 0) +
    (from ? 1 : 0) +
    (to ? 1 : 0) +
    (status !== ALL ? 1 : 0) +
    (dayType !== ALL ? 1 : 0) +
    (dept !== ALL ? 1 : 0);

  function clearFilters() {
    setQuery("");
    setFrom("");
    setTo("");
    setStatus(ALL);
    setDayType(ALL);
    setDept(ALL);
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries
      .map((e) => ({ e, emp: empById.get(e.employeeId) }))
      .filter((r): r is { e: DtrEntry; emp: Employee } => r.emp !== undefined)
      .filter(({ e, emp }) => {
        if (from && e.date < from) return false;
        if (to && e.date > to) return false;
        if (status !== ALL && e.status !== status) return false;
        if (dayType !== ALL && e.dayType !== dayType) return false;
        if (dept !== ALL && emp.department !== dept) return false;
        if (!q) return true;
        return (
          emp.fullName.toLowerCase().includes(q) ||
          emp.id.toLowerCase().includes(q) ||
          emp.department.toLowerCase().includes(q) ||
          emp.position.toLowerCase().includes(q)
        );
      });

    switch (sort) {
      case "date-asc":
        list.sort((a, b) => a.e.date.localeCompare(b.e.date));
        break;
      case "name":
        list.sort((a, b) => a.emp.fullName.localeCompare(b.emp.fullName));
        break;
      case "late-desc":
        list.sort((a, b) => b.e.lateMinutes - a.e.lateMinutes);
        break;
      case "ot-desc":
        list.sort((a, b) => b.e.overtimeHours - a.e.overtimeHours);
        break;
      default:
        list.sort((a, b) => b.e.date.localeCompare(a.e.date));
    }
    return list;
  }, [entries, empById, query, from, to, status, dayType, dept, sort]);

  const summary = useMemo(() => {
    const acc = {
      present: 0,
      late: 0,
      absent: 0,
      onLeave: 0,
      lateMinutes: 0,
      undertimeMinutes: 0,
      overtimeHours: 0,
      nightDiffHours: 0,
    };
    for (const { e } of rows) {
      if (e.status === "Present") acc.present += 1;
      else if (e.status === "Late") acc.late += 1;
      else if (e.status === "Absent") acc.absent += 1;
      else if (e.status === "On Leave") acc.onLeave += 1;
      acc.lateMinutes += e.lateMinutes;
      acc.undertimeMinutes += e.undertimeMinutes;
      acc.overtimeHours += e.overtimeHours;
      acc.nightDiffHours += e.nightDiffHours;
    }
    return acc;
  }, [rows]);

  return (
    <>
      <PageHeader
        eyebrow="Time & Attendance"
        title="DTR & Biometrics"
        description="Every daily time record — hours worked, late and undertime minutes, overtime, night differential, and holiday or rest-day premiums. Import from a device, or add and correct records by hand."
        actions={
          <>
            <Button variant="outline" onClick={() => setAdding(true)}>
              <Plus className="h-4 w-4" />
              Add DTR Entry
            </Button>
            <Button
              onClick={() =>
                toast.success({
                  title: "Biometric import",
                  description:
                    "Connect a device to import punches. In this demo, add records with “Add DTR Entry”.",
                })
              }
            >
              <Upload className="h-4 w-4" />
              Import from Biometrics
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Present (in view)"
          value={String(summary.present)}
          icon={CheckCircle2}
          tone="present"
          hint={`${summary.absent} absent · ${summary.onLeave} on leave`}
        />
        <StatCard
          label="Late (in view)"
          value={String(summary.late)}
          icon={Clock}
          tone="late"
          hint={`${summary.lateMinutes} late min · ${summary.undertimeMinutes} undertime min`}
        />
        <StatCard
          label="Overtime Hours (in view)"
          value={String(summary.overtimeHours)}
          icon={Timer}
          tone="primary"
          hint="Sum of filtered rows"
        />
        <StatCard
          label="Night Diff. Hours (in view)"
          value={String(summary.nightDiffHours)}
          icon={Moon}
          tone="absent"
          hint="Sum of filtered rows"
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
                placeholder="Search name, ID, department, or position…"
                className="h-10 pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground" htmlFor="dtr-from">
                From
              </label>
              <Input
                id="dtr-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="h-10 lg:w-40"
              />
              <label className="text-xs text-muted-foreground" htmlFor="dtr-to">
                To
              </label>
              <Input
                id="dtr-to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-10 lg:w-40"
              />
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
            <FilterSelect
              label="Status"
              value={status}
              onChange={setStatus}
              options={DTR_STATUSES}
              allLabel="All Statuses"
            />
            <FilterSelect
              label="Day type"
              value={dayType}
              onChange={setDayType}
              options={DAY_TYPES}
              allLabel="All Day Types"
            />
            <FilterSelect
              label="Department"
              value={dept}
              onChange={setDept}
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
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Showing {rows.length} of {entries.length} records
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

      {/* The full DTR log */}
      <Card className="mt-4">
        <CardHeader>
          <div className="space-y-1.5">
            <CardTitle>Daily Time Records</CardTitle>
            <CardDescription>
              Every record across every day. Edit any row to correct a punch, or
              add one the device missed.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                icon={Search}
                title="No records match"
                description="Try a broader search, widen the date range, or clear the filters."
                action={
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="max-h-[620px] overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Employee</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Day type</TableHead>
                    <TableHead>Time in</TableHead>
                    <TableHead>Time out</TableHead>
                    <TableHead className="text-right">Hours</TableHead>
                    <TableHead className="text-right">Late</TableHead>
                    <TableHead className="text-right">Undertime</TableHead>
                    <TableHead className="text-right">OT</TableHead>
                    <TableHead className="text-right">Night diff.</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-5 text-right">Edit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map(({ e, emp }) => (
                    <TableRow key={`${e.employeeId}-${e.date}`}>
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
                              {emp.department}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="figure whitespace-nowrap text-sm">
                        {dayLabel(e.date)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={dayTypeVariant[e.dayType]}>
                          {e.dayType}
                        </Badge>
                      </TableCell>
                      <TableCell className="figure text-sm">
                        {e.timeIn ?? "—"}
                      </TableCell>
                      <TableCell className="figure text-sm">
                        {e.timeOut ?? "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {e.hoursWorked ? e.hoursWorked : "—"}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm",
                          e.lateMinutes ? "text-late-ink" : "text-muted-foreground",
                        )}
                      >
                        {e.lateMinutes ? `${e.lateMinutes}m` : "—"}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm",
                          e.undertimeMinutes
                            ? "text-late-ink"
                            : "text-muted-foreground",
                        )}
                      >
                        {e.undertimeMinutes ? `${e.undertimeMinutes}m` : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {e.overtimeHours ? `${e.overtimeHours}h` : "—"}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {e.nightDiffHours ? `${e.nightDiffHours}h` : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[e.status]}>{e.status}</Badge>
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing(e)}
                          aria-label={`Edit ${emp.fullName} on ${e.date}`}
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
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

      {/* Reference — biometric imports and premium rates */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4 text-muted-foreground" aria-hidden />
                Last Biometric Import
              </CardTitle>
              <CardDescription>
                {lastBiometricImport.device} · {lastBiometricImport.deviceId}
              </CardDescription>
            </div>
            <Badge variant={lastBiometricImport.unmatched > 0 ? "late" : "present"}>
              {lastBiometricImport.status}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">Records imported</p>
                <p className="figure mt-1 text-lg font-semibold">
                  {lastBiometricImport.recordsImported}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Employees matched</p>
                <p className="figure mt-1 text-lg font-semibold">
                  {lastBiometricImport.employeesMatched}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Unmatched logs</p>
                <p
                  className={cn(
                    "figure mt-1 text-lg font-semibold",
                    lastBiometricImport.unmatched > 0
                      ? "text-late-ink"
                      : "text-present-ink",
                  )}
                >
                  {lastBiometricImport.unmatched}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Imported</p>
                <p className="figure mt-1 text-lg font-semibold">
                  {timeAgo(lastBiometricImport.importedAt)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Covers {lastBiometricImport.period}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-border pt-4">
              {biometricImports.slice(1).map((imp) => (
                <div
                  key={imp.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{imp.device}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {imp.id} · {imp.period}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="figure text-xs text-muted-foreground">
                      {imp.recordsImported} records
                    </span>
                    <Badge variant="secondary">{imp.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="space-y-1.5">
              <CardTitle>Premium Rates</CardTitle>
              <CardDescription>
                Applied automatically when the DTR is posted to a payroll run.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {PREMIUMS.map((p) => (
              <div
                key={p.label}
                className="flex items-start justify-between gap-3 rounded-lg border border-border p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{p.label}</p>
                  <p className="text-xs text-muted-foreground">{p.note}</p>
                </div>
                <span className="figure shrink-0 text-sm font-semibold text-hue-ink">
                  {p.rate}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        <UserX className="h-3.5 w-3.5" aria-hidden />
        Absences and undertime are deducted from the cutoff's basic pay; overtime,
        night differential, and holiday premiums are added on top.
      </p>

      <DtrEntryDialog
        key={editing ? `edit-${editing.employeeId}-${editing.date}` : "add"}
        open={adding || editing !== null}
        entry={editing}
        employees={employees}
        onClose={() => {
          setAdding(false);
          setEditing(null);
        }}
        onSaved={(saved, mode) => {
          setAdding(false);
          setEditing(null);
          const emp = empById.get(saved.employeeId);
          toast.success({
            title: mode === "add" ? "DTR record added" : "DTR record updated",
            description: `${emp?.fullName ?? saved.employeeId} · ${dayLabel(
              saved.date,
            )} · ${saved.status}.`,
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

function toInput(e: DtrEntry): DtrEntryInput {
  return {
    employeeId: e.employeeId,
    date: e.date,
    status: e.status,
    timeIn: e.timeIn ?? "",
    timeOut: e.timeOut ?? "",
    hoursWorked: e.hoursWorked,
    lateMinutes: e.lateMinutes,
    undertimeMinutes: e.undertimeMinutes,
    overtimeHours: e.overtimeHours,
    nightDiffHours: e.nightDiffHours,
  };
}

function blankInput(employeeId: string): DtrEntryInput {
  return {
    employeeId,
    date: "",
    status: "Present",
    timeIn: "08:00",
    timeOut: "17:00",
    hoursWorked: 8,
    lateMinutes: 0,
    undertimeMinutes: 0,
    overtimeHours: 0,
    nightDiffHours: 0,
  };
}

function DtrEntryDialog({
  open,
  entry,
  employees,
  onClose,
  onSaved,
}: {
  open: boolean;
  /** null = add a new record; an entry = edit that record. */
  entry: DtrEntry | null;
  employees: Employee[];
  onClose: () => void;
  onSaved: (entry: DtrEntry, mode: "add" | "edit") => void;
}) {
  const isEdit = entry !== null;
  const [form, setForm] = useState<DtrEntryInput>(() =>
    entry ? toInput(entry) : blankInput(employees[0]?.id ?? ""),
  );

  function set<K extends keyof DtrEntryInput>(key: K, value: DtrEntryInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const valid = form.employeeId !== "" && form.date !== "";
  const dayType = form.date ? dayTypeFor(form.date) : null;

  function submit() {
    if (!valid) return;
    const saved = upsertDtrEntry(form);
    onSaved(saved, isEdit ? "edit" : "add");
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit DTR Record" : "Add DTR Record"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Correct this daily time record. The day type follows the date."
              : "Manually add a daily time record the biometric device missed."}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-foreground">Employee</span>
            <Select
              value={form.employeeId}
              onValueChange={(v) => set("employeeId", v)}
              disabled={isEdit}
            >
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
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="dtr-date" className="text-sm font-medium text-foreground">
              Date
              <span className="ml-0.5 text-late-ink">*</span>
            </label>
            <Input
              id="dtr-date"
              type="date"
              value={form.date}
              disabled={isEdit}
              onChange={(e) => set("date", e.target.value)}
            />
            {dayType ? (
              <p className="text-xs text-muted-foreground">
                Day type:{" "}
                <span className="font-medium text-foreground">{dayType}</span>
              </p>
            ) : null}
          </div>

          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-foreground">Status</span>
            <Select
              value={form.status}
              onValueChange={(v) => set("status", v as DtrStatus)}
            >
              <SelectTrigger aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DTR_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <NumberField
            id="dtr-hours"
            label="Hours worked"
            value={form.hoursWorked}
            onChange={(v) => set("hoursWorked", v)}
          />

          <TimeField
            id="dtr-in"
            label="Time in"
            value={form.timeIn}
            onChange={(v) => set("timeIn", v)}
          />
          <TimeField
            id="dtr-out"
            label="Time out"
            value={form.timeOut}
            onChange={(v) => set("timeOut", v)}
          />

          <NumberField
            id="dtr-late"
            label="Late (minutes)"
            value={form.lateMinutes}
            onChange={(v) => set("lateMinutes", v)}
          />
          <NumberField
            id="dtr-undertime"
            label="Undertime (minutes)"
            value={form.undertimeMinutes}
            onChange={(v) => set("undertimeMinutes", v)}
          />
          <NumberField
            id="dtr-ot"
            label="Overtime (hours)"
            value={form.overtimeHours}
            onChange={(v) => set("overtimeHours", v)}
          />
          <NumberField
            id="dtr-nd"
            label="Night differential (hours)"
            value={form.nightDiffHours}
            onChange={(v) => set("nightDiffHours", v)}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!valid} onClick={submit}>
            {isEdit ? (
              <>
                <Pencil className="h-4 w-4" />
                Save changes
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Add record
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TimeField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
      </label>
      <Input id={id} type="time" value={value} onChange={(e) => onChange(e.target.value)} />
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
