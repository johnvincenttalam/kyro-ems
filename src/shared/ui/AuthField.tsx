import { useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/shared/ui/input";
import { cn } from "@/shared/lib/utils";

interface AuthFieldProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  /** Shown under the field, in the destructive ink. */
  error?: string;
  /** Rendered on the label row, right-aligned — e.g. the "Forgot?" link. */
  aside?: ReactNode;
}

/**
 * A labelled field for the auth screens.
 *
 * The three auth pages each carried their own copy of a 120-character input
 * className. They had already drifted apart, and every restyle meant editing the
 * same string in five places. There is one field now, built on the shared
 * `Input`, so auth inherits the design system instead of re-implementing it.
 *
 * No leading icon inside the input. An @ glyph next to a field already labelled
 * "Email" is decoration, and it costs 36px of the line the user actually types
 * into — Vercel puts nothing in there.
 */
export function AuthField({
  id,
  label,
  type = "text",
  value,
  onChange,
  autoComplete,
  placeholder,
  required,
  error,
  aside,
}: AuthFieldProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="text-sm font-medium text-foreground"
        >
          {label}
        </label>
        {aside}
      </div>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn("mt-1.5 h-10", error && "border-destructive")}
      />
      {error ? (
        // role="alert" so a screen reader is told the field is wrong, rather
        // than the user discovering it only when submit stays disabled.
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-absent-ink"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface AuthPasswordFieldProps
  extends Omit<AuthFieldProps, "type" | "aside"> {
  aside?: ReactNode;
  /** Extra content under the field — e.g. the Caps Lock warning. */
  hint?: ReactNode;
  onKeyEvent?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

/** A password field with a show/hide toggle. */
export function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  required,
  error,
  aside,
  hint,
  onKeyEvent,
}: AuthPasswordFieldProps) {
  const [show, setShow] = useState(false);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative mt-1.5">
        <Input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyEvent}
          onKeyUp={onKeyEvent}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn("h-10 pr-10", error && "border-destructive")}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="tap-target absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* Same convention as the Security settings form: while the password
              is hidden you see an open Eye ("click to reveal"). Flipping this
              per-screen is the kind of thing nobody files a bug about and
              everybody trips on. */}
          {show ? (
            <EyeOff className="h-4 w-4" aria-hidden />
          ) : (
            <Eye className="h-4 w-4" aria-hidden />
          )}
        </button>
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-xs font-medium text-absent-ink"
        >
          {error}
        </p>
      ) : null}
      {hint}
    </div>
  );
}
