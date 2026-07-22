import * as React from "react";
import * as ToastPrimitives from "@radix-ui/react-toast";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "@/shared/lib/utils";

const ToastProvider = ToastPrimitives.Provider;

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Viewport
    ref={ref}
    className={cn(
      "fixed z-[100] flex max-h-screen w-full flex-col-reverse gap-2 p-4 outline-none",
      // Mobile: anchor at bottom center
      "bottom-0 left-1/2 -translate-x-1/2",
      // Desktop: top-right corner
      "sm:bottom-auto sm:left-auto sm:top-0 sm:right-0 sm:translate-x-0 sm:flex-col sm:p-6",
      "sm:max-w-[420px]",
      className,
    )}
    style={{
      paddingBottom: "max(env(safe-area-inset-bottom), 1rem)",
    }}
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitives.Viewport.displayName;

const toastVariants = cva(
  cn(
    "group pointer-events-auto relative isolate flex w-full items-start gap-3 overflow-hidden rounded-xl border bg-card p-4 pr-10 shadow-elevated transition-all",
    "data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none",
    "data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out",
    "data-[state=closed]:fade-out-80 data-[state=open]:fade-in-0",
    // Mobile: slide up from bottom; Desktop: slide in from right
    "data-[state=open]:slide-in-from-bottom-full data-[state=open]:sm:slide-in-from-top-full",
    "data-[state=closed]:slide-out-to-bottom-full data-[state=closed]:sm:slide-out-to-right-full",
  ),
  {
    variants: {
      variant: {
        default: "border-border",
        success:
          "border-l-4 border-l-[hsl(var(--present))] border-y-border border-r-border bg-gradient-to-r from-present-muted/50 via-card to-card",
        error:
          "border-l-4 border-l-[hsl(var(--absent))] border-y-border border-r-border bg-gradient-to-r from-absent-muted/50 via-card to-card",
        warning:
          "border-l-4 border-l-[hsl(var(--late))] border-y-border border-r-border bg-gradient-to-r from-late-muted/50 via-card to-card",
        info: "border-l-4 border-l-primary border-y-border border-r-border bg-gradient-to-r from-primary/[0.05] via-card to-card",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> &
    VariantProps<typeof toastVariants>
>(({ className, variant, ...props }, ref) => (
  <ToastPrimitives.Root
    ref={ref}
    className={cn(toastVariants({ variant }), className)}
    {...props}
  />
));
Toast.displayName = ToastPrimitives.Root.displayName;

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Action
    ref={ref}
    className={cn(
      "inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-semibold shadow-soft transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      className,
    )}
    {...props}
  />
));
ToastAction.displayName = ToastPrimitives.Action.displayName;

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Close
    ref={ref}
    className={cn(
      "absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-md text-muted-foreground/70 opacity-0 transition-all hover:bg-muted hover:text-foreground focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring group-hover:opacity-100",
      className,
    )}
    toast-close=""
    {...props}
  >
    <X className="h-3.5 w-3.5" />
    <span className="sr-only">Close</span>
  </ToastPrimitives.Close>
));
ToastClose.displayName = ToastPrimitives.Close.displayName;

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Title
    ref={ref}
    className={cn(
      "font-display text-sm font-semibold leading-tight text-foreground",
      className,
    )}
    {...props}
  />
));
ToastTitle.displayName = ToastPrimitives.Title.displayName;

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Description
    ref={ref}
    className={cn(
      "mt-0.5 text-xs leading-relaxed text-muted-foreground",
      className,
    )}
    {...props}
  />
));
ToastDescription.displayName = ToastPrimitives.Description.displayName;

export {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
};
export type ToastVariant = NonNullable<
  VariantProps<typeof toastVariants>["variant"]
>;
