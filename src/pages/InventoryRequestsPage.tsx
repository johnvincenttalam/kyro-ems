import { CheckCircle2, ClipboardList } from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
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
  purchaseRequests,
  pendingRequests,
  approvedThisMonth,
  requestTotal,
  type PurchaseRequest,
} from "@/entities/inventory";
import { peso } from "@/shared/lib/currency";

const STATUS_LABEL: Record<PurchaseRequest["status"], string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

const STATUS_BADGE_VARIANT: Record<PurchaseRequest["status"], "late" | "present" | "absent"> = {
  pending: "late",
  approved: "present",
  rejected: "absent",
};

export default function InventoryRequestsPage() {
  useDocumentTitle("Purchase Requests");

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Purchasing"
        title="Purchase Requests"
        description={`${purchaseRequests.length} purchase requests — ${pendingRequests.length} awaiting approval.`}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Pending Requests"
          value={String(pendingRequests.length)}
          icon={ClipboardList}
          tone="late"
          hint="Awaiting approval"
        />
        <StatCard
          label="Approved This Month"
          value={String(approvedThisMonth.length)}
          icon={CheckCircle2}
          tone="present"
          hint="Month to date"
        />
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Requester</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Lines</TableHead>
                  <TableHead className="pr-5 text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchaseRequests.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="pl-5 text-sm font-medium">{r.requester}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.department}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE_VARIANT[r.status]}>
                        {STATUS_LABEL[r.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="figure text-sm">{r.createdAt}</TableCell>
                    <TableCell className="figure text-right text-sm">
                      {r.lines.length}
                    </TableCell>
                    <TableCell className="figure pr-5 text-right text-sm font-medium">
                      {peso(requestTotal(r), 0)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
