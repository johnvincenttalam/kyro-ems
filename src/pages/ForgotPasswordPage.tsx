import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { requestPasswordReset } from "@/shared/lib/api";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { AuthShell } from "@/shared/ui/AuthShell";
import { AuthField } from "@/shared/ui/AuthField";
import { Button } from "@/shared/ui/button";

export default function ForgotPasswordPage() {
  useDocumentTitle("Reset password");

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    await requestPasswordReset(email.trim());
    setSubmitting(false);
    // Always show success — never reveal whether the email is registered.
    setSent(true);
  }

  if (sent) {
    return (
      <AuthShell
        title="Check your inbox"
        description={`If an account exists for ${email}, a password-reset link is on its way. It expires in 30 minutes.`}
      >
        <div className="flex flex-col items-center">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-present-muted text-present-ink">
            <MailCheck className="h-5 w-5" aria-hidden />
          </span>
          <Button asChild variant="outline" size="lg" className="mt-6 w-full">
            <Link to="/sign-in">Back to sign in</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Reset your password"
      description="Enter your email and we'll send you a link to set a new one."
      footer={
        <>
          Remembered it?{" "}
          <Link
            to="/sign-in"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="reset-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          required
        />

        <Button
          type="submit"
          size="lg"
          disabled={submitting || email.trim().length === 0}
          className="w-full"
        >
          {submitting ? (
            <>
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground" />
              Sending…
            </>
          ) : (
            "Send reset link"
          )}
        </Button>
      </form>
    </AuthShell>
  );
}
