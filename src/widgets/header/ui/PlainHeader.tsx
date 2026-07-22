import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";
import { AccountMenu } from "@/widgets/header/ui/AccountMenu";

/**
 * The chrome for authenticated screens outside a module — today, the selector.
 *
 * The selector used to have no chrome at all: no wordmark anywhere on the page,
 * and Sign out sitting in the corner as a bare button. That made the one screen
 * every session starts on the only screen with no brand on it, and it put a
 * destructive action at the same visual weight as the content. This is the same
 * lockup and the same account menu as the workspace header, so the product wears
 * one chrome from the moment you land.
 */
export function PlainHeader() {
  return (
    <header
      className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex h-16 w-full max-w-[90rem] items-center gap-3 px-4 sm:px-6">
        <Link
          to="/modules"
          className="inline-flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden />
          </span>
          <span className="font-display text-base font-semibold tracking-tight text-foreground">
            EMS
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
