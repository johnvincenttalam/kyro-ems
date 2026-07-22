import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface PageHeroProps {
  /** Small uppercase kicker above the title (e.g. "Workspace", "Planner"). */
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  /**
   * Right-aligned content — action buttons or a stats panel. The caller owns
   * its responsive width (buttons typically full-width on mobile, stats auto).
   */
  aside?: ReactNode;
  /** Pulse the eyebrow dot green to signal a "live" screen (e.g. Attendance). */
  live?: boolean;
  className?: string;
}

/**
 * The shared page header — a title, a line of context, the page's actions, and
 * a hairline rule under all of it. Drop it at the top of any page so the whole
 * app reads as one product.
 *
 * This used to be a full-bleed gradient band in the module's hue. It was the
 * loudest thing on every screen and it competed with the actual content: on a
 * page whose job is to show you a payroll register, a saturated slab is the
 * first thing your eye lands on and the last thing you need. The module's hue
 * now shows up as a 12px rail beside the eyebrow — enough to tell you which
 * system you're in at a glance, small enough that the numbers win.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  aside,
  live = false,
  className,
}: PageHeroProps) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-2 flex items-center gap-2">
            {/* The rail carries the module hue; the live dot, when present,
                carries status. Two different jobs, so they never merge into
                one coloured thing. */}
            <span
              aria-hidden
              className="h-3.5 w-[3px] shrink-0 rounded-full bg-hue"
            />
            <span className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-hue-ink">
              {eyebrow}
            </span>
            {live ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                <span
                  aria-hidden
                  className="inline-flex h-1.5 w-1.5 animate-pulse rounded-full bg-present"
                />
                Live
              </span>
            ) : null}
          </div>
        ) : null}

        <h1 className="text-balance font-display text-[22px] font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>

        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  );
}
