import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Check } from "lucide-react";
import { loginUser } from "@/shared/lib/api";
import { setCurrentUser } from "@/entities/user";
import { grantsForEmail } from "@/entities/platform";
import { setCurrentCompany } from "@/entities/company";
import { toast } from "@/shared/lib/toast";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { AuthShell } from "@/shared/ui/AuthShell";
import { AuthField, AuthPasswordField } from "@/shared/ui/AuthField";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

/**
 * The seeded demo accounts (see `mock/mock-auth.ts`). Each lands on a different
 * access state, which is the whole point of the product — so the sign-in screen
 * names them rather than leaving them undiscoverable.
 *
 * The blurbs describe what each account is GRANTED, not how many systems end up
 * open. The old copy said "Opens 5 of 7 systems", which was wrong twice over: it
 * was stale (there are eight systems now), and the open count isn't a property
 * of the account at all — it's the intersection of the user's grants with the
 * company's plan, so it moves whenever either changes. Grants can't go stale.
 *
 * Delete this block once a real backend is wired up.
 */
const DEMO_ACCOUNTS = [
  { email: "owner@demo.com", label: "Owner", blurb: "Granted every system" },
  { email: "hr@demo.com", label: "HR officer", blurb: "Granted HR only" },
  { email: "staff@demo.com", label: "Staff", blurb: "Granted nothing" },
];

const DEMO_PASSWORD = "demo1234";

export default function SignInPage() {
  useDocumentTitle("Sign in");
  const navigate = useNavigate();

  // Prefilled demo credentials — the dev mock auth accepts any email/password.
  // Clear these (back to "") once a real backend is wired up.
  const [email, setEmail] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [capsOn, setCapsOn] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    const session = await loginUser(email.trim(), password);
    setSubmitting(false);
    if (!session) {
      toast.error({
        title: "Sign in failed",
        description: "Check your email and password, then try again.",
      });
      return;
    }
    // Grants the owner edited in Users & Roles outrank whatever the mock
    // backend hardcoded for this address — otherwise that page would be a set of
    // switches that change nothing, and every account would sign in with the
    // access it had on day one. A real backend stores grants on the user row and
    // this line goes away with the mock.
    setCurrentUser({
      ...session.user,
      grantedModules: grantsForEmail(session.user.email, session.user.grantedModules),
    });
    setCurrentCompany(session.company);
    toast.success({
      title: `Welcome back, ${session.user.name}`,
      description: "Choose a system to get started.",
    });
    navigate("/");
  }

  const canSubmit =
    !submitting && email.trim().length > 0 && password.trim().length > 0;

  return (
    <AuthShell
      title="Sign in to EMS"
      description="Pick up right where you left off."
      footer={
        <>
          New here?{" "}
          <Link
            to="/register"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="signin-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          required
        />

        <AuthPasswordField
          id="signin-password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          placeholder="Enter your password"
          required
          onKeyEvent={(e) => setCapsOn(e.getModifierState("CapsLock"))}
          aside={
            <Link
              to="/forgot-password"
              className="tap-target relative text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Forgot?
            </Link>
          }
          hint={
            <div
              aria-live="polite"
              className={cn(
                "flex items-center gap-1.5 overflow-hidden text-xs font-medium transition-all duration-200",
                capsOn ? "mt-1.5 max-h-6 text-late-ink opacity-100" : "max-h-0 opacity-0",
              )}
            >
              <AlertCircle className="h-3 w-3 shrink-0" strokeWidth={2.4} aria-hidden />
              Caps Lock is on
            </div>
          }
        />

        {/* The checkbox itself is sr-only and the visible box is 16px — the
            label IS the target, so it carries the touch area. */}
        <label className="tap-target relative flex w-fit cursor-pointer select-none items-center gap-2.5 py-1">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className={cn(
              "grid h-4 w-4 shrink-0 place-items-center rounded border transition-colors",
              "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
              remember
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card",
            )}
          >
            {remember ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
          </span>
          <span className="text-sm text-muted-foreground">
            Keep me signed in on this device
          </span>
        </label>

        <Button
          type="submit"
          size="lg"
          disabled={!canSubmit}
          className="w-full"
        >
          {submitting ? (
            <>
              {/* Follows the button's own label colour — the primary button is
                  white-on-black in light and BLACK-on-white in dark. */}
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground" />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      {/* Each demo account lands on a different access state — naming them beats
          a prefilled address nobody can interpret. */}
      <div className="mt-6 rounded-lg border border-border bg-card">
        <p className="border-b border-border px-3 py-2 text-xs text-muted-foreground">
          Demo accounts · any password works
        </p>
        <div className="p-1">
          {DEMO_ACCOUNTS.map((a) => {
            const active = email === a.email;
            return (
              <button
                key={a.email}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setEmail(a.email);
                  setPassword(DEMO_PASSWORD);
                }}
                className={cn(
                  "tap-target relative flex w-full items-center justify-between gap-3 rounded px-2 py-1.5 text-left transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <span className="text-sm font-medium">{a.label}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {a.blurb}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </AuthShell>
  );
}
