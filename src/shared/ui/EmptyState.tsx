import type { LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface EmptyStateProps {
  /** Lucide icon shown in the muted circle. Omit for the compact, icon-less variant. */
  icon?: LucideIcon;
  /** Short headline — what's empty, in plain language. */
  title: string;
  /** One line of guidance: what to do, or what will appear here. */
  description?: string;
  /** Optional call-to-action (e.g. a `<Button asChild>` link). */
  action?: React.ReactNode;
  /** Tighter padding + smaller type, for in-column / in-popover use. */
  compact?: boolean;
  className?: string;
}

/**
 * Canonical empty-state block — dashed-border card with a muted icon, title,
 * guidance line, and optional action. The portal's standard for "no data yet"
 * screens; documented in DESIGN_SYSTEM.md so sibling portals clone it verbatim.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card text-center",
        compact ? "px-4 py-10" : "px-6 py-16",
        className,
      )}
    >
      {Icon && (
        <div className="grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
      )}
      <p
        className={cn(
          "font-display font-semibold text-foreground",
          compact ? "text-sm" : "text-base",
        )}
      >
        {title}
      </p>
      {description && (
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
