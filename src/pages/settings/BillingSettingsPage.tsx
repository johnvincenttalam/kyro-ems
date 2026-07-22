import { useState } from "react";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  Infinity as InfinityIcon,
  Receipt,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { HoldToConfirmButton } from "@/shared/ui/HoldToConfirmButton";
import { Switch } from "@/shared/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { peso } from "@/shared/lib/currency";
import { toast } from "@/shared/lib/toast";
import { cn } from "@/shared/lib/utils";
import {
  COMPLETE_EMS_PRICE,
  MODULE_PRICE,
  featuresOf,
  getModule,
  modules,
  monthlyTotal,
  type ModuleDef,
  type ModuleKey,
} from "@/shared/config/modules";
import { setCurrentCompany, useCurrentCompany, type Company } from "@/entities/company";
import {
  AUDIT_RETENTION_MONTHS,
  BILLING_CYCLE,
  INVOICE_STATUS_BADGE_VARIANT,
  INVOICE_STATUS_LABEL,
  NEXT_BILLING_DATE,
  TERM_ENDS_ON,
  TERM_MONTHS,
  TERM_MONTHS_SERVED,
  invoices,
  paymentMethod,
} from "@/entities/platform";

/**
 * The proposal's pricing sheet, made live.
 *
 * Every switch on this page writes straight through to the company store, so
 * the two subscription gates (`RequireModule` / `RequireFeature`) react on the
 * next render: subscribe to Fleet here and it appears in the module selector
 * and the sidebar immediately. That is deliberate — a billing page that only
 * *describes* the plan is a brochure, and the whole point of the two-gate model
 * is that the plan is a fact the app reads at runtime.
 */
export default function BillingSettingsPage() {
  useDocumentTitle("Billing & Subscription · Settings");
  const company = useCurrentCompany();
  const [pendingRemoval, setPendingRemoval] = useState<ModuleDef | null>(null);

  const subscribed = company?.subscribedModules ?? [];
  const total = monthlyTotal(subscribed);
  const isBundle = subscribed.length === modules.length;

  function subscribe(company: Company, key: ModuleKey) {
    const features = new Set([...company.subscribedFeatures, ...featuresOf(key)]);
    setCurrentCompany({
      ...company,
      subscribedModules: [...new Set([...company.subscribedModules, key])],
      subscribedFeatures: [...features],
    });
    toast.success({
      title: `${getModule(key)?.name} added to your plan`,
      description: `Billed at ${peso(MODULE_PRICE, 0)}/month from the next cycle. It's open in the system switcher now.`,
    });
  }

  function unsubscribe(company: Company, key: ModuleKey) {
    const dropped = new Set<string>(featuresOf(key));
    setCurrentCompany({
      ...company,
      subscribedModules: company.subscribedModules.filter((m) => m !== key),
      subscribedFeatures: company.subscribedFeatures.filter((f) => !dropped.has(f)),
    });
    toast.warning({
      title: `${getModule(key)?.name} removed from your plan`,
      description:
        "Nobody can open it now, whatever their grants. Re-subscribe here to restore access.",
    });
  }

  function onToggle(key: ModuleKey, next: boolean) {
    if (!company) return;
    if (next) {
      subscribe(company, key);
      return;
    }
    // Unsubscribing is destructive and instantly locks every user out of the
    // system — it gets a confirmation, not a switch flip.
    setPendingRemoval(getModule(key) ?? null);
  }

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Billing & Subscription"
        description="Pick the systems your company pays for. Each is ₱8,000 a month; all five together are the COMPLETE EMS bundle."
        aside={
          <div className="rounded-xl border border-border bg-card px-4 py-3 text-right">
            <p className="text-xs font-medium text-muted-foreground">
              Current monthly total
            </p>
            <p className="figure mt-1 text-2xl font-semibold text-foreground">
              {peso(total, 0)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="figure">{subscribed.length}</span> of{" "}
              <span className="figure">{modules.length}</span> systems ·{" "}
              {BILLING_CYCLE.toLowerCase()}
            </p>
          </div>
        }
      />

      {!company ? (
        <Card>
          <CardContent className="py-2">
            <EmptyState
              icon={Building2}
              title="No company on this account"
              description="Your sign-in isn't attached to a company, so there is no plan to bill. Contact your administrator."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <PlanSummary
            companyName={company.name}
            subscribed={subscribed}
            total={total}
            isBundle={isBundle}
          />

          {/* The proposal's headline concession, stated where it gets doubted. */}
          <Card>
            <CardContent className="flex items-start gap-3 py-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-hue/12">
                <InfinityIcon className="h-[18px] w-[18px] text-hue-ink" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  Unlimited users and employees — no per-seat fees
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  The price above is for the systems, not the people in them.
                  Adding a user, a payslip, or a whole department never changes
                  what you pay.
                </p>
              </div>
            </CardContent>
          </Card>

          <section>
            <h2 className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              Systems
            </h2>
            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {modules.map((m) => (
                <ModuleCard
                  key={m.key}
                  module={m}
                  on={subscribed.includes(m.key)}
                  onToggle={(next) => onToggle(m.key, next)}
                />
              ))}
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <BillingTerms />
            <PaymentMethodCard />
          </div>

          <BillingHistory />
        </div>
      )}

      <RemoveModuleDialog
        module={pendingRemoval}
        isLast={subscribed.length === 1}
        onClose={() => setPendingRemoval(null)}
        onConfirm={() => {
          if (company && pendingRemoval) unsubscribe(company, pendingRemoval.key);
          setPendingRemoval(null);
        }}
      />
    </>
  );
}

