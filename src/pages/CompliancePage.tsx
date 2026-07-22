import { useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FilterX,
  Landmark,
  Search,
  ShieldPlus,
} from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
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
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  DEPARTMENTS as DEPARTMENT_LIST,
  EMPLOYMENT_STATUSES,
  computePagibig,
  computePagibigEmployer,
  computePhilHealth,
  computePhilHealthEmployer,
  computeSSS,
  computeSSSEmployer,
  computeWithholdingTax,
  employees,
  type Employee,
} from "@/entities/payroll";
import { peso, pesoK } from "@/shared/lib/currency";
import { downloadTextFile } from "@/shared/lib/download";
import { toast } from "@/shared/lib/toast";

const ALL = "All";

// ---------------------------------------------------------------------------
// Filing periods — statutory contributions are remitted monthly, so the page
// works one filing month at a time. The list runs back from the current open
// month; earlier months are already filed. The anchor is a fixed constant so
// the demo is stable (and so nothing calls a clock in render).
// ---------------------------------------------------------------------------

const FILING_ANCHOR = { year: 2026, month: 7 }; // July 2026 — the open month

interface FilingPeriod {
  key: string; // "2026-07"
  year: number;
  month: number; // 1–12
  label: string; // "July 2026"
  short: string; // "Jul 2026"
  status: "Open" | "Filed";
  /** Remittance deadline label (the SSS/PhilHealth 10th-of-next-month rule). */
  deadline: string;
  /** When it was filed (past months only). */
  filedOn: string | null;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function buildPeriods(count: number): FilingPeriod[] {
  const out: FilingPeriod[] = [];
  for (let i = 0; i < count; i++) {
    // Walk back i months from the anchor.
    const totalMonth = FILING_ANCHOR.year * 12 + (FILING_ANCHOR.month - 1) - i;
    const year = Math.floor(totalMonth / 12);
    const month = (totalMonth % 12) + 1; // 1–12
    // Deadline: the 10th of the following month (illustrative common cutoff).
    const nextTotal = totalMonth + 1;
    const nY = Math.floor(nextTotal / 12);
    const nM = (nextTotal % 12) + 1;
    out.push({
      key: `${year}-${String(month).padStart(2, "0")}`,
      year,
      month,
      label: `${MONTHS[month - 1]} ${year}`,
      short: `${MONTHS[month - 1].slice(0, 3)} ${year}`,
      status: i === 0 ? "Open" : "Filed",
      deadline: `${MONTHS[nM - 1].slice(0, 3)} 10, ${nY}`,
      filedOn: i === 0 ? null : `${MONTHS[nM - 1].slice(0, 3)} 8, ${nY}`,
    });
  }
  return out;
}

const PERIODS = buildPeriods(12);

// ---------------------------------------------------------------------------
// Per-employee statutory line for a filing month (employee + employer shares).
// SSS/PhilHealth/Pag-IBIG/tax are salary-driven, so they are stable month to
// month — what changes across periods is the filing status and the deadline.
// ---------------------------------------------------------------------------

interface StatLine {
  emp: Employee;
  sss: number;
  sssEr: number;
  philhealth: number;
  philhealthEr: number;
  pagibig: number;
  pagibigEr: number;
  tax: number;
  eeTotal: number;
  erTotal: number;
  grandTotal: number;
}

function statLineFor(e: Employee): StatLine {
  const sss = computeSSS(e.basicSalary);
  const philhealth = computePhilHealth(e.basicSalary);
  const pagibig = computePagibig(e.basicSalary);
  const tax = computeWithholdingTax(e.basicSalary - (sss + philhealth + pagibig));
  const sssEr = computeSSSEmployer(e.basicSalary);
  const philhealthEr = computePhilHealthEmployer(e.basicSalary);
  const pagibigEr = computePagibigEmployer(e.basicSalary);
  const eeTotal = sss + philhealth + pagibig + tax;
  const erTotal = sssEr + philhealthEr + pagibigEr;
  return {
    emp: e,
    sss, sssEr,
    philhealth, philhealthEr,
    pagibig, pagibigEr,
    tax,
    eeTotal,
    erTotal,
    grandTotal: eeTotal + erTotal,
  };
}

const ALL_LINES: StatLine[] = employees.map(statLineFor);

type Totals = {
  sss: number;
  philhealth: number;
  pagibig: number;
  tax: number;
  ee: number;
  er: number;
};

function sumTotals(lines: StatLine[]): Totals {
  return lines.reduce(
    (a, r) => ({
      sss: a.sss + r.sss,
      philhealth: a.philhealth + r.philhealth,
      pagibig: a.pagibig + r.pagibig,
      tax: a.tax + r.tax,
      ee: a.ee + r.eeTotal,
      er: a.er + r.erTotal,
    }),
    { sss: 0, philhealth: 0, pagibig: 0, tax: 0, ee: 0, er: 0 },
  );
}

// ---------------------------------------------------------------------------
// Government forms — each generates a real CSV over the currently-filtered set.
// ---------------------------------------------------------------------------

type FormColumn = { header: string; value: (l: StatLine) => string | number };

interface GovForm {
  code: string;
  desc: string;
  agency: "BIR" | "SSS" | "PhilHealth" | "Pag-IBIG";
  columns: FormColumn[];
}

const n2 = (v: number) => v.toFixed(2);

const FORMS: GovForm[] = [
  {
    code: "BIR 1601-C",
    desc: "Monthly withholding tax remittance",
    agency: "BIR",
    columns: [
      { header: "TIN", value: (l) => l.emp.tin },
      { header: "Employee", value: (l) => l.emp.fullName },
      { header: "Taxable Compensation", value: (l) => n2(l.emp.basicSalary - (l.sss + l.philhealth + l.pagibig)) },
      { header: "Tax Withheld", value: (l) => n2(l.tax) },
    ],
  },
  {
    code: "BIR 2316",
    desc: "Certificate of compensation / tax withheld",
    agency: "BIR",
    columns: [
      { header: "TIN", value: (l) => l.emp.tin },
      { header: "Employee", value: (l) => l.emp.fullName },
      { header: "Gross Compensation", value: (l) => n2(l.emp.basicSalary + l.emp.allowance) },
      { header: "Non-Taxable", value: (l) => n2(l.emp.allowance) },
      { header: "SSS/PHIC/HDMF", value: (l) => n2(l.sss + l.philhealth + l.pagibig) },
      { header: "Tax Withheld", value: (l) => n2(l.tax) },
    ],
  },
  {
    code: "BIR Alphalist",
    desc: "Alphabetical list of employees",
    agency: "BIR",
    columns: [
      { header: "TIN", value: (l) => l.emp.tin },
      { header: "Last Name", value: (l) => l.emp.lastName },
      { header: "First Name", value: (l) => l.emp.firstName },
      { header: "Gross Compensation", value: (l) => n2(l.emp.basicSalary + l.emp.allowance) },
      { header: "Tax Withheld", value: (l) => n2(l.tax) },
    ],
  },
  {
    code: "SSS R-5 / R-3",
    desc: "Contribution collection list",
    agency: "SSS",
    columns: [
      { header: "SSS No", value: (l) => l.emp.sssNo },
      { header: "Employee", value: (l) => l.emp.fullName },
      { header: "EE Share", value: (l) => n2(l.sss) },
      { header: "ER Share", value: (l) => n2(l.sssEr) },
      { header: "Total", value: (l) => n2(l.sss + l.sssEr) },
    ],
  },
  {
    code: "PhilHealth RF-1",
    desc: "Employer remittance report",
    agency: "PhilHealth",
    columns: [
      { header: "PhilHealth No", value: (l) => l.emp.philhealthNo },
      { header: "Employee", value: (l) => l.emp.fullName },
      { header: "EE Share", value: (l) => n2(l.philhealth) },
      { header: "ER Share", value: (l) => n2(l.philhealthEr) },
      { header: "Total", value: (l) => n2(l.philhealth + l.philhealthEr) },
    ],
  },
  {
    code: "Pag-IBIG MCRF",
    desc: "Membership contribution remittance",
    agency: "Pag-IBIG",
    columns: [
      { header: "Pag-IBIG No", value: (l) => l.emp.pagibigNo },
      { header: "Employee", value: (l) => l.emp.fullName },
      { header: "EE Share", value: (l) => n2(l.pagibig) },
      { header: "ER Share", value: (l) => n2(l.pagibigEr) },
      { header: "Total", value: (l) => n2(l.pagibig + l.pagibigEr) },
    ],
  },
];

const agencyTone: Record<GovForm["agency"], string> = {
  SSS: "bg-[hsl(152_64%_94%)] text-[hsl(152_70%_30%)]",
  PhilHealth: "bg-[hsl(224_65%_95%)] text-[hsl(224_65%_35%)]",
  "Pag-IBIG": "bg-[hsl(38_95%_92%)] text-[hsl(35_92%_38%)]",
  BIR: "bg-[hsl(0_80%_96%)] text-[hsl(0_70%_45%)]",
};

/** Quote a CSV cell only when it contains a comma, quote, or newline. */
function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(headers: string[], rows: (string | number)[][]): string {
  return [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

// ---------------------------------------------------------------------------

export default function CompliancePage() {
  useDocumentTitle("Government Compliance");

  const [periodKey, setPeriodKey] = useState(PERIODS[0].key);
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>(ALL);
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [agencyFilter, setAgencyFilter] = useState<string>(ALL);
  const [viewing, setViewing] = useState<StatLine | null>(null);

  const period = PERIODS.find((p) => p.key === periodKey) ?? PERIODS[0];

  const activeFilters =
    (query.trim() ? 1 : 0) +
    (deptFilter !== ALL ? 1 : 0) +
    (statusFilter !== ALL ? 1 : 0) +
    (agencyFilter !== ALL ? 1 : 0);

  function clearFilters() {
    setQuery("");
    setDeptFilter(ALL);
    setStatusFilter(ALL);
    setAgencyFilter(ALL);
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_LINES.filter((l) => {
      const e = l.emp;
      if (deptFilter !== ALL && e.department !== deptFilter) return false;
      if (statusFilter !== ALL && e.status !== statusFilter) return false;
      // The agency filter keeps only employees who actually owe that agency
      // for the month (everyone owes all four here, but the filter also drives
      // which columns read as relevant — see `columnFor`).
      if (agencyFilter === "SSS" && l.sss <= 0) return false;
      if (agencyFilter === "PhilHealth" && l.philhealth <= 0) return false;
      if (agencyFilter === "Pag-IBIG" && l.pagibig <= 0) return false;
      if (agencyFilter === "BIR" && l.tax <= 0) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.tin.toLowerCase().includes(q) ||
        e.sssNo.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
      );
    }).sort((a, b) => b.grandTotal - a.grandTotal);
  }, [query, deptFilter, statusFilter, agencyFilter]);

  const totals = useMemo(() => sumTotals(rows), [rows]);

  const AGENCIES = [
    { name: "SSS", full: "Social Security System", total: totals.sss, tone: agencyTone.SSS },
    { name: "PhilHealth", full: "Philippine Health Insurance", total: totals.philhealth, tone: agencyTone.PhilHealth },
    { name: "Pag-IBIG", full: "Home Development Mutual Fund", total: totals.pagibig, tone: agencyTone["Pag-IBIG"] },
    { name: "BIR", full: "Withholding Tax (TRAIN)", total: totals.tax, tone: agencyTone.BIR },
  ];

  /** Export the on-screen contributions table (respects filters + period). */
  function exportAll() {
    const headers = ["Employee", "TIN", "Department", "SSS", "PhilHealth", "Pag-IBIG", "Tax", "EE Total", "ER Total", "Total"];
    const data = rows.map((l) => [
      l.emp.fullName, l.emp.tin, l.emp.department,
      n2(l.sss), n2(l.philhealth), n2(l.pagibig), n2(l.tax),
      n2(l.eeTotal), n2(l.erTotal), n2(l.grandTotal),
    ]);
    downloadTextFile(`Contributions_${period.key}.csv`, toCsv(headers, data));
    toast.success({
      title: "Contributions exported",
      description: `${rows.length} employees · ${period.label}`,
    });
  }

  /** Generate a single government form CSV over the filtered set. */
  function generateForm(form: GovForm) {
    if (rows.length === 0) {
      toast.error({
        title: "Nothing to file",
        description: "No employees match the current filters.",
      });
      return;
    }
    const headers = form.columns.map((c) => c.header);
    const data = rows.map((l) => form.columns.map((c) => c.value(l)));
    const safeCode = form.code.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");
    downloadTextFile(`${safeCode}_${period.key}.csv`, toCsv(headers, data));
    toast.success({
      title: `${form.code} generated`,
      description: `${rows.length} records · ${period.label}`,
    });
  }

  return (
    <>
      <PageHeader
        eyebrow={`Statutory · ${period.label}`}
        title="Government Compliance"
        description="SSS, PhilHealth, Pag-IBIG, and BIR contributions with ready-to-file reports for any filing month."
        actions={
          <div className="flex items-center gap-2">
            <Select value={periodKey} onValueChange={setPeriodKey}>
              <SelectTrigger aria-label="Filing period" className="w-[168px]">
                <CalendarClock className="h-4 w-4 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERIODS.map((p) => (
                  <SelectItem key={p.key} value={p.key}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={exportAll}>
              <Download className="h-4 w-4" />
              Export All
            </Button>
          </div>
        }
      />

      {/* Agency totals — reactive to period + filters */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {AGENCIES.map((a) => (
          <Card key={a.name} className="p-4">
            <div className="flex items-center justify-between">
              <span className={`grid h-10 w-10 place-items-center rounded-lg ${a.tone}`}>
                <Landmark className="h-5 w-5" />
              </span>
              <Badge variant="secondary">EE share</Badge>
            </div>
            <p className="figure mt-3 text-xl font-semibold tracking-tight">
              {pesoK(a.total)}
            </p>
            <p className="text-sm font-medium text-foreground">{a.name}</p>
            <p className="truncate text-xs text-muted-foreground">{a.full}</p>
          </Card>
        ))}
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
                placeholder="Search employee, ID, TIN, or SSS no.…"
                className="h-10 pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
              <FilterSelect
                label="Department"
                value={deptFilter}
                onChange={setDeptFilter}
                options={DEPARTMENT_LIST}
                allLabel="All Departments"
              />
              <FilterSelect
                label="Employment"
                value={statusFilter}
                onChange={setStatusFilter}
                options={EMPLOYMENT_STATUSES}
                allLabel="All Statuses"
              />
              <FilterSelect
                label="Agency"
                value={agencyFilter}
                onChange={setAgencyFilter}
                options={["SSS", "PhilHealth", "Pag-IBIG", "BIR"]}
                allLabel="All Agencies"
              />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Showing {rows.length} of {ALL_LINES.length} employees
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

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Contributions table */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Employee Contributions — {period.label}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {rows.length === 0 ? (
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
              <div className="max-h-[520px] overflow-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-5">Employee</TableHead>
                      <TableHead className="text-right">SSS</TableHead>
                      <TableHead className="text-right">PhilHealth</TableHead>
                      <TableHead className="text-right">Pag-IBIG</TableHead>
                      <TableHead className="text-right">Tax</TableHead>
                      <TableHead className="text-right">EE Total</TableHead>
                      <TableHead className="pr-5 text-right">View</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow
                        key={r.emp.id}
                        className="cursor-pointer"
                        onClick={() => setViewing(r)}
                      >
                        <TableCell className="pl-5">
                          <div className="flex items-center gap-2.5">
                            <InitialsAvatar initials={r.emp.initials} hue={r.emp.hue} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{r.emp.fullName}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {r.emp.department}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="figure text-right text-sm">{peso(r.sss, 0)}</TableCell>
                        <TableCell className="figure text-right text-sm">{peso(r.philhealth, 0)}</TableCell>
                        <TableCell className="figure text-right text-sm">{peso(r.pagibig, 0)}</TableCell>
                        <TableCell className="figure text-right text-sm">{peso(r.tax, 0)}</TableCell>
                        <TableCell className="figure text-right text-sm font-medium">
                          {peso(r.eeTotal, 0)}
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewing(r);
                            }}
                            aria-label={`View ${r.emp.fullName}`}
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter className="sticky bottom-0 bg-card">
                    <TableRow className="hover:bg-transparent">
                      <TableCell className="pl-5 text-sm font-semibold">Total</TableCell>
                      <TableCell className="figure text-right text-sm font-semibold">{peso(totals.sss, 0)}</TableCell>
                      <TableCell className="figure text-right text-sm font-semibold">{peso(totals.philhealth, 0)}</TableCell>
                      <TableCell className="figure text-right text-sm font-semibold">{peso(totals.pagibig, 0)}</TableCell>
                      <TableCell className="figure text-right text-sm font-semibold">{peso(totals.tax, 0)}</TableCell>
                      <TableCell className="figure text-right text-sm font-semibold">{peso(totals.ee, 0)}</TableCell>
                      <TableCell className="pr-5" />
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right column: filing status + government forms */}
        <div className="space-y-4">
          {/* Filing status for the selected period */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                {period.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                {period.status === "Filed" ? (
                  <Badge variant="present">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Filed
                  </Badge>
                ) : (
                  <Badge variant="late">Open</Badge>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {period.status === "Filed" ? "Filed on" : "Deadline"}
                </span>
                <span className="figure text-sm font-medium">
                  {period.status === "Filed" ? period.filedOn : period.deadline}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Covered employees</span>
                <span className="figure text-sm font-medium">{rows.length}</span>
              </div>
              <div className="mt-1 rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Employee share</span>
                  <span className="figure font-medium">{peso(totals.ee, 0)}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Employer share</span>
                  <span className="figure font-medium">{peso(totals.er, 0)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-sm">
                  <span className="font-semibold">Total remittance</span>
                  <span className="figure font-semibold">{peso(totals.ee + totals.er, 0)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Government forms */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldPlus className="h-4 w-4 text-primary" />
                Government Forms
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {FORMS.map((f) => (
                <div
                  key={f.code}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-semibold ${agencyTone[f.agency]}`}>
                      {f.agency === "Pag-IBIG" ? "HDMF" : f.agency === "PhilHealth" ? "PHIC" : f.agency}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{f.code}</p>
                      <p className="truncate text-xs text-muted-foreground">{f.desc}</p>
                      <p className="text-[11px] text-muted-foreground">{period.label}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Generate ${f.code}`}
                    className="h-8 w-8 shrink-0"
                    onClick={() => generateForm(f)}
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <ContributionDialog line={viewing} period={period} onClose={() => setViewing(null)} />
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
  options: readonly string[];
  allLabel?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {allLabel ? <SelectItem value={ALL}>{allLabel}</SelectItem> : null}
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// ---------------------------------------------------------------------------

function ContributionDialog({
  line,
  period,
  onClose,
}: {
  line: StatLine | null;
  period: FilingPeriod;
  onClose: () => void;
}) {
  return (
    <Dialog open={line !== null} onOpenChange={(v) => (v ? undefined : onClose())}>
      <DialogContent className="max-w-lg">
        {line ? <ContributionDetail line={line} period={period} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ContributionDetail({ line, period }: { line: StatLine; period: FilingPeriod }) {
  const e = line.emp;
  const agencies = [
    { name: "SSS", ref: e.sssNo, ee: line.sss, er: line.sssEr, tone: agencyTone.SSS },
    { name: "PhilHealth", ref: e.philhealthNo, ee: line.philhealth, er: line.philhealthEr, tone: agencyTone.PhilHealth },
    { name: "Pag-IBIG", ref: e.pagibigNo, ee: line.pagibig, er: line.pagibigEr, tone: agencyTone["Pag-IBIG"] },
    { name: "BIR (Withholding Tax)", ref: e.tin, ee: line.tax, er: 0, tone: agencyTone.BIR },
  ];

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-4">
          <InitialsAvatar initials={e.initials} hue={e.hue} size="lg" />
          <div className="min-w-0">
            <DialogTitle>{e.fullName}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              {e.position} · {e.department}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant="secondary">{e.id}</Badge>
              <Badge variant="outline">{period.label}</Badge>
            </div>
          </div>
        </div>
      </DialogHeader>

      <div className="space-y-2">
        {agencies.map((a) => (
          <div
            key={a.name}
            className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md ${a.tone}`}>
                  <Landmark className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-medium">{a.name}</span>
              </div>
              <p className="figure mt-1 truncate text-xs text-muted-foreground">{a.ref}</p>
            </div>
            <div className="text-right">
              <p className="figure text-sm font-semibold">{peso(a.ee + a.er)}</p>
              <p className="text-[11px] text-muted-foreground">
                EE {peso(a.ee, 0)}
                {a.er > 0 ? ` · ER ${peso(a.er, 0)}` : ""}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/30 p-3 text-center">
        <div>
          <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Employee</p>
          <p className="figure text-sm font-semibold">{peso(line.eeTotal, 0)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Employer</p>
          <p className="figure text-sm font-semibold">{peso(line.erTotal, 0)}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Total</p>
          <p className="figure text-sm font-semibold">{peso(line.grandTotal, 0)}</p>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Statutory figures are the monthly employee and employer shares on the
        current salary; SSS, PhilHealth, and Pag-IBIG are salary-driven and
        stable across filing months, while withholding tax follows the TRAIN
        graduated table.
      </p>
    </>
  );
}
