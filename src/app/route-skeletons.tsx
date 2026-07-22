import type { ReactNode } from "react";
import { PageSkeleton } from "@/shared/ui/PageSkeleton";

/**
 * Map a pathname to the skeleton shown as a Suspense fallback while that
 * route's lazy chunk downloads. Module workspace routes are static subtrees
 * (`/m/<module>/<segment>`), so the dispatch key is the LAST path segment,
 * not the full pathname — the same segment (e.g. `payslips`) is shared by
 * more than one module. The base template ships a single generic skeleton —
 * add shape-matching cases here as bespoke pages land.
 */
export function getRouteSkeleton(pathname: string): ReactNode {
  const segment = pathname.split("/").filter(Boolean).pop() ?? "";
  switch (segment) {
    default:
      return <PageSkeleton />;
  }
}
