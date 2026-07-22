import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { PoweredBy } from "@/shared/ui/PoweredBy";

interface AuthShellProps {
  title: string;
  description?: string;
  /** The form. */
  children: ReactNode;
  /** The single line under the form — "New here? Create an account". */
  footer?: ReactNode;
}

/**
 * The auth scaffold: a narrow centred column on the plain page background.
 *
 * This used to be a 50/50 split with an indigo gradient brand panel — a
 * headline, proof points, and a grid of system chips. It was the least Vercel
 * surface in the product, and more to the point it was a marketing pitch aimed
 * at someone who has already decided to sign in. The person on this screen wants
 * exactly one thing: to get through it. So the column is ~400px, the page is the
 * same #fafafa / true-black as everywhere else, and there is nothing to read
 * that isn't a field label.
 *
 * The brand keeps its lockup at the top and RAG keeps its credit at the foot —
 * both live here rather than in each page, so the three auth screens cannot
 * drift apart.
 */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10 sm:py-12">
      <main className="w-full max-w-[400px]">
        <div className="flex flex-col items-center text-center">
          <Link
            to="/"
            aria-label="EMS home"
            className="inline-flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" strokeWidth={2.2} aria-hidden />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-foreground">
              EMS
            </span>
          </Link>

          <h1 className="mt-7 font-display text-2xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          {description ? (
            <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>

        <div className="mt-7">{children}</div>

        {footer ? (
          <div className="mt-6 text-center text-sm text-muted-foreground">
            {footer}
          </div>
        ) : null}
      </main>

      <PoweredBy />
    </div>
  );
}