function PlanSummary({
  companyName,
  subscribed,
  total,
  isBundle,
}: {
  companyName: string;
  subscribed: ModuleKey[];
  total: number;
  isBundle: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            {isBundle ? "COMPLETE EMS" : "Current plan"}
            {isBundle ? (
              <Badge variant="present">
                <Sparkles className="h-3 w-3" aria-hidden />
                Bundle
              </Badge>
            ) : null}
          </CardTitle>
          <CardDescription>
            {companyName} ·{" "}
            {isBundle
              ? "All five systems, billed as one line."
              : "Billed per system, monthly."}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-border rounded-lg border border-border">
          {subscribed.length === 0 ? (
            <p className="px-4 py-4 text-sm text-muted-foreground">
              No systems on the plan. Switch one on below to start.
            </p>
          ) : (
            modules
              .filter((m) => subscribed.includes(m.key))
              .map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.key} className="flex items-center gap-3 px-4 py-3">
                    <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                      {m.name}
                    </span>
                    <span className="figure shrink-0 text-sm text-muted-foreground">
                      {peso(MODULE_PRICE, 0)}/mo
                    </span>
                  </div>
                );
              })
          )}
          <div className="flex items-center gap-3 bg-muted/50 px-4 py-3">
            <span className="min-w-0 flex-1 text-sm font-semibold text-foreground">
              {isBundle ? "COMPLETE EMS — all five systems" : "Monthly total"}
            </span>
            <span className="figure shrink-0 text-base font-semibold text-foreground">
              {peso(total, 0)}/mo
            </span>
          </div>
        </div>
        {isBundle ? (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            The bundle is billed as a single{" "}
            <span className="figure">{peso(COMPLETE_EMS_PRICE, 0)}</span> line,
            not as five separate ones.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ModuleCard({
  module: m,
  on,
  onToggle,
}: {
  module: ModuleDef;
  on: boolean;
  onToggle: (next: boolean) => void;
}) {
  const Icon = m.icon;
  const switchId = `sub-${m.key}`;
  return (
    <Card
      className={cn(
        "flex h-full flex-col p-4 transition-colors duration-150",
        on ? "border-foreground/15" : "border-dashed",
      )}
      style={{
        ["--accent-h" as string]: String(m.hue),
        ["--accent-s" as string]: `${m.sat}%`,
      }}
    >
      <div className="flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-hue/12">
          <Icon className="h-[18px] w-[18px] text-hue-ink" strokeWidth={2.2} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <label
            htmlFor={switchId}
            className="block truncate text-sm font-semibold text-foreground"
          >
            {m.name}
          </label>
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
            {m.description}
          </p>
        </div>
        <Switch
          id={switchId}
          checked={on}
          onCheckedChange={onToggle}
          aria-label={`${on ? "Unsubscribe from" : "Subscribe to"} ${m.name}`}
        />
      </div>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-border pt-3">
        <div>
          <p className="figure text-lg font-semibold text-foreground">
            {peso(m.price, 0)}
          </p>
          <p className="text-xs text-muted-foreground">
            per month · <span className="figure">{m.nav.length}</span> sub-modules
          </p>
        </div>
        {on ? (
          <Badge variant="present">
            <CheckCircle2 className="h-3 w-3" aria-hidden />
            Subscribed
          </Badge>
        ) : (
          <Badge variant="secondary">Not on plan</Badge>
        )}
      </div>
    </Card>
  );
}

function BillingTerms() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Billing cycle</CardTitle>
        <CardDescription>
          When you're charged, and how long the term runs.
        </CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-border py-0">
        <Row icon={CalendarClock} label="Cycle" value={BILLING_CYCLE} />
        <Row
          icon={Receipt}
          label="Next billing date"
          value={NEXT_BILLING_DATE}
          figure
        />
        <Row
          icon={CheckCircle2}
          label="Minimum term"
          value={`${TERM_MONTHS} months · ${TERM_MONTHS_SERVED} served, ends ${TERM_ENDS_ON}`}
        />
        <Row
          icon={Building2}
          label="Audit retention"
          value={`${AUDIT_RETENTION_MONTHS} months`}
        />
      </CardContent>
    </Card>
  );
}

