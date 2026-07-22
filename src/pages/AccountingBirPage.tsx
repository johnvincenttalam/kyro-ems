import { BadgeCheck, BookOpen, CalendarClock, FileCheck2, Landmark, Receipt } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { cn } from "@/shared/lib/utils";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  birFilings,
  booksAsOf,
  booksOfAccounts,
  certificates2307,
  overdueFilings,
  pendingFilings,
  vatSummary,
  withholdingSummary,
  type BookRegistration,
  type FilingStatus,
} from "@/entities/accounting";
import { peso } from "@/shared/lib/currency";

const FILING_LABEL: Record<FilingStatus, string> = {
  filed: "Filed",
  pending: "Pending",
  overdue: "Overdue",
};

const FILING_VARIANT: Record<FilingStatus, "present" | "late" | "absent"> = {
  filed: "present",
  pending: "late",
  overdue: "absent",
};

const REGISTRATION_LABEL: Record<BookRegistration, string> = {
  manual: "Manual",
  "loose-leaf": "Loose-leaf",
  computerized: "Computerized",
};

function AmountRow({
  label,
  value,
  hint,
  strong,
}: {
  label: string;
  value: number;
  hint?: string;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3",
        strong && "border-t border-border pt-2.5",
      )}
    >
      <div className="min-w-0">
        <p className={cn("text-sm", strong ? "font-semibold" : "text-muted-foreground")}>
          {label}
        </p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <span className={cn("figure text-sm", strong && "font-semibold")}>
        {peso(value, 0)}
      </span>
    </div>
  );
}

export default function AccountingBirPage() {
  useDocumentTitle("BIR Compliance");

  const issued = certificates2307.filter((c) => c.direction === "issued");
  const received = certificates2307.filter((c) => c.direction === "received");
  const unregisteredBooks = booksOfAccounts.filter((b) => !b.registered).length;

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="BIR Compliance"
        description={`VAT, withholding tax, Form 2307 certificates, and books of accounts as of ${booksAsOf}.`}
        actions={
          <Button variant="outline">
            <FileCheck2 className="h-4 w-4" />
            Generate Filing
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="VAT Payable"
          value={peso(vatSummary.vatPayable, 0)}
          icon={Receipt}
          tone="primary"
          hint={`${vatSummary.period} · Form 2550M`}
        />
        <StatCard
          label="Withholding Tax Payable"
          value={peso(withholdingSummary.total, 0)}
          icon={Landmark}
          tone="primary"
          hint="1601-C + 0619-E"
        />
        <StatCard
          label="Overdue Filings"
          value={String(overdueFilings.length)}
          icon={CalendarClock}
          tone={overdueFilings.length > 0 ? "absent" : "present"}
          hint={`${pendingFilings.length} pending`}
        />
        <StatCard
          label="Form 2307 Certificates"
          value={String(certificates2307.length)}
          icon={BadgeCheck}
          tone="present"
          hint={`${issued.length} issued · ${received.length} received`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Value-Added Tax — {vatSummary.period}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <AmountRow
              label="Output VAT"
              value={vatSummary.outputVat}
              hint={`12% of ${peso(vatSummary.vatableSales, 0)} vatable sales`}
            />
            <AmountRow
              label="Input VAT"
              value={vatSummary.inputVat}
              hint={`12% of ${peso(vatSummary.vatablePurchases, 0)} vatable purchases`}
            />
            <AmountRow
              label="VAT payable"
              value={vatSummary.vatPayable}
              hint="Filed on 2550M monthly, 2550Q quarterly"
              strong
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Withholding Tax</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <AmountRow
              label="1601-C — compensation"
              value={withholdingSummary.compensation}
              hint="Withheld on payroll, posted from the Payroll module"
            />
            <AmountRow
              label="0619-E / 1601-EQ — expanded"
              value={withholdingSummary.expanded}
              hint="Withheld on supplier payments and rentals"
            />
            <AmountRow
              label="Total withholding payable"
              value={withholdingSummary.total}
              hint="Ties to account 2200 — Withholding Tax Payable"
              strong
            />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Filing Calendar</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Form</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...birFilings]
                  .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                  .map((f) => (
                    <TableRow
                      key={f.id}
                      className={cn(f.status === "overdue" && "bg-absent-muted/40")}
                    >
                      <TableCell className="pl-5 text-sm font-medium">{f.form}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {f.description}
                      </TableCell>
                      <TableCell className="text-sm">{f.period}</TableCell>
                      <TableCell className="figure text-sm">{f.dueDate}</TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(f.amount, 0)}
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={FILING_VARIANT[f.status]}>
                          {FILING_LABEL[f.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Form 2307 Certificates</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Certificate</TableHead>
                    <TableHead>Counterparty</TableHead>
                    <TableHead>Direction</TableHead>
                    <TableHead className="text-right">Tax Base</TableHead>
                    <TableHead className="text-right">Rate</TableHead>
                    <TableHead className="pr-5 text-right">Withheld</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {certificates2307.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="figure pl-5 text-sm font-medium">
                        {c.number}
                      </TableCell>
                      <TableCell className="text-sm">{c.counterparty}</TableCell>
                      <TableCell>
                        <Badge variant={c.direction === "issued" ? "default" : "secondary"}>
                          {c.direction === "issued" ? "Issued" : "Received"}
                        </Badge>
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {peso(c.taxBase, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm text-muted-foreground">
                        {c.rate}%
                      </TableCell>
                      <TableCell className="figure pr-5 text-right text-sm font-medium">
                        {peso(c.taxWithheld, 0)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Books of Accounts</CardTitle>
            {unregisteredBooks > 0 ? (
              <Badge variant="late">{unregisteredBooks} unregistered</Badge>
            ) : (
              <Badge variant="present">All registered</Badge>
            )}
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Book</TableHead>
                    <TableHead>Registration</TableHead>
                    <TableHead>Last Posted</TableHead>
                    <TableHead className="pr-5">BIR Permit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {booksOfAccounts.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="pl-5 text-sm font-medium">
                        <span className="inline-flex items-center gap-2">
                          <BookOpen
                            className="h-4 w-4 shrink-0 text-muted-foreground"
                            aria-hidden
                          />
                          {b.name}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {REGISTRATION_LABEL[b.registration]}
                      </TableCell>
                      <TableCell className="figure text-sm">{b.lastPosted}</TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={b.registered ? "present" : "late"}>
                          {b.registered ? "On file" : "Pending"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
