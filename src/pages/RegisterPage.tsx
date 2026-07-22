import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "@/shared/lib/api";
import { setCurrentUser } from "@/entities/user";
import { setCurrentCompany } from "@/entities/company";
import { toast } from "@/shared/lib/toast";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { AuthShell } from "@/shared/ui/AuthShell";
import { AuthField, AuthPasswordField } from "@/shared/ui/AuthField";
import { Button } from "@/shared/ui/button";

export default function RegisterPage() {
  useDocumentTitle("Create account");
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Errors surface only once the user has typed something — validating an
  // untouched field just shouts at someone who hasn't done anything wrong yet.
  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirm.length > 0 && confirm !== password;

  const canSubmit =
    !submitting &&
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length >= 8 &&
    confirm === password;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    const session = await registerUser({
      name: name.trim(),
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    if (!session) {
      toast.error({
        title: "Couldn't create your account",
        description:
          "That email may already be in use, or the server is unreachable.",
      });
      return;
    }
    setCurrentUser(session.user);
    setCurrentCompany(session.company);
    toast.success({
      title: `Welcome, ${session.user.name}`,
      description: "Your account is ready.",
    });
    navigate("/");
  }

  return (
    <AuthShell
      title="Create your account"
      description="A few details and you're in."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/sign-in"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField
          id="reg-name"
          label="Full name"
          autoComplete="name"
          value={name}
          onChange={setName}
          placeholder="Jane Doe"
          required
        />

        <AuthField
          id="reg-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          required
        />

        <AuthPasswordField
          id="reg-password"
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          placeholder="At least 8 characters"
          required
          error={tooShort ? "Use at least 8 characters." : undefined}
        />

        <AuthPasswordField
          id="reg-confirm"
          label="Confirm password"
          autoComplete="new-password"
          value={confirm}
          onChange={setConfirm}
          placeholder="Re-enter your password"
          required
          error={mismatch ? "Passwords don't match." : undefined}
        />

        <Button type="submit" size="lg" disabled={!canSubmit} className="w-full">
          {submitting ? (
            <>
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground" />
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>
    </AuthShell>
  );
}
