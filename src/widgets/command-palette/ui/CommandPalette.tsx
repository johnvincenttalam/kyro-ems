import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowUpDown,
  Book,
  CornerDownLeft,
  LayoutGrid,
  LogOut,
  Moon,
  Search,
  Sparkles,
  Sun,
  SunMoon,
} from "lucide-react";
import {
  closePalette,
  modKey,
  togglePalette,
  usePaletteOpen,
} from "@/shared/lib/command-palette";
import { useTheme } from "@/shared/lib/theme";
import { clearToken } from "@/shared/lib/api";
import { clearCurrentUser, useCurrentUser } from "@/entities/user";
import { clearCurrentCompany, useCurrentCompany } from "@/entities/company";
import { getModuleAccess, isFeatureSubscribed } from "@/entities/subscription";
import { modulePath, modules } from "@/shared/config/modules";
import { settingsNavFor, settingsPath } from "@/shared/config/settings";
import { asRole } from "@/shared/config/roles";
import { cn } from "@/shared/lib/utils";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  description?: string;
  keywords?: string[];
  icon: React.ElementType;
  shortcut?: string[];
  perform: () => void;
  tone?: "default" | "destructive";
}

function fuzzyMatch(q: string, item: CommandItem): boolean {
  if (!q) return true;
  const query = q.toLowerCase();
  if (item.label.toLowerCase().includes(query)) return true;
  if (item.description?.toLowerCase().includes(query)) return true;
  if (item.keywords?.some((k) => k.toLowerCase().includes(query))) return true;
  return false;
}

function scoreMatch(q: string, item: CommandItem): number {
  if (!q) return 0;
  const query = q.toLowerCase();
  const label = item.label.toLowerCase();
  if (label === query) return 0;
  if (label.startsWith(query)) return 1;
  if (label.includes(query)) return 2;
  if (item.keywords?.some((k) => k.toLowerCase().startsWith(query))) return 3;
  return 4;
}

const GROUP_ORDER = ["Navigation", "Appearance", "Account"];

export function CommandPalette() {
  const open = usePaletteOpen();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const user = useCurrentUser();
  const company = useCurrentCompany();

  const close = () => closePalette();

  // Build commands. Navigation commands are derived from the module registry
  // (the same source the Sidebar reads) so this list can never drift into
  // dead flat routes as modules/pages change.
  const items = useMemo<CommandItem[]>(() => {
    const go = (path: string) => () => {
      navigate(path);
      close();
    };

    const navItems: CommandItem[] = [
      {
        id: "nav-switch-system",
        group: "Navigation",
        label: "Switch system",
        icon: LayoutGrid,
        keywords: ["modules", "systems", "home", "switch", "apps"],
        perform: go("/modules"),
      },
      // Only offer destinations the user can actually reach: the module must
      // be open (subscribed + granted) and the feature itself subscribed —
      // otherwise the command would just land on a denial page.
      ...modules.flatMap((m) => {
        if (getModuleAccess(user, company, m.key).state !== "open") return [];
        return m.nav
          .filter((item) => isFeatureSubscribed(company, item.feature))
          .map<CommandItem>((item) => ({
            id: `nav-${m.key}-${item.feature}`,
            group: "Navigation",
            label: `${m.name} · ${item.label}`,
            icon: item.icon,
            keywords: [m.name, m.key, item.label],
            perform: go(modulePath(m.key, item.path)),
          }));
      }),
      // Settings' sections, derived from its registry the same way the module
      // rows above are — so a section added to `settingsNav` becomes findable
      // here without anyone remembering to come back and add it. Filtered by
      // role: the palette must not offer a section that would only deny you,
      // and searching "users" shouldn't teach a Member that a roster exists.
      ...settingsNavFor(asRole(user.role)).map((item) => ({
        id: `nav-settings-${item.section}`,
        group: "Navigation",
        label: `Settings · ${item.label}`,
        icon: item.icon,
        keywords: ["settings", "account", item.label, item.section],
        perform: go(settingsPath(item.path)),
      })),
    ];

    const appearance: CommandItem[] = (
      [
        {
          id: "ap-light",
          group: "Appearance",
          label: "Switch to light theme",
          icon: Sun,
          keywords: ["theme", "mode"],
          perform: () => {
            setTheme("light");
            close();
          },
        },
        {
          id: "ap-dark",
          group: "Appearance",
          label: "Switch to dark theme",
          icon: Moon,
          keywords: ["theme", "mode", "night"],
          perform: () => {
            setTheme("dark");
            close();
          },
        },
        {
          id: "ap-system",
          group: "Appearance",
          label: "Match system theme",
          icon: SunMoon,
          keywords: ["theme", "auto", "default"],
          perform: () => {
            setTheme("system");
            close();
          },
        },
      ] as CommandItem[]
    ).filter((c) => {
      // Hide the current theme option
      if (c.id === "ap-light" && theme === "light") return false;
      if (c.id === "ap-dark" && theme === "dark") return false;
      if (c.id === "ap-system" && theme === "system") return false;
      return true;
    });

    const account: CommandItem[] = [
      {
        id: "ac-signout",
        group: "Account",
        label: "Sign out",
        icon: LogOut,
        tone: "destructive",
        perform: () => {
          clearToken();
          clearCurrentUser();
          clearCurrentCompany();
          window.location.assign("/sign-in");
        },
      },
    ];

    return [...navItems, ...appearance, ...account];
  }, [navigate, setTheme, theme, user, company]);

  // Global ⌘K / Ctrl+K shortcut to toggle
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        togglePalette();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !v && closePalette()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-foreground/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-label="Command palette"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            const input = document.getElementById("cmd-input") as HTMLInputElement | null;
            input?.focus();
          }}
          className={cn(
            "fixed left-1/2 top-[10vh] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-card shadow-elevated",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            "data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2",
          )}
        >
          <DialogPrimitive.Title className="sr-only">
            Command palette
          </DialogPrimitive.Title>

          {/* Radix unmounts Content when the palette closes, so PaletteBody's
              query and selection are born fresh on every open. That is why
              there is no "reset on open" effect here any more: the state is
              reset by construction rather than by a cascading setState. */}
          <PaletteBody items={items} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

