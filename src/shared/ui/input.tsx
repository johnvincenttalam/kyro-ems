import * as React from "react";
import { cn } from "@/shared/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-card px-3 py-2 text-sm transition-colors",
        // iOS Safari zooms the whole page whenever you focus an input whose
        // font-size is under 16px — and `text-sm` is 14px. The page then stays
        // zoomed, so the user has to pinch back out after typing into every
        // field. 16px on a coarse pointer is the only thing that prevents it.
        // The 44px height on touch comes along for free (Apple's tap floor).
        "[@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:text-base",
        "placeholder:text-muted-foreground hover:border-foreground/25",
        // Focus recolours the border and lays a soft ring just outside it —
        // an offset ring floating away from the field reads as a separate
        // object; this reads as the field itself lighting up.
        "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
