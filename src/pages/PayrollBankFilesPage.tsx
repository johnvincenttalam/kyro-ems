import { useMemo, useState } from "react";
import {
  Banknote,
  Building2,
  Download,
  FileSpreadsheet,
  FilterX,
  Landmark,
  Search,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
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
import {
  bankCreditsFor,
  bankCreditsForRun,
  bankCreditsOfRun,
  bankFileContent,
  bankFilesForRun,
  bankFormatFor,
  currentRun,
  employeeById,
  useRuns,
  type BankFile,
  type BankFileStatus,
  type BankName,
} from "@/entities/payroll";
import { peso, pesoK } from "@/shared/lib/currency";
import { downloadTextFile } from "@/shared/lib/download";
import { toast } from "@/shared/lib/toast";

const statusVariant: Record<
  BankFileStatus,
  "present" | "late" | "secondary"
> = {
  Transmitted: "present",
  Downloaded: "secondary",
  Generated: "late",
};

type BankFilter = BankName | "All";

const BANK_FILTERS: BankFilter[] = [
  "All",
  "BDO",
  "BPI",
  "Metrobank",
  "Landbank",
];

const ALL = "All";

const BANKS: BankName[] = ["BDO", "BPI", "Metrobank", "Landbank"];

const FILE_STATUSES: BankFileStatus[] = ["Generated", "Downloaded", "Transmitted"];

/** BDO/Metrobank ship a .csv; BPI ExpressLink and LANDBANK weAccess are .txt. */
function isCsvBank(bank: BankName): boolean {
  return bank === "BDO" || bank === "Metrobank";
}

function mimeFor(bank: BankName): string {
  return isCsvBank(bank) ? "text/csv;charset=utf-8;" : "text/plain;charset=utf-8;";
}

export default function PayrollBankFilesPage() {
  useDocumentTitle("Bank Files");

  const [bank, setBank] = useState<BankFilter>("All");
  const [generateOpen, setGenerateOpen] = useState(false);

  // Filters for the "Generated Files" table (all runs, every bank).
  const [fileQuery, setFileQuery] = useState("");
  const [fileBank, setFileBank] = useState<string>(ALL);
  const [fileStatus, setFileStatus] = useState<string>(ALL);
  const [filePeriod, setFilePeriod] = useState<string>(ALL);

  // Bank files are derived from every payroll run (seeded, historical, or
  // newly created), so the table reacts to run changes instead of showing a
  // single hardcoded cutoff.
  const runs = useRuns();
  const allFiles = useMemo(() => runs.flatMap(bankFilesForRun), [runs]);
  const currentRunId = runs[0]?.id;

  const summary = useMemo(() => {
    const thisRun = allFiles.filter((f) => f.runId === currentRunId);
    const round = (n: number) => Math.round(n * 100) / 100;
    return {
      files: allFiles.length,
      currentRunFiles: thisRun.length,
      totalCredited: round(thisRun.reduce((s, f) => s + f.totalAmount, 0)),
      employeesCredited: thisRun.reduce((s, f) => s + f.employeeCount, 0),
      pending: allFiles.filter((f) => f.status !== "Transmitted").length,
    };
  }, [allFiles, currentRunId]);

  const periodOptions = useMemo(
    () => runs.map((r) => ({ value: r.id, label: r.period })),
    [runs],
  );

  const activeFileFilters =
    (fileQuery.trim() ? 1 : 0) +
    (fileBank !== ALL ? 1 : 0) +
    (fileStatus !== ALL ? 1 : 0) +
    (filePeriod !== ALL ? 1 : 0);

  function clearFileFilters() {
    setFileQuery("");
    setFileBank(ALL);
    setFileStatus(ALL);
    setFilePeriod(ALL);
  }

  const fileRows = useMemo(() => {
    const q = fileQuery.trim().toLowerCase();
    return allFiles.filter((f) => {
      if (fileBank !== ALL && f.bank !== fileBank) return false;
      if (fileStatus !== ALL && f.status !== fileStatus) return false;
      if (filePeriod !== ALL && f.runId !== filePeriod) return false;
      if (!q) return true;
      return (
        f.bank.toLowerCase().includes(q) ||
        f.fileName.toLowerCase().includes(q) ||
        f.period.toLowerCase().includes(q) ||
        f.runId.toLowerCase().includes(q)
      );
    });
  }, [allFiles, fileBank, fileStatus, filePeriod, fileQuery]);

  // Credit listing — pick any run's per-employee crediting, not just the latest.
  const [creditRunId, setCreditRunId] = useState<string>(currentRun.id);
  const creditRun = runs.find((r) => r.id === creditRunId) ?? runs[0];
  const runCredits = useMemo(
    () => (creditRun ? bankCreditsOfRun(creditRun) : []),
    [creditRun],
  );
  const credits =
    bank === "All" ? runCredits : runCredits.filter((c) => c.bank === bank);
  const creditTotal = credits.reduce((s, c) => s + c.netPay, 0);

  /** Download an already-generated file, rebuilt in that bank's upload format. */
  function downloadBankFile(f: BankFile) {
    const run = runs.find((r) => r.id === f.runId);
    const fileCredits = run ? bankCreditsForRun(run, f.bank) : bankCreditsFor(f.bank);
    downloadTextFile(f.fileName, bankFileContent(f.bank, fileCredits), mimeFor(f.bank));
    toast.success({
      title: `${f.bank} file downloaded`,
      description: f.fileName,
    });
  }

  return (
    <>
      <PageHeader
        eyebrow={`${currentRun.period} · ${currentRun.cutoff}`}
        title="Bank Files"
        description="Bank / ATM payroll crediting files generated per payroll run, in each bank's own upload format."
        actions={
          <Button onClick={() => setGenerateOpen(true)}>
            <FileSpreadsheet className="h-4 w-4" />
            Generate Bank File
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Files This Run"
          value={String(summary.currentRunFiles)}
          icon={FileSpreadsheet}
          hint={`${summary.files} files on record`}
        />
        <StatCard
          label="Total Credited"
          value={pesoK(summary.totalCredited)}
          icon={Banknote}
          tone="primary"
          hint={peso(summary.totalCredited)}
        />
        <StatCard
          label="Employees Credited"
          value={String(summary.employeesCredited)}
          icon={Users}
          tone="present"
          hint="Across 4 payroll banks"
        />
        <StatCard
          label="Not Yet Transmitted"
          value={String(summary.pending)}
          icon={Landmark}
          tone="late"
          hint="Files awaiting upload to the bank"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <div className="space-y-1.5">
            <CardTitle>Generated Files</CardTitle>
            <CardDescription>
              One file per bank per payroll run, across every cutoff. Upload the
              file to the bank's corporate portal to credit salaries on the pay
              date.
            </CardDescription>
          </div>

          {/* Filter bar */}
          <div className="mt-4 flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={fileQuery}
                onChange={(e) => setFileQuery(e.target.value)}
                placeholder="Search bank, file name, period, or run…"
                className="h-10 pl-9"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
              <FilterSelect
                label="Period"
                value={filePeriod}
                onChange={setFilePeriod}
                options={periodOptions}
                allLabel="All Periods"
              />
              <FilterSelect
                label="Bank"
                value={fileBank}
                onChange={setFileBank}
                options={BANKS}
                allLabel="All Banks"
              />
              <FilterSelect
                label="Status"
                value={fileStatus}
                onChange={setFileStatus}
                options={FILE_STATUSES}
                allLabel="All Statuses"
              />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Showing {fileRows.length} of {allFiles.length} files
              {activeFileFilters
                ? ` · ${activeFileFilters} filter${activeFileFilters > 1 ? "s" : ""} active`
                : ""}
            </p>
            {activeFileFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFileFilters}>
                <FilterX className="h-4 w-4" />
                Clear filters
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {fileRows.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Search}
                title="No bank files match"
                description="Try a broader search or clear the filters."
                action={
                  <Button variant="outline" onClick={clearFileFilters}>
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
                    <TableHead className="pl-5">Bank</TableHead>
                    <TableHead>Format</TableHead>
                    <TableHead>Cut-off period</TableHead>
                    <TableHead className="text-right">Employees</TableHead>
                    <TableHead className="text-right">Total credited</TableHead>
                    <TableHead>Generated</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-5 text-right">Download</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fileRows.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-hue/12 text-hue-ink"
                          aria-hidden
                        >
                          <Building2 className="h-4 w-4" strokeWidth={2.2} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{f.bank}</p>
                          <p className="figure truncate text-xs text-muted-foreground">
                            {f.fileName}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {f.format}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {f.period}
                      <span className="block text-xs text-muted-foreground">
                        {f.runId}
                      </span>
                    </TableCell>
                    <TableCell className="figure text-right text-sm">
                      {f.employeeCount}
                    </TableCell>
                    <TableCell className="figure text-right text-sm font-medium">
                      {peso(f.totalAmount, 2)}
                    </TableCell>
                    <TableCell className="figure whitespace-nowrap text-sm text-muted-foreground">
                      {f.generatedAt}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[f.status]}>{f.status}</Badge>
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Download ${f.fileName}`}
                        className="h-8 w-8"
                        onClick={() => downloadBankFile(f)}
                      >
                        <Download className="h-4 w-4" />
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

      {/* Per-employee credit listing for the selected run */}
      <Card className="mt-4">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle>Credit Listing — {creditRun?.period ?? "—"}</CardTitle>
            <CardDescription>
              <span className="figure">{credits.length}</span> accounts ·{" "}
              <span className="figure">{peso(creditTotal)}</span> to be credited
              {creditRun ? ` on ${creditRun.payDate}` : ""}.
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:items-end">
            <div className="w-full sm:w-[200px]">
              <FilterSelect
                label="Credit listing period"
                value={creditRunId}
                onChange={setCreditRunId}
                options={periodOptions}
              />
            </div>
            <div
              className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-card p-1"
              role="radiogroup"
              aria-label="Filter by bank"
            >
              {BANK_FILTERS.map((b) => (
                <button
                  key={b}
                  role="radio"
                  aria-checked={bank === b}
                  onClick={() => setBank(b)}
                  className={cn(
                    "whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    bank === b
                      ? "bg-primary text-primary-foreground shadow-soft"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[520px] overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-card">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Employee</TableHead>
                  <TableHead>Bank</TableHead>
                  <TableHead>Account number</TableHead>
                  <TableHead className="pr-5 text-right">Net pay</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {credits.map((c) => {
                  const emp = employeeById(c.employeeId)!;
                  return (
                    <TableRow key={c.employeeId}>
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
                              {emp.id}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{c.bank}</Badge>
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {c.accountNumber}
                      </TableCell>
                      <TableCell className="figure pr-5 text-right text-sm font-semibold text-present-ink">
                        {peso(c.netPay, 2)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <GenerateBankFileDialog open={generateOpen} onOpenChange={setGenerateOpen} />
    </>
  );
}

// ---------------------------------------------------------------------------

function GenerateBankFileDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [selected, setSelected] = useState<BankName>("BDO");
  const credits = bankCreditsFor(selected);
  const total = credits.reduce((s, c) => s + c.netPay, 0);
  const format = bankFormatFor(selected);
  const ext = isCsvBank(selected) ? "csv" : "txt";
  const fileName = `${selected.toUpperCase()}_${currentRun.id}.${ext}`;

  function generate() {
    downloadTextFile(fileName, bankFileContent(selected, credits), mimeFor(selected));
    toast.success({
      title: `${selected} bank file generated`,
      description: `${credits.length} accounts · ${peso(total)}`,
    });
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Bank File</DialogTitle>
          <DialogDescription>
            Build the salary crediting file for {currentRun.period} ·{" "}
            {currentRun.cutoff} in a bank's own upload format.
          </DialogDescription>
        </DialogHeader>

        <div
          role="radiogroup"
          aria-label="Bank"
          className="grid grid-cols-2 gap-2"
        >
          {BANKS.map((b) => {
            const n = bankCreditsFor(b).length;
            return (
              <button
                key={b}
                type="button"
                role="radio"
                aria-checked={selected === b}
                onClick={() => setSelected(b)}
                className={cn(
                  "rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected === b
                    ? "border-primary bg-hue/8"
                    : "border-border hover:bg-muted/40",
                )}
              >
                <p className="text-sm font-medium">{b}</p>
                <p className="figure text-xs text-muted-foreground">
                  {n} account{n === 1 ? "" : "s"}
                </p>
              </button>
            );
          })}
        </div>

        <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Format</span>
            <span className="font-medium">{format}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Accounts</span>
            <span className="figure font-medium">{credits.length}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Total to credit</span>
            <span className="figure font-medium">{peso(total)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="text-muted-foreground">File name</span>
            <span className="figure truncate pl-2 font-medium">{fileName}</span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={generate} disabled={credits.length === 0}>
            <FileSpreadsheet className="h-4 w-4" />
            Generate &amp; Download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
