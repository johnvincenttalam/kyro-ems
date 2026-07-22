import { Building2, Check, Lock, ShieldAlert } from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { Card, CardContent } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { modules } from "@/shared/config/modules";
import { useCurrentUser } from "@/entities/user";
import { useCurrentCompany } from "@/entities/company";
import { getModuleAccess, type ModuleAccess } from "@/entities/subscription";
import { cn } from "@/shared/lib/utils";

/**
 * The two-gate model, made legible to the person it affects.
 *
 * A user who is denied a system currently learns why only by walking into the
 * denial page. This lays the whole grid out at once — and keeps the two denials
 * strictly distinct, because they have different fixes: your admin cannot grant
 * you a system the company never bought.
 */
const STATE: Record<
  ModuleAccess["state"],
  { label: string; note: string; icon: typeof Check; className: string; dot: string }
> = {
  open: {
    label: "Open",
    note: "Subscribed and granted to you.",
    icon: Check,
    className: "border-present/25 bg-present-muted text-present-ink",
    dot: "bg-present",
  },
  "not-subscribed": {
    label: "Not subscribed",
    note: "Your company doesn't have this system on its plan.",
    icon: Lock,
    className: "border-late/25 bg-late-muted text-late-ink",
    dot: "bg-late",
  },
  "no-access": {
    label: "No access",
    note: "On the plan, but not granted to your account.",
    icon: ShieldAlert,
    className: "border-border bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
};

export default function CompanySettingsPage() {
  useDocumentTitle("Company & Plan · Settings");
  const user = useCurrentUser();
  const company = useCurrentCompany();

  const rows = modules.map((m) => ({
    module: m,
    access: getModuleAccess(user, company, m.key),
  }));
  const openCount = rows.filter((r) => r.access.state === "open").length;

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Company & Plan"
        description="Which systems your company subscribes to, and which of them are open to you."
      />

      <div className="max-w-2xl">
        {company ? (
          <Card>
            <CardContent className="flex items-center gap-4 py-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                <Building2 className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-foreground">
                  {company.name}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  <span className="figure">{openCount}</span> of{" "}
                  <span className="figure">{modules.length}</span> systems open
                  to you
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          /* The company store has no placeholder fallback on purpose — a missing
             company must deny, not grant. So say so rather than render an empty
             plan that looks like a plan with nothing on it. */
          <Card>
            <CardContent className="py-2">
              <EmptyState
                icon={Building2}
                title="No company on this account"
                description="Your sign-in isn't attached to a company, so no system can be opened. Contact your administrator."
              />
            </CardContent>
          </Card>
        )}

        <h2 className="mb-2 mt-6 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Systems
        </h2>
        <Card>
          <CardContent className="divide-y divide-border py-0">
            {rows.map(({ module: m, access }) => {
              const s = STATE[access.state];
              const Icon = m.icon;
              return (
                <div key={m.key} className="flex items-center gap-3 py-3.5">
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-muted"
                    style={{
                      ["--accent-h" as string]: String(m.hue),
                      ["--accent-s" as string]: `${m.sat}%`,
                    }}
                  >
                    <Icon className="h-4 w-4 text-hue" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {m.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {s.note}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                      s.className,
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn("h-1.5 w-1.5 shrink-0 rounded-full", s.dot)}
                    />
                    {s.label}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Adding a system to the plan is done by your account owner. Granting an
          already-subscribed system to a person is done by your administrator.
        </p>
      </div>
    </>
  );
}
