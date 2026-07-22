import { ArrowDown, ArrowUp, type LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui/card";

type Tone = "primary" | "present" | "late" | "absent";

const toneClasses: Record<Tone, string> = {
  // The neutral tone follows the active module; the other three stay semantic
  // (green/amber/red keep meaning status, not identity).
  primary:
    "bg-hue/12 text-hue-ink",
  present: "bg-present-muted text-present-ink",
  late: "bg-late-muted text-late-ink",
  absent: "bg-absent-muted text-absent-ink",
};

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: Tone;
  hint?: string;
  delta?: { value: string; up?: boolean };
  className?: string;
}

/** Compact KPI tile used across the dashboard and reports. */
export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
  hint,
  delta,
  className,
}: StatCardProps) {
  const DeltaIcon = delta?.up ? ArrowUp : ArrowDown;

  return (
    <Card
      className={cn(
        "p-4 transition-colors duration-150 hover:border-foreground/15",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {/* Wraps rather than truncates — "New Hires (last 12 mon…" told the
              reader nothing, and the grid stretches the row anyway. */}
          <p className="text-xs font-medium leading-snug text-muted-foreground">
            {label}
          </p>
          {/* Geist Mono, tabular. A KPI grid where one tile reads ₱2,481,300
              and the next reads 1,284 lines up on the digit, and a value that
              ticks in place doesn't reflow the tile around it. */}
          <p className="figure mt-1.5 text-2xl font-semibold text-foreground">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-xs leading-snug text-muted-foreground">
              {hint}
            </p>
          ) : null}
          {delta ? (
            <p
              className={cn(
                "mt-1.5 inline-flex items-center gap-1 text-xs font-medium",
                delta.up ? "text-present-ink" : "text-absent-ink",
              )}
            >
              <DeltaIcon className="h-3 w-3 shrink-0" aria-hidden />
              <span className="figure">{delta.value}</span>
            </p>
          ) : null}
        </div>
        <span
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-md",
            toneClasses[tone],
          )}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
        </span>
      </div>
    </Card>
  );
}