function PaymentMethodCard() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle>Payment method</CardTitle>
          <CardDescription>Charged automatically each cycle.</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            toast.info({
              title: "Card update isn't wired up yet",
              description:
                "This demo keeps the payment method read-only — no card data leaves the browser.",
            })
          }
        >
          Update
        </Button>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 rounded-lg border border-border px-4 py-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
            <CreditCard className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {paymentMethod.brand}{" "}
              <span className="figure">•••• {paymentMethod.last4}</span>
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {paymentMethod.holder} · expires{" "}
              <span className="figure">{paymentMethod.expiry}</span>
            </p>
          </div>
          <Badge variant="present">Active</Badge>
        </div>
      </CardContent>
    </Card>
  );
}

function BillingHistory() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Billing history</CardTitle>
        <CardDescription>
          Invoices issued against this plan, newest first.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-5">Invoice</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Modules billed</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Invoice PDF</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="pl-5">
                    <p className="figure text-sm font-medium">{inv.id}</p>
                    <p className="figure text-xs text-muted-foreground">
                      {inv.issuedOn}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm">{inv.period}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {inv.modules.map((key) => (
                        <Badge key={key} variant="outline">
                          {getModule(key)?.name ?? key}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="figure text-right text-sm font-medium">
                    {peso(inv.amount, 0)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={INVOICE_STATUS_BADGE_VARIANT[inv.status]}>
                      {INVOICE_STATUS_LABEL[inv.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Download invoice ${inv.id}`}
                      onClick={() =>
                        toast.info({
                          title: `Preparing ${inv.id}`,
                          description:
                            "The PDF download is stubbed in this demo — no file is generated.",
                        })
                      }
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function RemoveModuleDialog({
  module: m,
  isLast,
  onClose,
  onConfirm,
}: {
  module: ModuleDef | null;
  isLast: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={m !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        {m ? (
          <>
            <DialogHeader>
              <DialogTitle>Remove {m.name} from the plan?</DialogTitle>
              <DialogDescription>
                Every user loses {m.name} the moment this is saved — including
                the ones who were explicitly granted it. Its{" "}
                <span className="figure">{m.nav.length}</span> sub-modules
                disappear from the sidebar, and your monthly bill drops by{" "}
                <span className="figure">{peso(MODULE_PRICE, 0)}</span>.
              </DialogDescription>
            </DialogHeader>

            {isLast ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-absent/25 bg-absent-muted px-3.5 py-3">
                <TriangleAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-absent"
                  aria-hidden
                />
                <p className="text-sm leading-snug text-absent-ink">
                  This is the last system on the plan. Remove it and nobody in
                  the company can open anything — the module selector will be
                  empty for every user until you subscribe again here.
                </p>
              </div>
            ) : null}

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Keep {m.name}
              </Button>
              <HoldToConfirmButton onConfirm={onConfirm}>
                <TriangleAlert className="h-4 w-4" aria-hidden />
                Hold to remove
              </HoldToConfirmButton>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  figure = false,
}: {
  icon: typeof CalendarClock;
  label: string;
  value: string;
  figure?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="w-36 shrink-0 text-sm text-muted-foreground">{label}</span>
      <span
        className={cn(
          "min-w-0 flex-1 text-sm font-medium text-foreground",
          figure && "figure",
        )}
      >
        {value}
      </span>
    </div>
  );
}
