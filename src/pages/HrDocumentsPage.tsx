import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Files,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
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
import { employeeById } from "@/entities/payroll";
import {
  daysUntil,
  documentsByUrgency,
  employeeDocuments,
  EXPIRY_BADGE,
  EXPIRY_WINDOW_DAYS,
  expiredDocuments,
  expiringDocuments,
  expiryStatus,
  hrAsOf,
  validDocuments,
} from "@/entities/hr";

export default function HrDocumentsPage() {
  useDocumentTitle("Documents & Expiry");

  return (
    <>
      <PageHeader
        eyebrow="Documents & Expiry"
        title="201 Files & Document Expiry"
        description={`Contracts, clearances, medical certificates, and licences across every 201 file — anything lapsing within ${EXPIRY_WINDOW_DAYS} days of ${hrAsOf} is flagged for renewal.`}
        actions={
          <Button>
            <Upload className="h-4 w-4" />
            Upload Document
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Documents On File"
          value={String(employeeDocuments.length)}
          icon={Files}
          tone="primary"
          hint="Across every 201 file"
        />
        <StatCard
          label="Expired"
          value={String(expiredDocuments.length)}
          icon={FileWarning}
          tone="absent"
          hint="Renew immediately"
        />
        <StatCard
          label="Expiring Soon"
          value={String(expiringDocuments.length)}
          icon={AlertTriangle}
          tone="late"
          hint={`Lapsing within ${EXPIRY_WINDOW_DAYS} days`}
        />
        <StatCard
          label="Valid"
          value={String(validDocuments.length)}
          icon={CheckCircle2}
          tone="present"
          hint="No action needed"
        />
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Document Register</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Document</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Days To Expiry</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Sorted by expiry — expired and expiring float to the top. */}
                {documentsByUrgency.map((d) => {
                  const owner = employeeById(d.employeeId)!;
                  const status = expiryStatus(d);
                  const days = daysUntil(d.expiryDate);
                  return (
                    <TableRow
                      key={d.id}
                      className={cn(
                        status === "Expired" && "bg-absent-muted/40",
                        status === "Expiring Soon" && "bg-late-muted/40",
                      )}
                    >
                      <TableCell className="pl-5">
                        <p className="text-sm font-medium">{d.name}</p>
                        <p className="figure text-xs text-muted-foreground">
                          {d.id}
                        </p>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {d.type}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar
                            initials={owner.initials}
                            hue={owner.hue}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm">{owner.fullName}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {owner.id} · {owner.department}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {d.issuedDate}
                      </TableCell>
                      <TableCell className="figure text-sm">
                        {d.expiryDate}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "figure text-right text-sm font-medium",
                          status === "Expired" && "text-absent-ink",
                          status === "Expiring Soon" && "text-late-ink",
                        )}
                      >
                        {days < 0 ? `${days}` : `+${days}`}
                      </TableCell>
                      <TableCell className="pr-5">
                        <Badge variant={EXPIRY_BADGE[status]}>
                          {status === "Expired" ? "EXPIRED" : status}
                        </Badge>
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
