import { Skeleton } from "@/shared/ui/skeleton";
import { cn } from "@/shared/lib/utils";

/**
 * Column descriptor for `<TableSkeleton>`. `width` accepts any Tailwind width
 * utility (`w-32`, `w-1/4`, …) or a flex basis like `flex-1`.
 */
export interface TableSkeletonColumn {
  /** Header label rendered literally so users orient by column names. */
  label: string;
  /** Tailwind width / flex utility for this column. Default `flex-1`. */
  width?: string;
  /** Right-align the cell (numbers, actions). */
  align?: "left" | "right";
}

interface TableSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  columns: TableSkeletonColumn[];
  /** Number of placeholder rows. Default 6. */
  rows?: number;
  /** Render outer border + rounded container. Default `true`. */
  bordered?: boolean;
}

/**
 * Table skeleton that preserves real headers and only shimmers the row cells.
 * Users keep their orientation across the load → real-data transition, and
 * column widths don't jump.
 *
 *   <TableSkeleton
 *     columns={[
 *       { label: "Student", width: "flex-[2]" },
 *       { label: "Status", width: "w-28" },
 *       { label: "Marked", width: "w-32" },
 *       { label: "", width: "w-10", align: "right" },
 *     ]}
 *     rows={8}
 *   />
 */
export function TableSkeleton({
  columns,
  rows = 6,
  bordered = true,
  className,
  ...props
}: TableSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading table"
      className={cn(
        bordered && "overflow-hidden rounded-xl border border-border bg-card",
        className,
      )}
      {...props}
    >
      <div className="flex items-center gap-4 border-b border-border bg-muted/40 px-4 py-2.5">
        {columns.map((col, i) => (
          <div
            key={i}
            className={cn(
              "text-xs font-medium uppercase tracking-wide text-muted-foreground",
              col.align === "right" ? "text-right" : "text-left",
              col.width ?? "flex-1",
            )}
          >
            {col.label}
          </div>
        ))}
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div
            key={rowIdx}
            className="flex items-center gap-4 px-4 py-3"
            style={{ opacity: 1 - rowIdx * 0.06 }}
          >
            {columns.map((col, colIdx) => (
              <div
                key={colIdx}
                className={cn(
                  "flex",
                  col.align === "right" ? "justify-end" : "justify-start",
                  col.width ?? "flex-1",
                )}
              >
                <Skeleton
                  className={cn(
                    "h-4",
                    // Vary widths so rows don't look like a barcode.
                    colIdx === 0 ? "w-4/5" : "w-2/3",
                  )}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
