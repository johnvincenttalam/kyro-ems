import { useMemo, useState } from "react";
import { FileText, FilterX, Pencil, Search, UserPlus } from "lucide-react";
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
  DEPARTMENTS as DEPARTMENT_LIST,
  EMPLOYMENT_STATUSES,
  PAY_SCHEDULES,
  addEmployee,
  allProjects,
  findProjectById,
  lineFor,
  updateEmployee,
  useEmployeeDirectory,
  useProjects,
  type Department,
  type Employee,
  type EmploymentStatus,
  type NewEmployeeInput,
  type PaySchedule,
} from "@/entities/payroll";
import { peso } from "@/shared/lib/currency";

type SortKey = "name" | "salary-desc" | "salary-asc" | "recent";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "name", label: "Name (A–Z)" },
  { key: "salary-desc", label: "Salary (high → low)" },
  { key: "salary-asc", label: "Salary (low → high)" },
  { key: "recent", label: "Recently hired" },
];

const ALL = "All";

function statusVariant(
  status: EmploymentStatus,
): "present" | "default" | "late" | "secondary" {
  switch (status) {
    case "Regular":
      return "present";
    case "Probationary":
      return "late";
    case "Contractual":
      return "default";
    default:
      return "secondary";
  }
}

export default function EmployeesPage() {
  useDocumentTitle("Employees");
  const employees = useEmployeeDirectory();
  const projectList = useProjects();

  const [query, setQuery] = useState("");
  const [dept, setDept] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);
  const [project, setProject] = useState<string>(ALL);
  const [schedule, setSchedule] = useState<string>(ALL);
  const [sort, setSort] = useState<SortKey>("name");
  const [selected, setSelected] = useState<Employee | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  const activeFilters =
    (query.trim() ? 1 : 0) +
    (dept !== ALL ? 1 : 0) +
    (status !== ALL ? 1 : 0) +
    (project !== ALL ? 1 : 0) +
    (schedule !== ALL ? 1 : 0);

  function clearFilters() {
    setQuery("");
    setDept(ALL);
    setStatus(ALL);
    setProject(ALL);
    setSchedule(ALL);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = employees.filter((e) => {
      if (dept !== ALL && e.department !== dept) return false;
      if (status !== ALL && e.status !== status) return false;
      if (project !== ALL && e.projectId !== project) return false;
      if (schedule !== ALL && e.schedule !== schedule) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.position.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q)
      );
    });

    const sorted = [...rows];
    switch (sort) {
      case "salary-desc":
        sorted.sort((a, b) => b.basicSalary - a.basicSalary);
        break;
      case "salary-asc":
        sorted.sort((a, b) => a.basicSalary - b.basicSalary);
        break;
      case "recent":
        sorted.sort((a, b) => b.dateHired.localeCompare(a.dateHired));
        break;
      default:
        sorted.sort((a, b) => a.fullName.localeCompare(b.fullName));
    }
    return sorted;
  }, [employees, query, dept, status, project, schedule, sort]);

  const totalPayroll = useMemo(
    () => filtered.reduce((sum, e) => sum + e.basicSalary, 0),
    [filtered],
  );
  const regularCount = useMemo(
    () => filtered.filter((e) => e.status === "Regular").length,
    [filtered],
  );

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="Employees"
        description="Manage employee records, 201 files, and compensation details."
        actions={
          <Button onClick={() => setAdding(true)}>
            <UserPlus className="h-4 w-4" />
            Add Employee
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label={activeFilters ? "Matching Employees" : "Total Employees"}
          value={String(filtered.length)}
          icon={UserPlus}
          hint={`${employees.length} on file`}
        />
        <StatCard
          label="Regular (in view)"
          value={String(regularCount)}
          icon={FileText}
          tone="present"
          hint="Filtered result"
        />
        <StatCard
          label="Monthly Basic (in view)"
          value={peso(totalPayroll, 0)}
          icon={FileText}
          tone="primary"
          hint="Sum of filtered rows"
        />
      </div>

      <Card className="mt-4">
        <CardContent className="p-4">
          {/* Filter bar */}
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, ID, position, or email…"
                className="h-10 pl-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
              <FilterSelect
                label="Department"
                value={dept}
                onChange={setDept}
                options={DEPARTMENT_LIST}
                allLabel="All Departments"
              />
              <FilterSelect
                label="Status"
                value={status}
                onChange={setStatus}
                options={EMPLOYMENT_STATUSES}
                allLabel="All Statuses"
              />
              <FilterSelect
                label="Project"
                value={project}
                onChange={setProject}
                options={projectList.map((p) => ({ value: p.id, label: p.name }))}
                allLabel="All Projects"
              />
              <FilterSelect
                label="Schedule"
                value={schedule}
                onChange={setSchedule}
                options={PAY_SCHEDULES}
                allLabel="All Schedules"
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
              Showing {filtered.length} of {employees.length} employees
              {activeFilters ? ` · ${activeFilters} filter${activeFilters > 1 ? "s" : ""} active` : ""}
            </p>
            {activeFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <FilterX className="h-4 w-4" />
                Clear filters
              </Button>
            ) : null}
          </div>

          {/* Table */}
          <div className="mt-2 overflow-x-auto">
            {filtered.length === 0 ? (
              <div className="py-4">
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
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Basic Salary</TableHead>
                    <TableHead className="text-right">201 File</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <InitialsAvatar initials={e.initials} hue={e.hue} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {e.fullName}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {e.id} · {e.position}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {e.department}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {findProjectById(e.projectId)?.name ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(e.status)}>{e.status}</Badge>
                      </TableCell>
                      <TableCell className="figure text-right font-medium">
                        {peso(e.basicSalary, 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelected(e)}
                          >
                            <FileText className="h-4 w-4" />
                            View
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditing(e)}
                          >
                            <Pencil className="h-4 w-4" />
                            Edit
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>

      <EmployeeDialog
        employee={selected}
        onClose={() => setSelected(null)}
        onEdit={(emp) => {
          setSelected(null);
          setEditing(emp);
        }}
      />
      <EmployeeFormDialog
        key={editing ? `edit-${editing.id}` : "add"}
        open={adding || editing !== null}
        employee={editing}
        onClose={() => {
          setAdding(false);
          setEditing(null);
        }}
        onSaved={(emp, mode) => {
          setAdding(false);
          setEditing(null);
          toast.success({
            title: mode === "add" ? `${emp.fullName} added` : `${emp.fullName} updated`,
            description:
              mode === "add"
                ? `${emp.id} · ${emp.position}. On file for payroll and HR.`
                : `${emp.id} · changes saved.`,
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
  /** When provided, an "All" option is prepended (a filter, not a sort). */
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

const EMPTY_FORM: NewEmployeeInput = {
  firstName: "",
  lastName: "",
  position: "",
  department: "Operations",
  status: "Probationary",
  schedule: "Semi-monthly",
  dateHired: "",
  email: "",
  phone: "",
  basicSalary: 0,
  allowance: 0,
  projectId: allProjects()[0]?.id ?? "",
  sssNo: "",
  philhealthNo: "",
  pagibigNo: "",
  tin: "",
  bankAccount: "",
};

/** Map an existing employee back to the editable form fields. */
function toInput(e: Employee): NewEmployeeInput {
  return {
    firstName: e.firstName,
    lastName: e.lastName,
    position: e.position,
    department: e.department,
    status: e.status,
    schedule: e.schedule,
    dateHired: e.dateHired,
    email: e.email,
    phone: e.phone,
    basicSalary: e.basicSalary,
    allowance: e.allowance,
    projectId: e.projectId,
    sssNo: e.sssNo,
    philhealthNo: e.philhealthNo,
    pagibigNo: e.pagibigNo,
    tin: e.tin,
    bankAccount: e.bankAccount,
  };
}

function EmployeeFormDialog({
  open,
  employee,
  onClose,
  onSaved,
}: {
  open: boolean;
  /** null = add a new employee; an employee = edit that record. */
  employee: Employee | null;
  onClose: () => void;
  onSaved: (employee: Employee, mode: "add" | "edit") => void;
}) {
  const isEdit = employee !== null;
  const projectList = useProjects();
  const [form, setForm] = useState<NewEmployeeInput>(
    employee ? toInput(employee) : EMPTY_FORM,
  );

  function set<K extends keyof NewEmployeeInput>(key: K, value: NewEmployeeInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const valid =
    form.firstName.trim().length > 0 &&
    form.lastName.trim().length > 0 &&
    form.position.trim().length > 0 &&
    form.basicSalary > 0;

  function submit() {
    if (!valid) return;
    // The store trims free-text fields and derives a missing email — see
    // `cleanInput` there. The page just hands over what the form holds.
    const saved = isEdit
      ? updateEmployee(employee.id, form)
      : addEmployee(form);
    onSaved(saved, isEdit ? "edit" : "add");
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${employee.fullName}` : "Add Employee"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `${employee.id} · update this 201 file. Name, position, and basic salary are required.`
              : "Create a 201 file. Name, position, and basic salary are required; the rest can be completed later."}
          </DialogDescription>
        </DialogHeader>

        <FormSection title="Personal">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="emp-first"
              label="First name"
              value={form.firstName}
              onChange={(v) => set("firstName", v)}
              required
            />
            <TextField
              id="emp-last"
              label="Last name"
              value={form.lastName}
              onChange={(v) => set("lastName", v)}
              required
            />
            <TextField
              id="emp-email"
              label="Email"
              type="email"
              value={form.email}
              onChange={(v) => set("email", v)}
              placeholder="auto from name if left blank"
            />
            <TextField
              id="emp-phone"
              label="Phone"
              value={form.phone}
              onChange={(v) => set("phone", v)}
              placeholder="0917-000-0000"
            />
          </div>
        </FormSection>

        <FormSection title="Employment">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="emp-position"
              label="Position"
              value={form.position}
              onChange={(v) => set("position", v)}
              required
            />
            <SelectField
              label="Department"
              value={form.department}
              onChange={(v) => set("department", v as Department)}
              options={DEPARTMENT_LIST}
            />
            <SelectField
              label="Employment status"
              value={form.status}
              onChange={(v) => set("status", v as EmploymentStatus)}
              options={EMPLOYMENT_STATUSES}
            />
            <SelectField
              label="Pay schedule"
              value={form.schedule}
              onChange={(v) => set("schedule", v as PaySchedule)}
              options={PAY_SCHEDULES}
            />
            <SelectField
              label="Assigned project"
              value={form.projectId}
              onChange={(v) => set("projectId", v)}
              options={projectList.map((p) => ({ value: p.id, label: p.name }))}
            />
            <TextField
              id="emp-hired"
              label="Date hired"
              type="date"
              value={form.dateHired}
              onChange={(v) => set("dateHired", v)}
            />
          </div>
        </FormSection>

        <FormSection title="Compensation">
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              id="emp-basic"
              label="Basic salary (monthly)"
              value={form.basicSalary}
              onChange={(v) => set("basicSalary", v)}
              required
            />
            <NumberField
              id="emp-allowance"
              label="Allowance (monthly)"
              value={form.allowance}
              onChange={(v) => set("allowance", v)}
            />
            <TextField
              id="emp-bank"
              label="Bank account"
              value={form.bankAccount}
              onChange={(v) => set("bankAccount", v)}
              placeholder="**** 0000"
            />
          </div>
        </FormSection>

        <FormSection title="Government IDs">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="emp-sss"
              label="SSS No."
              value={form.sssNo}
              onChange={(v) => set("sssNo", v)}
            />
            <TextField
              id="emp-philhealth"
              label="PhilHealth No."
              value={form.philhealthNo}
              onChange={(v) => set("philhealthNo", v)}
            />
            <TextField
              id="emp-pagibig"
              label="Pag-IBIG No."
              value={form.pagibigNo}
              onChange={(v) => set("pagibigNo", v)}
            />
            <TextField
              id="emp-tin"
              label="TIN"
              value={form.tin}
              onChange={(v) => set("tin", v)}
            />
          </div>
        </FormSection>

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
                <UserPlus className="h-4 w-4" />
                Add Employee
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {title}
      </p>
      {children}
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
  required,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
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

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[] | { value: string; label: string }[];
}) {
  const opts = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {opts.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// ---------------------------------------------------------------------------

function EmployeeDialog({
  employee,
  onClose,
  onEdit,
}: {
  employee: Employee | null;
  onClose: () => void;
  onEdit: (employee: Employee) => void;
}) {
  const line = employee ? lineFor(employee.id) : undefined;
  return (
    <Dialog open={!!employee} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl">
        {employee ? (
          <>
            <DialogHeader>
              <div className="flex items-center gap-4">
                <InitialsAvatar
                  initials={employee.initials}
                  hue={employee.hue}
                  size="lg"
                />
                <div>
                  <DialogTitle>{employee.fullName}</DialogTitle>
                  <p className="text-sm text-muted-foreground">
                    {employee.position} · {employee.department}
                  </p>
                  <Badge variant="secondary" className="mt-1">
                    {employee.id}
                  </Badge>
                </div>
              </div>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Employment Status" value={employee.status} />
              <Field
                label="Assigned Project"
                value={findProjectById(employee.projectId)?.name ?? "—"}
              />
              <Field label="Pay Schedule" value={employee.schedule} />
              <Field label="Date Hired" value={employee.dateHired || "—"} />
              <Field label="Email" value={employee.email} />
              <Field label="Phone" value={employee.phone || "—"} />
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Government IDs
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="SSS No." value={employee.sssNo || "—"} />
                <Field label="PhilHealth No." value={employee.philhealthNo || "—"} />
                <Field label="Pag-IBIG No." value={employee.pagibigNo || "—"} />
                <Field label="TIN" value={employee.tin || "—"} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Basic Salary" value={peso(employee.basicSalary)} strong />
              <Field label="Allowance" value={peso(employee.allowance)} strong />
              <Field
                label="Net (this cutoff)"
                value={line ? peso(line.netPay) : "—"}
                strong
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button onClick={() => onEdit(employee)}>
                <Pencil className="h-4 w-4" />
                Edit employee
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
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
            : "truncate text-sm text-foreground"
        }
      >
        {value}
      </p>
    </div>
  );
}
