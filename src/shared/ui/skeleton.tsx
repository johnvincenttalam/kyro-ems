import * as React from "react";
import { cn } from "@/shared/lib/utils";

/**
 * Base skeleton primitive — a single rounded placeholder bar with a subtle
 * gradient shimmer. Compose into larger skeletons; pair with table headers,
 * card chrome, etc. so the layout doesn't reflow when real data arrives.
 *
 *   <Skeleton className="h-4 w-32" />
 *
 * `aria-hidden` by default — the loading state should be announced once at
 * the container level (e.g. `aria-busy="true"` on the parent), not by every
 * shimmer bar.
 */
const Skeleton = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    aria-hidden="true"
    className={cn(
      "relative overflow-hidden rounded-md bg-muted/60",
      "bg-[linear-gradient(90deg,hsl(var(--muted)/0.6)_0%,hsl(var(--muted)/0.9)_50%,hsl(var(--muted)/0.6)_100%)]",
      "bg-[length:200%_100%] animate-shimmer",
      "motion-reduce:animate-none motion-reduce:bg-muted/60",
      className,
    )}
    {...props}
  />
));
Skeleton.displayName = "Skeleton";

/**
 * A stack of skeleton lines that mimics a paragraph of text. The last line is
 * shortened so the block reads as prose rather than a rectangle.
 */
interface SkeletonTextProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Number of lines to render. Default 3. */
  lines?: number;
  /** Per-line height. Default `h-3.5` to match small body text. */
  lineClassName?: string;
}

const SkeletonText = React.forwardRef<HTMLDivElement, SkeletonTextProps>(
  ({ className, lines = 3, lineClassName, ...props }, ref) => (
    <div ref={ref} className={cn("space-y-2", className)} {...props}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            "h-3.5",
            i === lines - 1 ? "w-3/5" : "w-full",
            lineClassName,
          )}
        />
      ))}
    </div>
  ),
);
SkeletonText.displayName = "SkeletonText";

export { Skeleton, SkeletonText };
