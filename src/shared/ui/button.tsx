import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib/utils";

const buttonVariants = cva(
  // `relative tap-target` gives every button a >=44px touch area on a coarse
  // pointer without changing its visual size — see the .tap-target note in
  // index.css. A 32px icon button in a table row is a coin-flip with a thumb.
  "relative tap-target inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // The primary action is ink: near-black in light, near-white in dark.
        // It used to wear the active module's hue, which meant "the button you
        // should press" and "the system you are in" were saying the same thing
        // in the same colour — so neither said anything. The hue now lives only
        // where it carries information (nav rail, icon chips, eyebrow), and the
        // one button that matters is the only high-contrast thing on the page.
        //
        // Hover lifts toward the surface (`/90`), which resolves correctly in
        // both directions: black→dark grey on light, white→light grey on dark.
        // Disabled gets its own neutral treatment rather than the base
        // `opacity-50`. Fading an INK button doesn't read as "off" — on the
        // dark theme the primary is near-white, so 50% opacity on black
        // produced a heavy mid-grey slab that looked more prominent than the
        // enabled buttons around it. A disabled control should recede.
        default:
          "bg-primary text-primary-foreground shadow-soft hover:bg-primary/90 active:bg-primary/80 disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none",
        destructive:
          "bg-destructive text-destructive-foreground shadow-soft hover:bg-destructive/90",
        outline:
          "border border-input bg-card text-foreground shadow-soft hover:border-foreground/25 hover:bg-muted",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
        subtle: "bg-accent text-accent-foreground hover:bg-accent/80",
        link: "text-foreground underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 py-2",
        sm: "h-8 rounded-md px-3 text-[13px]",
        lg: "h-10 px-5",
        xl: "h-11 px-6 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
