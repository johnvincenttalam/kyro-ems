import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface HoldToConfirmButtonProps {
  /** Fires once when the hold completes. Caller is responsible for the action. */
  onConfirm: () => void;
  /** How long the user must hold, ms. Defaults to 1500. */
  durationMs?: number;
  /** Disable interaction entirely (e.g. while submitting). */
  disabled?: boolean;
  className?: string;
  /** Button label — typically two-line ("Hold to broadcast" + "(1.5s)"). */
  children: ReactNode;
}

/**
 * Press-and-hold confirmation button. Used in flows that need stronger
 * friction than a single tap — emergency broadcast, destructive deletes,
 * etc. While the pointer is held the inside of the button fills with a
 * primary-tinted progress bar; releasing early resets to zero. The label
 * stays put so the user always knows what they're confirming.
 *
 * Implementation notes:
 *   - Drives the progress via `requestAnimationFrame`, not CSS transitions,
 *     so the cancel-on-early-release path can reset to 0 without animating
 *     "backwards" from 87% to 0%.
 *   - Pointer events (not touch+mouse) so it works one-handed on mobile.
 *   - Doesn't lock the page scroll — the parent modal should already do so.
 */
export function HoldToConfirmButton({
  onConfirm,
  durationMs = 1500,
  disabled,
  className,
  children,
}: HoldToConfirmButtonProps) {
  const [progress, setProgress] = useState(0);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const firedRef = useRef(false);

  const cancel = useCallback(() => {
    startRef.current = null;
    firedRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setProgress(0);
  }, []);

  // If the component unmounts mid-hold, stop the rAF loop.
  useEffect(() => cancel, [cancel]);

  function tick(now: number) {
    if (startRef.current === null) return;
    const elapsed = now - startRef.current;
    const pct = Math.min(1, elapsed / durationMs);
    setProgress(pct);
    if (pct >= 1) {
      if (!firedRef.current) {
        firedRef.current = true;
        onConfirm();
      }
      cancel();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  function onPointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = performance.now();
    firedRef.current = false;
    rafRef.current = requestAnimationFrame(tick);
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={onPointerDown}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onPointerLeave={cancel}
      className={cn(
        "relative isolate select-none overflow-hidden rounded-lg border-2 border-[hsl(var(--absent))] bg-[hsl(var(--absent))] px-5 py-3 text-sm font-bold text-white shadow-elevated transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--absent))] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        progress > 0 && "scale-[0.985]",
        className,
      )}
    >
      {/* Progress fill — a darker overlay that grows L→R as the hold extends. */}
      <span
        aria-hidden
        style={{ transform: `translateX(${-100 + progress * 100}%)` }}
        className="pointer-events-none absolute inset-0 -z-10 bg-black/25"
      />
      <span className="relative flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
