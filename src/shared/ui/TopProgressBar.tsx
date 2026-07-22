import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/utils";

interface TopProgressBarProps {
  /** When true, the bar is visible and animating. */
  active: boolean;
  /**
   * Delay (ms) before the bar appears after `active` flips to true. A short
   * delay keeps the bar from flashing on instant cache-hit refreshes —
   * anything that finishes inside the delay window stays invisible.
   * Default 150 ms.
   */
  delay?: number;
  /**
   * Fade-out duration (ms) after `active` flips to false. Long enough to feel
   * intentional, short enough that the next navigation doesn't collide.
   * Default 200 ms.
   */
  fadeMs?: number;
}

/**
 * Slim, indeterminate progress bar fixed to the top of the viewport. Used as
 * the visual signal for stale-while-revalidate background refreshes: the
 * existing page stays mounted and interactive while this bar moves at the
 * top, telling the user "fresh data is on the way" without hiding what they
 * already have.
 *
 * - 2 px tall, primary tint, no opacity dance on the page beneath.
 * - Respects `prefers-reduced-motion`: the moving knob stops; the bar still
 *   shows so the loading state is conveyed by presence, not motion.
 * - The delay window prevents flashing on sub-150 ms refreshes.
 */
export function TopProgressBar({
  active,
  delay = 150,
  fadeMs = 200,
}: TopProgressBarProps) {
  // `visible` lags behind `active`: true after `delay` ms of activity, and
  // stays true through the fade-out window after `active` flips to false.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (active) {
      const t = window.setTimeout(() => setVisible(true), delay);
      return () => window.clearTimeout(t);
    }
    if (!visible) return;
    const t = window.setTimeout(() => setVisible(false), fadeMs);
    return () => window.clearTimeout(t);
  }, [active, delay, fadeMs, visible]);

  if (!visible && !active) return null;

  return (
    <div
      role="progressbar"
      aria-busy={active}
      aria-label="Refreshing data"
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden bg-primary/10 transition-opacity",
        active ? "opacity-100" : "opacity-0",
      )}
      style={{ transitionDuration: `${fadeMs}ms` }}
    >
      <div
        className={cn(
          "h-full w-1/4 bg-primary",
          "animate-indeterminate-progress motion-reduce:animate-none motion-reduce:w-full motion-reduce:opacity-60",
        )}
      />
    </div>
  );
}