// -----------------------------------------------------------------------------

/**
 * The palette's search box and result list, and the only owner of the query and
 * the highlighted row.
 *
 * This state used to live in `CommandPalette`, which stays mounted for the life
 * of the app — so it had to be reset with an effect every time the palette
 * opened, and the highlight had to be clamped with a second effect whenever the
 * results shrank. Both were `setState` inside `useEffect`, i.e. a render, then a
 * cascade, then another render.
 *
 * Here the state lives inside Radix's Content, which unmounts on close. Opening
 * the palette mounts this fresh: the query is empty and the highlight is 0
 * because the component is new, not because something reset it. The clamp is
 * derived during render instead of corrected after it.
 */
function PaletteBody({ items }: { items: CommandItem[] }) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const matched = items.filter((i) => fuzzyMatch(query, i));
    if (!query.trim()) return matched;
    return [...matched].sort((a, b) => scoreMatch(query, a) - scoreMatch(query, b));
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    filtered.forEach((item) => {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group)!.push(item);
    });
    return GROUP_ORDER.filter((g) => map.has(g)).map((g) => [g, map.get(g)!] as const);
  }, [filtered]);

  // Flat list in the order shown, so arrow keys match what the eye sees.
  const orderedItems = useMemo(
    () => grouped.flatMap(([, list]) => list),
    [grouped],
  );

  // Derived, not corrected. If the query shrinks the list out from under the
  // highlight, the highlight is 0 *this* render — rather than being wrong for
  // one render and then fixed by an effect.
  const activeIndex = activeIdx < orderedItems.length ? activeIdx : 0;

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (orderedItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((activeIndex + 1) % orderedItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((activeIndex - 1 + orderedItems.length) % orderedItems.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIdx(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIdx(orderedItems.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      orderedItems[activeIndex]?.perform();
    }
  }

  // Keep the highlighted row in view. This one IS a real effect: it reaches out
  // to the DOM to scroll, which is exactly what effects are for.
  useEffect(() => {
    const el = listRef.current?.querySelector(
      `[data-idx="${activeIndex}"]`,
    ) as HTMLElement | null;
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  return (
    <>
      {/* Search input */}
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          id="cmd-input"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={onInputKeyDown}
          placeholder="Type a command…"
          className="h-12 w-full border-0 bg-transparent text-[15px] font-medium outline-none placeholder:text-muted-foreground"
        />
        <kbd className="hidden shrink-0 items-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground sm:inline-flex">
          esc
        </kbd>
      </div>

      {/* Results */}
      <div
        ref={listRef}
        className="max-h-[60vh] overflow-y-auto scrollbar-thin p-2"
      >
        {orderedItems.length === 0 ? (
          <EmptyState query={query} />
        ) : (
          grouped.map(([groupName, list]) => (
            <div key={groupName} className="px-1 pb-2 last:pb-0">
              <p className="px-2 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {groupName}
              </p>
              <div className="flex flex-col">
                {list.map((item) => {
                  const idx = orderedItems.indexOf(item);
                  return (
                    <CommandRow
                      key={item.id}
                      item={item}
                      idx={idx}
                      active={idx === activeIndex}
                      onSelect={() => setActiveIdx(idx)}
                      onPerform={() => item.perform()}
                    />
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer hints */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-2.5 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Hint icon={<ArrowUpDown className="h-3 w-3" />} label="navigate" />
          <Hint icon={<CornerDownLeft className="h-3 w-3" />} label="select" />
          <Hint label="esc" kbd>close</Hint>
        </div>
        <span className="inline-flex items-center gap-1.5 text-muted-foreground/80">
          <Sparkles className="h-3 w-3 text-primary" />
          <span>
            <span className="font-mono font-semibold text-foreground">
              {modKey}
            </span>
            <span className="mx-1">+</span>
            <span className="font-mono font-semibold text-foreground">K</span>{" "}
            toggles
          </span>
        </span>
      </div>
    </>
  );
}

// -----------------------------------------------------------------------------

function CommandRow({
  item,
  idx,
  active,
  onSelect,
  onPerform,
}: {
  item: CommandItem;
  idx: number;
  active: boolean;
  onSelect: () => void;
  onPerform: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      data-idx={idx}
      role="option"
      aria-selected={active}
      onMouseMove={onSelect}
      onClick={onPerform}
      className={cn(
        "group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
        active
          ? "bg-accent text-accent-foreground"
          : "text-foreground hover:bg-muted/60",
      )}
    >
      <span
        className={cn(
          "grid h-7 w-7 shrink-0 place-items-center rounded-md transition-colors",
          active
            ? "bg-card text-primary shadow-soft"
            : item.tone === "destructive"
              ? "bg-absent-muted text-absent-ink"
              : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block truncate text-sm font-medium",
            item.tone === "destructive" && !active && "text-absent-ink",
          )}
        >
          {item.label}
        </span>
        {item.description ? (
          <span className="block truncate text-[11px] text-muted-foreground">
            {item.description}
          </span>
        ) : null}
      </span>
      {item.shortcut ? (
        <span className="flex shrink-0 items-center gap-1">
          {item.shortcut.map((k) => (
            <kbd
              key={k}
              className={cn(
                "rounded border bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold transition-colors",
                active
                  ? "border-primary/30 text-primary"
                  : "border-border text-muted-foreground",
              )}
            >
              {k}
            </kbd>
          ))}
        </span>
      ) : (
        <CornerDownLeft
          className={cn(
            "h-3.5 w-3.5 shrink-0 transition-opacity",
            active ? "text-primary opacity-100" : "opacity-0",
          )}
          aria-hidden
        />
      )}
    </button>
  );
}

function Hint({
  icon,
  label,
  kbd,
  children,
}: {
  icon?: React.ReactNode;
  label?: string;
  kbd?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {kbd ? (
        <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold">
          {label}
        </kbd>
      ) : (
        icon ?? null
      )}
      <span>{children ?? label}</span>
    </span>
  );
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="grid h-10 w-10 place-items-center rounded-full bg-muted text-muted-foreground">
        <Book className="h-4 w-4" />
      </div>
      <p className="font-display text-sm font-semibold">
        Nothing matches “{query}”
      </p>
      <p className="max-w-xs text-xs text-muted-foreground">
        Try a command like <span className="mx-1 font-mono">settings</span> or
        <span className="ml-1 font-mono">theme</span>.
      </p>
    </div>
  );
}
