import { PageHeader } from "@/shared/ui/PageHeader";
import { Card, CardContent } from "@/shared/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { suppliers } from "@/entities/inventory";

export default function InventorySuppliersPage() {
  useDocumentTitle("Suppliers");

  return (
    <>
      <PageHeader
        eyebrow="Inventory & Purchasing"
        title="Suppliers"
        description={`${suppliers.length} suppliers on record.`}
      />

      <Card className="mt-4">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Name</TableHead>
                  <TableHead>Contact Person</TableHead>
                  <TableHead>Contact Number</TableHead>
                  <TableHead className="pr-5">Email</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="pl-5 text-sm font-medium">{s.name}</TableCell>
                    <TableCell className="text-sm">{s.contactPerson}</TableCell>
                    <TableCell className="text-sm tabular-nums text-muted-foreground">
                      {s.contactNumber}
                    </TableCell>
                    <TableCell className="pr-5 text-sm text-muted-foreground">{s.email}</TableCell>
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
