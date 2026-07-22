import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 pb-5 sm:pb-6 md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {/* Same eyebrow vocabulary as PageHero — hue rail, then the kicker. */}
        {eyebrow ? (
          <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-hue-ink">
            <span
              aria-hidden
              className="h-3.5 w-[3px] shrink-0 rounded-full bg-hue"
            />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-[22px] font-semibold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 [&>*]:min-w-0">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
