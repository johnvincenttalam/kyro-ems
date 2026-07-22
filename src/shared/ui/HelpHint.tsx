import { HelpCircle } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";
import { cn } from "@/shared/lib/utils";

interface HelpHintProps {
  /** Accessible name for the trigger, e.g. "About grade weights". Required. */
  label: string;
  /** Popover body — short, plain-language explanation of the concept. */
  children: React.ReactNode;
  /** Which side the popover opens on. Default "top". */
  side?: "top" | "right" | "bottom" | "left";
  className?: string;
}

/**
 * Contextual help affordance — a small `?` icon that opens a short explanation
 * on tap, click, or keyboard. Popover-backed (NOT a hover Tooltip) so it works
 * on the tablets/phones people actually use; hover-only tooltips never open
 * on touch. Reserve for irreducible jargon — not as a band-aid for an unclear
 * label.
 */
export function HelpHint({
  label,
  children,
  side = "top",
  className,
}: HelpHintProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "inline-grid h-4 w-4 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
            className,
          )}
        >
          <HelpCircle className="h-4 w-4" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={side}
        className="max-w-[16rem] px-3 py-2.5 text-xs leading-relaxed text-muted-foreground"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
