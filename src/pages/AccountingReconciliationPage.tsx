import { useMemo, useState } from "react";
import { CheckCircle2, Landmark, Link2, Scale, TriangleAlert } from "lucide-react";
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
  accountById,
  bankReconciliations,
  reconciliationSummary,
  type ReconciliationItemKind,
} from "@/entities/accounting";
import { peso } from "@/shared/lib/currency";

const KIND_LABEL: Record<ReconciliationItemKind, string> = {
  "deposit-in-transit": "Deposit in transit",
  "outstanding-cheque": "Outstanding cheque",
  "bank-charge": "Bank charge",
  interest: "Interest earned",
};

/** Which side of the reconciliation the item adjusts, and in which direction. */
const KIND_EFFECT: Record<ReconciliationItemKind, string> = {
  "deposit-in-transit": "Add to bank",
  "outstanding-cheque": "Less from bank",
  "bank-charge": "Less from books",
  interest: "Add to books",
};

export default function AccountingReconciliationPage() {
  useDocumentTitle("Bank Reconciliation");

  const [activeId, setActiveId] = useState(bankReconciliations[0].id);
  // Matching is a confirmation, not an adjustment — it clears an item against a
  // bank line, so it never moves the computed difference.
  const [matchedIds, setMatchedIds] = useState<string[]>([]);

  const rec = useMemo(
    () => bankReconciliations.find((r) => r.id === activeId) ?? bankReconciliations[0],
    [activeId],
  );

  const summary = reconciliationSummary(rec);
  const isMatched = (id: string, seeded: boolean) => seeded || matchedIds.includes(id);
  const unmatchedCount = rec.items.filter(
    (i) => !isMatched(i.id, i.matched),
  ).length;
  const matchedCount = rec.items.length - unmatchedCount;
  const account = accountById(rec.accountId);

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Bank Reconciliation"
        description={`Book balance against the bank statement for each cash account, as of ${rec.statementDate}.`}
        actions={
          <Button variant="outline">
            <Landmark className="h-4 w-4" />
            Import Statement
          </Button>
        }
      />

      <div
        className="mb-4 inline-flex rounded-lg border border-border bg-card p-1"
        role="radiogroup"
        aria-label="Bank account"
      >
        {bankReconciliations.map((r) => (
          <button
            key={r.id}
            role="radio"
            aria-checked={r.id === activeId}
            onClick={() => setActiveId(r.id)}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              r.id === activeId
                ? "bg-primary text-primary-foreground shadow-soft"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {r.bankName}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Book Balance"
          value={peso(rec.bookBalance, 0)}
          icon={Scale}
          tone="primary"
          hint={account ? `${account.code} · ${account.name}` : rec.accountNumber}
        />
        <StatCard
          label="Bank Statement Balance"
          value={peso(rec.statementBalance, 0)}
          icon={Landmark}
          tone="primary"
          hint={`Statement ${rec.statementDate} · ${rec.accountNumber}`}
        />
        <StatCard
          label="Reconciled Balance"
          value={peso(summary.adjustedBank, 0)}
          icon={CheckCircle2}
          tone={summary.reconciled ? "present" : "late"}
          hint={`Adjusted books: ${peso(summary.adjustedBook, 0)}`}
        />
        <StatCard
          label="Unmatched Items"
          value={String(unmatchedCount)}
          icon={Link2}
          tone={unmatchedCount === 0 ? "present" : "late"}
          hint={`${matchedCount} of ${rec.items.length} matched`}
        />
      </div>

      <Card
        className={cn(
          "mt-4 border-l-4",
          summary.reconciled ? "border-l-present" : "border-l-absent",
        )}
      >
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-md",
                summary.reconciled
                  ? "bg-present-muted text-present-ink"
                  : "bg-absent-muted text-absent-ink",
              )}
            >
              {summary.reconciled ? (
                <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden />
              ) : (
                <TriangleAlert className="h-[18px] w-[18px]" aria-hidden />
              )}
            </span>
            <div>
              <p className="font-display text-base font-semibold">
                <span className="figure">
                  Difference: {peso(Math.abs(summary.difference))}
                </span>{" "}
                —{" "}
                <span
                  className={
                    summary.reconciled ? "text-present-ink" : "text-absent-ink"
                  }
                >
                  {summary.reconciled ? "Reconciled" : "Out of balance"}
                </span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {summary.reconciled
                  ? "Adjusted book balance equals the adjusted bank balance. Nothing left to explain."
                  : "The adjusted book balance does not equal the adjusted bank balance. Match the remaining items or record the missing entry."}
              </p>
            </div>
          </div>
          <Badge variant={summary.reconciled ? "present" : "absent"}>
            {summary.reconciled ? "Balanced" : "Needs review"}
          </Badge>
        </CardContent>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Balance per Bank Statement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Statement balance" value={rec.statementBalance} />
            <Row label="Add: deposits in transit" value={summary.depositsInTransit} />
            <Row label="Less: outstanding cheques" value={-summary.outstandingCheques} />
            <Row label="Adjusted bank balance" value={summary.adjustedBank} strong />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Balance per Books</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Book balance" value={rec.bookBalance} />
            <Row label="Add: interest earned" value={summary.interestEarned} />
            <Row label="Less: bank charges" value={-summary.bankCharges} />
            <Row label="Adjusted book balance" value={summary.adjustedBook} strong />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Reconciling Items</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Effect</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="pr-5 text-right">Match</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rec.items.map((item) => {
                  const matched = isMatched(item.id, item.matched);
                  return (
                    <TableRow
                      key={item.id}
                      className={cn(!matched && "bg-late-muted/40")}
                    >
                      <TableCell className="figure pl-5 text-sm">{item.date}</TableCell>
                      <TableCell className="text-sm">{item.description}</TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {item.reference}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {KIND_LABEL[item.kind]}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {KIND_EFFECT[item.kind]}
                      </TableCell>
                      <TableCell className="figure text-right text-sm font-medium">
                        {peso(item.amount, 0)}
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        {matched ? (
                          <Badge variant="present">Matched</Badge>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setMatchedIds((ids) => [...ids, item.id])
                            }
                          >
                            <Link2 className="h-4 w-4" />
                            Match
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between",
        strong && "border-t border-border pt-2 font-semibold",
      )}
    >
      <span className={cn(!strong && "text-muted-foreground")}>{label}</span>
      <span className="figure">{peso(value, 0)}</span>
    </div>
  );
}
