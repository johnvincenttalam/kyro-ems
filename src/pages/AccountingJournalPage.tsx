import { useMemo, useState } from "react";
import { FileText, Search } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Input } from "@/shared/ui/input";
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
  journalEntries,
  journalTotals,
  postedEntries,
  type JournalEntry,
} from "@/entities/accounting";
import { peso } from "@/shared/lib/currency";

function statusVariant(status: JournalEntry["status"]): "present" | "late" {
  return status === "posted" ? "present" : "late";
}

export default function AccountingJournalPage() {
  useDocumentTitle("Journal Entries");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return journalEntries;
    return journalEntries.filter(
      (e) => e.reference.toLowerCase().includes(q) || e.memo.toLowerCase().includes(q),
    );
  }, [query]);

  const totalDebit = journalEntries.reduce((sum, e) => sum + journalTotals(e).debit, 0);
  const totalCredit = journalEntries.reduce((sum, e) => sum + journalTotals(e).credit, 0);
  const draftCount = journalEntries.length - postedEntries.length;

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Journal Entries"
        description={`${journalEntries.length} entries — ${postedEntries.length} posted, ${draftCount} draft.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Entries"
          value={String(journalEntries.length)}
          icon={FileText}
          tone="primary"
        />
        <StatCard
          label="Posted"
          value={String(postedEntries.length)}
          icon={FileText}
          tone="present"
        />
        <StatCard label="Draft" value={String(draftCount)} icon={FileText} tone="late" />
        <StatCard
          label="Total Debits = Credits"
          value={peso(totalDebit, 0)}
          icon={FileText}
          tone="primary"
          hint={`Credits: ${peso(totalCredit, 0)}`}
        />
      </div>

      <Card className="mt-4">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference or memo…"
              className="h-10 pl-9"
            />
          </div>

          <div className="mt-3 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Date</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Memo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead className="pr-5 text-right">Credit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((entry) => {
                  const totals = journalTotals(entry);
                  return (
                    <TableRow key={entry.id}>
                      <TableCell className="figure pl-5 text-sm">{entry.date}</TableCell>
                      <TableCell className="text-sm font-medium">{entry.reference}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{entry.memo}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(entry.status)}>
                          {entry.status === "posted" ? "Posted" : "Draft"}
                        </Badge>
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(totals.debit, 0)}
                      </TableCell>
                      <TableCell className="figure pr-5 text-right text-sm">
                        {peso(totals.credit, 0)}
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
