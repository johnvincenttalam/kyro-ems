import { ArrowDownRight, ArrowUpRight, Target, TrendingDown, Wallet } from "lucide-react";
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
  budgetLines,
  budgetPeriod,
  budgetVariance,
  overallVariance,
  totalActual,
  totalBudget,
} from "@/entities/accounting";
import { peso, pesoK } from "@/shared/lib/currency";

const overallFavourable = overallVariance >= 0;
const overallPercent = totalBudget === 0 ? 0 : (overallVariance / totalBudget) * 100;

export default function AccountingBudgetsPage() {
  useDocumentTitle("Budgeting");

  const departments = new Set(budgetLines.map((l) => l.department));
  const unfavourable = budgetLines.filter((l) => !budgetVariance(l).favourable).length;

  return (
    <>
      <PageHeader
        eyebrow="Accounting"
        title="Budgeting"
        description={`Budget versus actual by department and account for ${budgetPeriod} — ${departments.size} departments, ${budgetLines.length} budget lines.`}
        actions={
          <Button variant="outline">
            <Target className="h-4 w-4" />
            Set Budget
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Budget"
          value={pesoK(totalBudget)}
          icon={Target}
          tone="primary"
          hint={peso(totalBudget, 0)}
        />
        <StatCard
          label="Total Actual"
          value={pesoK(totalActual)}
          icon={Wallet}
          tone="primary"
          hint={peso(totalActual, 0)}
        />
        <StatCard
          label="Overall Variance"
          value={peso(Math.abs(overallVariance), 0)}
          icon={overallFavourable ? ArrowUpRight : ArrowDownRight}
          tone={overallFavourable ? "present" : "absent"}
          hint={`${overallFavourable ? "Under" : "Over"} budget by ${Math.abs(
            overallPercent,
          ).toFixed(1)}%`}
        />
        <StatCard
          label="Lines Over Budget"
          value={String(unfavourable)}
          icon={TrendingDown}
          tone={unfavourable > 0 ? "late" : "present"}
          hint={`of ${budgetLines.length} budget lines`}
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Budget vs Actual</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Department</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead className="text-right">Variance</TableHead>
                  <TableHead className="text-right">Variance %</TableHead>
                  <TableHead>Utilisation</TableHead>
                  <TableHead className="pr-5">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {budgetLines.map((line) => {
                  const account = accountById(line.accountId);
                  const variance = budgetVariance(line);
                  // Cap the fill at 100% — the bar shows utilisation of the
                  // budget, and the overrun is called out by the badge.
                  const used =
                    line.budget === 0
                      ? 0
                      : Math.min(100, Math.round((line.actual / line.budget) * 100));
                  const over = !variance.favourable;
                  return (
                    <TableRow key={line.id}>
                      <TableCell className="pl-5 text-sm font-medium">
                        {line.department}
                      </TableCell>
                      <TableCell className="text-sm">
                        <span className="figure text-muted-foreground">
                          {account?.code}
                        </span>{" "}
                        {account?.name}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(line.budget, 0)}
                      </TableCell>
                      <TableCell className="figure text-right text-sm">
                        {peso(line.actual, 0)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm font-medium",
                          over ? "text-absent-ink" : "text-present-ink",
                        )}
                      >
                        {over ? "−" : "+"}
                        {peso(Math.abs(variance.amount), 0)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm",
                          over ? "text-absent-ink" : "text-present-ink",
                        )}
                      >
                        {variance.percent.toFixed(1)}%
                      </TableCell>
                      <TableCell className="w-44">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                            <div
                              aria-hidden
                              className={cn(
                                "h-full rounded-full",
                                over ? "bg-absent" : "bg-hue",
                              )}
                              style={{ width: `${used}%` }}
                            />
                          </div>
                          <span className="figure w-10 text-right text-xs text-muted-foreground">
                            {line.budget === 0
                              ? 0
                              : Math.round((line.actual / line.budget) * 100)}
                            %
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={over ? "absent" : "present"}>
                          {over ? "Unfavourable" : "Favourable"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={2}
                    className="border-t border-border pl-5 text-sm font-semibold"
                  >
                    Total
                  </TableCell>
                  <TableCell className="figure border-t border-border text-right text-sm font-semibold">
                    {peso(totalBudget, 0)}
                  </TableCell>
                  <TableCell className="figure border-t border-border text-right text-sm font-semibold">
                    {peso(totalActual, 0)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "figure border-t border-border text-right text-sm font-semibold",
                      overallFavourable ? "text-present-ink" : "text-absent-ink",
                    )}
                  >
                    {overallFavourable ? "+" : "−"}
                    {peso(Math.abs(overallVariance), 0)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "figure border-t border-border text-right text-sm font-semibold",
                      overallFavourable ? "text-present-ink" : "text-absent-ink",
                    )}
                  >
                    {overallPercent.toFixed(1)}%
                  </TableCell>
                  <TableCell colSpan={2} className="border-t border-border pr-5">
                    <Badge variant={overallFavourable ? "present" : "absent"}>
                      {overallFavourable ? "Under budget" : "Over budget"}
                    </Badge>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
