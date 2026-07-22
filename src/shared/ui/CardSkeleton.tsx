import { Card, CardContent, CardHeader } from "@/shared/ui/card";
import { Skeleton, SkeletonText } from "@/shared/ui/skeleton";
import { cn } from "@/shared/lib/utils";

interface CardSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Render a skeleton title row inside the header. Default `true`. */
  showTitle?: boolean;
  /** Render a skeleton subtitle/description line beneath the title. Default `true`. */
  showDescription?: boolean;
  /** Number of body lines. Default 3. */
  bodyLines?: number;
  /** Optional fixed body height override (e.g. `h-48`). When set, `bodyLines` is ignored. */
  bodyClassName?: string;
}

/**
 * Generic content-card skeleton matching the live `<Card>` chrome (border,
 * radius, padding) so the layout doesn't shift when real content swaps in.
 *
 * For a stat tile (single big number + label) use `<StatCardSkeleton>`.
 */
export function CardSkeleton({
  className,
  showTitle = true,
  showDescription = true,
  bodyLines = 3,
  bodyClassName,
  ...props
}: CardSkeletonProps) {
  return (
    <Card
      aria-busy="true"
      aria-label="Loading"
      className={cn(className)}
      {...props}
    >
      {(showTitle || showDescription) && (
        <CardHeader>
          {showTitle && <Skeleton className="h-5 w-2/5" />}
          {showDescription && <Skeleton className="h-3.5 w-3/5" />}
        </CardHeader>
      )}
      <CardContent
        className={cn(showTitle || showDescription ? undefined : "pt-5")}
      >
        {bodyClassName ? (
          <Skeleton className={bodyClassName} />
        ) : (
          <SkeletonText lines={bodyLines} />
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Compact stat-tile skeleton — label, value, optional trend chip. Sized to
 * line up with the dashboard's 4-up KPI grid.
 */
export function StatCardSkeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <Card
      aria-busy="true"
      aria-label="Loading metric"
      className={cn("p-5", className)}
      {...props}
    >
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-8 w-8 rounded-lg" />
      </div>
      <Skeleton className="mt-4 h-8 w-20" />
      <Skeleton className="mt-2 h-3 w-32" />
    </Card>
  );
}
