import { useState, type ReactNode } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { apiPost } from "@/shared/lib/api";
import { toast } from "@/shared/lib/toast";
import { useDocumentTitle } from "@/shared/lib/use-document-title";

export default function SecuritySettingsPage() {
  useDocumentTitle("Security · Settings");

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Security"
        description="Change the password used to sign in."
      />

      <div className="max-w-2xl">
        <Card>
          <CardContent className="py-5">
            <PasswordForm />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const tooShort = next.length > 0 && next.length < 8;
  const mismatch = confirm.length > 0 && confirm !== next;
  const canSubmit =
    !submitting && current.length > 0 && next.length >= 8 && confirm === next;

  async function submit() {
    if (!canSubmit) return;
    setSubmitting(true);
    const ok = await apiPost<{ updated: boolean }>("/profile/password", {
      currentPassword: current,
      newPassword: next,
    });
    setSubmitting(false);
    if (!ok) {
      toast.error({
        title: "Couldn't change password",
        description:
          "Your current password may be incorrect, or the server is unreachable.",
      });
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    toast.success({
      title: "Password updated",
      description: "Use your new password the next time you sign in.",
    });
  }

  return (
    <div className="space-y-4">
      <Field id="set-pw-current" label="Current password">
        <PasswordInput
          id="set-pw-current"
          value={current}
          onChange={setCurrent}
          show={showCurrent}
          onToggleShow={() => setShowCurrent((s) => !s)}
          autoComplete="current-password"
        />
      </Field>
      <Field id="set-pw-new" label="New password" hint="At least 8 characters">
        <PasswordInput
          id="set-pw-new"
          value={next}
          onChange={setNext}
          show={showNext}
          onToggleShow={() => setShowNext((s) => !s)}
          autoComplete="new-password"
        />
        {tooShort ? (
          <p className="mt-1 text-[11px] text-absent-ink">
            Password must be at least 8 characters.
          </p>
        ) : null}
      </Field>
      <Field id="set-pw-confirm" label="Confirm new password">
        <PasswordInput
          id="set-pw-confirm"
          value={confirm}
          onChange={setConfirm}
          show={showNext}
          onToggleShow={() => setShowNext((s) => !s)}
          autoComplete="new-password"
        />
        {mismatch ? (
          <p className="mt-1 text-[11px] text-absent-ink">
            Passwords don&apos;t match.
          </p>
        ) : null}
      </Field>

      <div className="flex justify-end">
        <Button onClick={submit} disabled={!canSubmit} className="min-w-[170px]">
          {submitting ? (
            <>
              {/* Tracks the button's own label colour, not a literal white:
                  the primary button is white-on-black in light and
                  BLACK-on-white in dark, so a hardcoded white spinner would be
                  invisible in dark mode. */}
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground" />
              Updating…
            </>
          ) : (
            <>
              <KeyRound className="h-4 w-4" />
              Update password
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[1fr_2fr] sm:items-start sm:gap-4">
      <label
        htmlFor={id}
        className="text-sm font-medium text-foreground sm:pt-2 sm:text-right"
      >
        {label}
        {hint ? (
          <span className="mt-0.5 block text-[11px] font-normal leading-snug text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </label>
      <div>{children}</div>
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  show,
  onToggleShow,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggleShow: () => void;
  autoComplete?: string;
}) {
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className="pr-10"
      />
      <button
        type="button"
        onClick={onToggleShow}
        aria-label={show ? "Hide password" : "Show password"}
        className="tap-target absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
