import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Lock, Search, ShieldAlert } from "lucide-react";
import { modules, modulePath, type ModuleDef } from "@/shared/config/modules";
import { useCurrentUser } from "@/entities/user";
import { useCurrentCompany } from "@/entities/company";
import { getModuleAccess, type ModuleAccess } from "@/entities/subscription";
import { toast } from "@/shared/lib/toast";
import { Input } from "@/shared/ui/input";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { cn } from "@/shared/lib/utils";

type DenialState = Exclude<ModuleAccess["state"], "open">;

/**
 * The two denials are different problems with different fixes, so they never
 * share a word: an admin cannot grant a system the company never bought, and a
 * user sent to the wrong person loses a day.
 */
const DENIAL: Record<DenialState, { pill: string; copy: string }> = {
  "not-subscribed": {
    pill: "Not subscribed",
    copy: "Ask your account owner to add this system to your plan.",
  },
  "no-access": {
    pill: "No access",
    copy: "Contact your administrator to request access.",
  },
};

type Filter = "all" | "open" | "locked";

/**
 * Every card is the same height — across rows, and across both grids.
 *
 * CSS Grid already stretches cards to match *within* a row, so the ragged edge
 * only ever came from content: a description that wrapped to two lines made its
 * whole row taller than the row above it, and the locked cards (which carry no
 * contents rule) came up shorter than both. Reserving exactly two lines for the
 * blurb and giving both card types the same floor makes the height independent
 * of what the registry happens to say, so adding a system with a longer
 * description can't re-introduce the stagger.
 */
const CARD_MIN_H = "min-h-[13.75rem]";
const CARD_BLURB = "mt-1 line-clamp-2 min-h-[2.85rem] text-sm leading-relaxed";

/**
 * The first pages inside a system, so a card says what it holds. Capped at two
 * so the line never wraps and orphans the "+n more" onto a row of its own.
 */
function contentsOf(m: ModuleDef): string {
  const labels = m.nav.filter((i) => i.label !== "Dashboard").map((i) => i.label);
  const shown = labels.slice(0, 2).join(" · ");
  const rest = labels.length - 2;
  return rest > 0 ? `${shown} · +${rest} more` : shown;
}

function OpenCard({ module: m, index }: { module: ModuleDef; index: number }) {
  const Icon = m.icon;
  return (
    <Link
      to={modulePath(m.key, m.defaultPath)}
      style={{
        ["--accent-h" as string]: String(m.hue),
        ["--accent-s" as string]: `${m.sat}%`,
        animationDelay: `${index * 40}ms`,
      }}
      className={cn(
        "group flex animate-fade-in flex-col rounded-xl border border-border bg-card p-5",
        CARD_MIN_H,
        // Hover moves the border, not the card. A card that lifts and drops a
        // shadow on hover is a 2018 gesture; here the surface stays put and the
        // edge just wakes up.
        "transition-colors duration-150 ease-out",
        "hover:border-foreground/25 hover:bg-muted/40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-hue/12 text-hue">
          <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
        </span>
        <ArrowRight
          aria-hidden
          className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
        />
      </div>

      <span className="mt-4 font-display text-base font-semibold text-foreground">
        {m.name}
      </span>
      <span className={cn(CARD_BLURB, "text-muted-foreground")}>
        {m.description}
      </span>

      {/* Pinned to the bottom so the rule lines up across a row, whatever the
          description wraps to. */}
      <span className="mt-auto pt-4 text-xs leading-relaxed text-muted-foreground">
        <span className="block border-t border-border pt-3">{contentsOf(m)}</span>
      </span>
    </Link>
  );
}

function LockedCard({
  module: m,
  state,
  index,
}: {
  module: ModuleDef;
  state: DenialState;
  index: number;
}) {
  const Icon = state === "not-subscribed" ? Lock : ShieldAlert;
  const { pill, copy } = DENIAL[state];

  function notify() {
    toast.warning({ title: m.name, description: copy });
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={notify}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          notify();
        }
      }}
      style={{ animationDelay: `${index * 40}ms` }}
      className={cn(
        "group flex animate-fade-in cursor-default flex-col rounded-xl border border-dashed border-border bg-muted/25 p-5",
        CARD_MIN_H,
        "transition-colors duration-150 hover:bg-muted/45",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
          <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
        </span>
        {/* Dot carries the colour, label carries the meaning. */}
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
            state === "not-subscribed"
              ? "border-late/25 bg-late-muted text-late-ink"
              : "border-border bg-muted text-muted-foreground",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "h-1.5 w-1.5 shrink-0 rounded-full",
              state === "not-subscribed" ? "bg-late" : "bg-muted-foreground",
            )}
          />
          {pill}
        </span>
      </div>

      <span className="mt-4 font-display text-base font-semibold text-muted-foreground">
        {m.name}
      </span>
      <span className={cn(CARD_BLURB, "text-muted-foreground")}>{copy}</span>
    </div>
  );
}

