import { ShieldCheck } from "lucide-react";

/**
 * Branded preloader — a full-height splash for slow loads. The mark pulses, a
 * soft progress bar slides underneath it, and a status line tells the user
 * what's happening. Swap the icon for your own logo.
 */
export function BrandPreloader({
  label = "Loading…",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-4"
    >
      {/* Logo mark */}
      <div className="relative grid place-items-center">
        {/* Soft glow halo */}
        <span
          aria-hidden
          className="absolute h-24 w-24 rounded-full bg-primary/15 blur-2xl animate-pulse"
        />
        <span
          aria-hidden
          className="relative grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-elevated animate-pulse"
        >
          <ShieldCheck className="h-7 w-7" strokeWidth={2.2} />
        </span>
      </div>

      {/* Indeterminate progress bar */}
      <div
        aria-hidden
        className="h-1 w-44 overflow-hidden rounded-full bg-muted"
      >
        <span className="block h-full w-1/3 rounded-full bg-primary brand-preloader-bar" />
      </div>

      <p className="text-xs font-medium tracking-wide text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
