import { useMemo, useState } from "react";
import {
  Activity,
  ChevronDown,
  FilterX,
  FolderKanban,
  Plus,
  Search,
  UserCheck,
  Users,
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
import { cn } from "@/shared/lib/utils";
import {
  DEPARTMENTS as DEPARTMENT_LIST,
  PROJECT_STATUSES,
  addProject,
  assignEmployeeToProject,
  projectIdOf,
  useAssignments,
  useEmployeeDirectory,
  useProjects,
  type NewProjectInput,
  type Project,
  type ProjectStatus,
} from "@/entities/payroll";

const ALL = "All";
const NO_LEAD = "__none__";

type ProjectSort = "name" | "team-desc" | "status";

const PROJECT_SORTS: { key: ProjectSort; label: string }[] = [
  { key: "name", label: "Name (A–Z)" },
  { key: "team-desc", label: "Team size (high → low)" },
  { key: "status", label: "Status" },
];

const STATUS_ORDER: Record<ProjectStatus, number> = {
  Active: 0,
  "On Hold": 1,
  Completed: 2,
};

function statusVariant(
  status: ProjectStatus,
): "present" | "late" | "secondary" {
  switch (status) {
    case "Active":
      return "present";
    case "On Hold":
      return "late";
    default:
      return "secondary";
  }
}

/** A small hue chip carrying the project code — colour is identity here. */
function ProjectMark({ project }: { project: Project }) {
  return (
    <span
      className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-xs font-semibold"
      style={{
        backgroundColor: `hsl(${project.hue} 62% 50% / 0.14)`,
        color: `hsl(${project.hue} 62% 34%)`,
      }}
      aria-hidden
    >
      {project.code}
    </span>
  );
}

export default function PayrollProjectsPage() {
  useDocumentTitle("Projects");
  const assignments = useAssignments();
  const projects = useProjects();
  const employees = useEmployeeDirectory();

  // Project-overview filters.
  const [projectQuery, setProjectQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [projectSort, setProjectSort] = useState<ProjectSort>("name");

  // Assignment-roster filters. `projectFilter` is also driven by a card click.
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>(ALL);
  const [projectFilter, setProjectFilter] = useState<string>(ALL);

  const [creating, setCreating] = useState(false);
  // Collapsed by default so the overview doesn't push the assignment roster down
  // the page — the roster is the working surface; the cards are reference.
  const [showProjects, setShowProjects] = useState(false);

  const empById = useMemo(() => {
    const m = new Map(employees.map((e) => [e.id, e]));
    return m;
  }, [employees]);

  // Every employee with their live project resolved (reassignment over seed).
  const roster = useMemo(
    () =>
      employees.map((employee) => ({
        employee,
        projectId: projectIdOf(employee, assignments),
      })),
    [employees, assignments],
  );

  const countByProject = useMemo(() => {
    const map = new Map<string, number>();
    for (const { projectId } of roster) {
      map.set(projectId, (map.get(projectId) ?? 0) + 1);
    }
    return map;
  }, [roster]);

  const visibleProjects = useMemo(() => {
    const q = projectQuery.trim().toLowerCase();
    const rows = projects.filter((p) => {
      if (statusFilter !== ALL && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q)
      );
    });
    const sorted = [...rows];
    switch (projectSort) {
      case "team-desc":
        sorted.sort(
          (a, b) =>
            (countByProject.get(b.id) ?? 0) - (countByProject.get(a.id) ?? 0),
        );
        break;
      case "status":
        sorted.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
        break;
      default:
        sorted.sort((a, b) => a.name.localeCompare(b.name));
    }
    return sorted;
  }, [projects, projectQuery, statusFilter, projectSort, countByProject]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roster.filter(({ employee, projectId }) => {
      if (projectFilter !== ALL && projectId !== projectFilter) return false;
      if (deptFilter !== ALL && employee.department !== deptFilter) return false;
      if (!q) return true;
      return (
        employee.fullName.toLowerCase().includes(q) ||
        employee.id.toLowerCase().includes(q) ||
        employee.position.toLowerCase().includes(q)
      );
    });
  }, [roster, query, deptFilter, projectFilter]);

  const activeCount = projects.filter((p) => p.status === "Active").length;
  const avgTeam = projects.length
    ? Math.round(employees.length / projects.length)
    : 0;

  const projectFiltersActive =
    (projectQuery.trim() ? 1 : 0) + (statusFilter !== ALL ? 1 : 0);
  const rosterFiltersActive =
    (query.trim() ? 1 : 0) +
    (deptFilter !== ALL ? 1 : 0) +
    (projectFilter !== ALL ? 1 : 0);

  function reassign(employeeId: string, projectId: string) {
    const emp = empById.get(employeeId);
    const project = projects.find((p) => p.id === projectId);
    if (!emp || !project) return;
    assignEmployeeToProject(employeeId, projectId);
    toast.success({
      title: `${emp.fullName} → ${project.name}`,
      description: `Now charged to ${project.code}. Applies to the next payroll run.`,
    });
  }

  function clearRosterFilters() {
    setQuery("");
    setDeptFilter(ALL);
    setProjectFilter(ALL);
  }

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="Projects"
        description="Cost centers employees are charged to. Assign each person to a project so payroll cost can be reported per project."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Projects"
          value={String(projects.length)}
          icon={FolderKanban}
          hint={`${activeCount} active`}
        />
        <StatCard
          label="Active"
          value={String(activeCount)}
          icon={Activity}
          tone="present"
          hint="Currently running"
        />
        <StatCard
          label="Employees Assigned"
          value={String(employees.length)}
          icon={UserCheck}
          tone="primary"
          hint={`Across ${projects.length} projects`}
        />
        <StatCard
          label="Avg Team Size"
          value={String(avgTeam)}
          icon={Users}
          tone="late"
          hint="Members per project"
        />
      </div>

      {/* Project overview — collapsible so it doesn't push the roster down.
          Each card doubles as a roster filter when expanded. */}
      <Card className="mt-4">
        <button
          type="button"
          aria-expanded={showProjects}
          onClick={() => setShowProjects((v) => !v)}
          className="flex w-full items-center justify-between gap-3 rounded-lg p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <FolderKanban className="h-[18px] w-[18px] shrink-0 text-hue" aria-hidden />
            <span className="text-sm font-medium text-foreground">Project overview</span>
            <Badge variant="secondary">{projects.length}</Badge>
            {projectFilter !== ALL ? (
              <Badge variant="present" className="truncate">
                Roster filtered ·{" "}
                {projects.find((p) => p.id === projectFilter)?.name}
              </Badge>
            ) : (
              <span className="hidden truncate text-xs text-muted-foreground sm:inline">
                {activeCount} active · tap a card to filter the roster
              </span>
            )}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
              showProjects && "rotate-180",
            )}
            aria-hidden
          />
        </button>

        {showProjects ? (
          <div className="space-y-3 border-t border-border p-4">
            {/* Filter bar */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={projectQuery}
                  onChange={(e) => setProjectQuery(e.target.value)}
                  placeholder="Search projects by name, code, or client…"
                  className="h-10 pl-9"
                />
              </div>
              <FilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={PROJECT_STATUSES}
                allLabel="All Statuses"
                className="sm:w-44"
              />
              <FilterSelect
                label="Sort projects"
                value={projectSort}
                onChange={(v) => setProjectSort(v as ProjectSort)}
                options={PROJECT_SORTS.map((s) => ({ value: s.key, label: s.label }))}
                className="sm:w-52"
              />
              {projectFiltersActive ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setProjectQuery("");
                    setStatusFilter(ALL);
                  }}
                >
                  <FilterX className="h-4 w-4" />
                  Clear
                </Button>
              ) : null}
            </div>

            {visibleProjects.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No projects match"
                description="Try a broader search or clear the filters."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleProjects.map((project) => {
            const count = countByProject.get(project.id) ?? 0;
            const manager = empById.get(project.managerId);
            const active = projectFilter === project.id;
            return (
              <button
                key={project.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setProjectFilter((cur) => (cur === project.id ? ALL : project.id))
                }
                className={cn(
                  "flex flex-col gap-3 rounded-lg border border-border bg-card p-4 text-left transition-colors",
                  "hover:border-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active && "border-foreground/25 bg-muted/40",
                )}
              >
                <div className="flex items-start gap-3">
                  <ProjectMark project={project} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {project.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {project.client}
                    </p>
                  </div>
                  <Badge variant={statusVariant(project.status)}>
                    {project.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" aria-hidden />
                    <span className="figure font-medium text-foreground">
                      {count}
                    </span>
                    {count === 1 ? "member" : "members"}
                  </span>
                  {manager ? (
                    <span className="truncate text-xs text-muted-foreground">
                      Lead: {manager.fullName}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">No lead yet</span>
                  )}
                </div>
              </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </Card>

      {/* Assignment roster — change any employee's project inline. */}
      <Card className="mt-4">
        <CardHeader>
          <div className="space-y-1.5">
            <CardTitle>Assign Employees</CardTitle>
            <CardDescription>
              Set the project each employee is charged to. Changes apply to the
              next payroll run.
            </CardDescription>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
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
              label="Department"
              value={deptFilter}
              onChange={setDeptFilter}
              options={DEPARTMENT_LIST}
              allLabel="All Departments"
              className="sm:w-48"
            />
            <FilterSelect
              label="Project"
              value={projectFilter}
              onChange={setProjectFilter}
              options={projects.map((p) => ({ value: p.id, label: p.name }))}
              allLabel="All Projects"
              className="sm:w-52"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex items-center justify-between gap-3 px-5 pb-3">
            <p className="text-xs text-muted-foreground">
              Showing {filtered.length} of {employees.length} employees
              {rosterFiltersActive
                ? ` · ${rosterFiltersActive} filter${rosterFiltersActive > 1 ? "s" : ""} active`
                : ""}
            </p>
            {rosterFiltersActive ? (
              <Button variant="ghost" size="sm" onClick={clearRosterFilters}>
                <FilterX className="h-4 w-4" />
                Clear filters
              </Button>
            ) : null}
          </div>
          <div className="overflow-x-auto">
            {filtered.length === 0 ? (
              <div className="px-5 pb-5">
                <EmptyState
                  icon={Search}
                  title="No employees match"
                  description="Try a broader search or clear the filters."
                  action={
                    <Button variant="outline" onClick={clearRosterFilters}>
                      Clear filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="pr-5">Assigned Project</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(({ employee, projectId }) => (
                    <TableRow key={employee.id}>
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-3">
                          <InitialsAvatar
                            initials={employee.initials}
                            hue={employee.hue}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {employee.fullName}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {employee.id} · {employee.position}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {employee.department}
                      </TableCell>
                      <TableCell className="pr-5">
                        <Select
                          value={projectId}
                          onValueChange={(v) => reassign(employee.id, v)}
                        >
                          <SelectTrigger
                            className="w-60"
                            aria-label={`Project for ${employee.fullName}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {projects.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.code} · {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>

      <NewProjectDialog
        open={creating}
        leads={employees.map((e) => ({ id: e.id, name: e.fullName }))}
        onClose={() => setCreating(false)}
        onCreated={(project) => {
          setCreating(false);
          toast.success({
            title: `${project.name} created`,
            description: `${project.id} · ${project.code}. Ready to assign people.`,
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

const EMPTY_PROJECT: NewProjectInput = {
  code: "",
  name: "",
  client: "",
  status: "Active",
  startDate: "",
  endDate: "",
  managerId: "",
};

function NewProjectDialog({
  open,
  leads,
  onClose,
  onCreated,
}: {
  open: boolean;
  leads: { id: string; name: string }[];
  onClose: () => void;
  onCreated: (project: Project) => void;
}) {
  const [form, setForm] = useState<NewProjectInput>(EMPTY_PROJECT);

  function set<K extends keyof NewProjectInput>(key: K, value: NewProjectInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function reset() {
    setForm(EMPTY_PROJECT);
  }

  const valid = form.name.trim().length > 0;

  function submit() {
    if (!valid) return;
    const project = addProject(form);
    reset();
    onCreated(project);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Project</DialogTitle>
          <DialogDescription>
            Open a cost center employees can be charged to. Only the name is
            required; a code is generated if you leave it blank.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="proj-name"
            label="Project name"
            value={form.name}
            onChange={(v) => set("name", v)}
            required
          />
          <TextField
            id="proj-code"
            label="Code"
            value={form.code}
            onChange={(v) => set("code", v)}
            placeholder="e.g. RTL — auto if blank"
          />
          <TextField
            id="proj-client"
            label="Client"
            value={form.client}
            onChange={(v) => set("client", v)}
            placeholder="Internal if blank"
          />
          <div className="grid gap-1.5">
            <span className="text-sm font-medium text-foreground">Status</span>
            <Select
              value={form.status}
              onValueChange={(v) => set("status", v as ProjectStatus)}
            >
              <SelectTrigger aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROJECT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <TextField
            id="proj-start"
            label="Start date"
            type="date"
            value={form.startDate}
            onChange={(v) => set("startDate", v)}
          />
          <TextField
            id="proj-end"
            label="End date"
            type="date"
            value={form.endDate}
            onChange={(v) => set("endDate", v)}
          />
          <div className="grid gap-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-foreground">Project lead</span>
            <Select
              value={form.managerId || NO_LEAD}
              onValueChange={(v) => set("managerId", v === NO_LEAD ? "" : v)}
            >
              <SelectTrigger aria-label="Project lead">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_LEAD}>— No lead yet —</SelectItem>
                {leads.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button disabled={!valid} onClick={submit}>
            <Plus className="h-4 w-4" />
            Create Project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