export default function ModuleSelectorPage() {
  useDocumentTitle("Choose a system");
  const user = useCurrentUser();
  const company = useCurrentCompany();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const cards = useMemo(
    () =>
      modules.map((m) => ({
        module: m,
        access: getModuleAccess(user, company, m.key),
      })),
    [user, company],
  );

  // Unfiltered — these drive the counts and the "you have nothing" state, which
  // must describe the ACCOUNT, not whatever is currently typed in the search box.
  const openAll = cards.filter((c) => c.access.state === "open");
  const lockedAll = cards.filter((c) => c.access.state !== "open");

  const q = query.trim().toLowerCase();
  const visible = cards.filter(({ module: m, access }) => {
    if (filter === "open" && access.state !== "open") return false;
    if (filter === "locked" && access.state === "open") return false;
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)
    );
  });
  const open = visible.filter((c) => c.access.state === "open");
  const locked = visible.filter((c) => c.access.state !== "open");

  const FILTERS: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All", count: cards.length },
    { value: "open", label: "Open", count: openAll.length },
    { value: "locked", label: "Locked", count: lockedAll.length },
  ];

  return (
    <div className="mx-auto w-full max-w-[90rem] px-4 py-10 sm:px-6 sm:py-12">
      <header>
        {/* Sentence case, not an uppercase letterspaced kicker. Small caps at
            0.14em tracking is the house style of enterprise dashboards, and it
            was the loudest non-Vercel thing left on this page. */}
        <p className="text-sm text-muted-foreground">
          {company ? company.name : "No company on this account"}
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-foreground">
          Choose a system
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="figure">{openAll.length}</span> of{" "}
          <span className="figure">{modules.length}</span> systems are open to
          you.
        </p>
      </header>

      {/* Filter row — search + status, the way a Vercel project grid opens. */}
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search systems…"
            aria-label="Search systems"
            className="pl-9"
          />
        </div>

        <div
          role="radiogroup"
          aria-label="Filter systems"
          className="flex items-center gap-1 self-start rounded-md border border-border bg-muted/50 p-1"
        >
          {FILTERS.map((f) => {
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setFilter(f.value)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[13px] font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  // Never colour-only: the selected chip takes a filled card
                  // surface AND a border AND full-contrast text.
                  active
                    ? "border border-border bg-card text-foreground shadow-soft"
                    : "border border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
                <span className="figure text-xs text-muted-foreground">
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {openAll.length === 0 ? (
        /* Describes the ACCOUNT, so it ignores the search box entirely — a user
           granted nothing needs to be told that, not shown "0 results". */
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3.5">
          <Lock
            className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <p className="text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">
              No systems available.
            </span>{" "}
            Your account hasn't been granted access to any system your company
            subscribes to. Contact your administrator to get started.
          </p>
        </div>
      ) : null}

      {visible.length === 0 && openAll.length > 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            No systems match your search.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different name, or clear the filter.
          </p>
        </div>
      ) : null}

      {open.length > 0 && (
        <section className="pt-8" aria-labelledby="open-systems">
          <h2 id="open-systems" className="text-sm font-medium text-foreground">
            Your systems
          </h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {open.map(({ module: m }, i) => (
              <OpenCard key={m.key} module={m} index={i} />
            ))}
          </div>
        </section>
      )}

      {locked.length > 0 && (
        <section className="pt-8" aria-labelledby="locked-systems">
          <h2 id="locked-systems" className="text-sm font-medium text-foreground">
            Not available to you
          </h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {locked.map(({ module: m, access }, i) => (
              <LockedCard
                key={m.key}
                module={m}
                state={access.state as DenialState}
                index={i}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
