import { NavLink, useLocation } from "react-router-dom";
import { Lock, LayoutGrid, Settings, ShieldCheck } from "lucide-react";
import { getModule, modulePath, moduleKeyFromPath } from "@/shared/config/modules";
import {
  isSettingsPath,
  settingsNavFor,
  settingsPath,
} from "@/shared/config/settings";
import { asRole } from "@/shared/config/roles";
import { useCurrentCompany } from "@/entities/company";
import { useCurrentUser } from "@/entities/user";
import { isFeatureSubscribed } from "@/entities/subscription";
import { cn } from "@/shared/lib/utils";

/**
 * Shared NavLink styling — primary nav rows and the Settings footer link.
 *
 * The active row is a quiet grey fill with full-contrast text, plus a rail in
 * the module's hue pinned to its left edge. It used to be a saturated filled
 * pill in the module colour, which made the sidebar the brightest object on
 * screen — the nav shouted while the payroll register whispered. It still never
 * leans on colour alone: the fill, the text contrast, and the icon all change.
 */
function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    "group relative flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
    "text-muted-foreground hover:bg-muted hover:text-foreground",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
    isActive && [
      "bg-muted text-foreground",
      // The hue rail — a 3px tab on the row's left edge.
      "before:absolute before:left-0 before:top-1/2 before:h-4 before:w-[3px] before:-translate-y-1/2 before:rounded-r-full",
      "before:bg-hue",
      // …and the icon picks the hue up, so the row is never colour-only.
      "[&_svg]:text-hue",
    ],
  );
}

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { pathname } = useLocation();
  const company = useCurrentCompany();
  const user = useCurrentUser();
  const moduleKey = moduleKeyFromPath(pathname);
  const module = moduleKey ? getModule(moduleKey) : undefined;
  // Settings gets the same treatment as a module workspace: its own nav,
  // projected into this column. Without it the sidebar on /settings was a
  // 256px column holding two links.
  const inSettings = isSettingsPath(pathname);

  return (
    <aside
      className="flex h-full w-full flex-col bg-card lg:border-r lg:border-border"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      {/* Brand — swap this lockup for your own logo. */}
      <div className="flex flex-col gap-2.5 px-5 pb-3 pt-5">
        <NavLink
          to="/modules"
          onClick={onNavigate}
          className="inline-flex items-center gap-2.5 self-start rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-soft">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-foreground">
            EMS
          </span>
        </NavLink>
        {/* The active system, as a neutral chip with a hue-carrying glyph —
            the label is information, so it reads in full contrast; the colour
            is identity, so it rides the icon only. */}
        {module && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-1 text-[11px] font-medium text-foreground">
            <module.icon
              className="h-3.5 w-3.5 text-hue"
              strokeWidth={2.2}
              aria-hidden
            />
            {module.name}
          </span>
        )}
        {/* Same chip, so "where am I" is answered in the same place and shape
            whether you're in a system or in your account. Settings publishes no
            module hue, so the glyph falls back to the brand navy — which is the
            correct signal: you are not inside any system right now. */}
        {inSettings && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-1 text-[11px] font-medium text-foreground">
            <Settings className="h-3.5 w-3.5 text-hue" strokeWidth={2.2} aria-hidden />
            Settings
          </span>
        )}
      </div>

      {/* Primary nav — a projection of whatever you're inside: the active
          module's nav, or Settings' own sections. Both are registry-derived. */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 pt-1 scrollbar-thin">
        <ul className="flex flex-col gap-1 pt-2">
          {/* Only the sections this role may open. A module nav item the
              company hasn't bought still renders here (locked, as an upsell —
              buying it is one click away); a settings section your role can't
              administer does not, because there is nothing to sell and nothing
              you can do about it. The route is guarded independently by
              `RequireRole` — hiding a row is presentation, not a gate. */}
          {inSettings &&
            settingsNavFor(asRole(user.role)).map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.section}>
                  <NavLink
                    to={settingsPath(item.path)}
                    onClick={onNavigate}
                    className={navLinkClass}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
                    <span className="flex-1">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}

          {module?.nav.map((item) => {
            const Icon = item.icon;
            const locked = !isFeatureSubscribed(company, item.feature);

            if (locked) {
              return (
                <li key={item.feature}>
                  <span
                    aria-disabled
                    title="Not included in your plan"
                    className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground/60"
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  </span>
                </li>
              );
            }

            return (
              <li key={item.feature}>
                <NavLink
                  to={modulePath(module.key, item.path)}
                  onClick={onNavigate}
                  className={navLinkClass}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
                  <span className="flex-1">{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer — Switch system + Settings pinned to the bottom.

          Settings drops out of the footer once you're inside it: the chip above
          already says where you are and the sections are listed in the nav, so a
          row pointing at the page you're standing on is noise — and it would
          light up a second active rail alongside the real one. */}
      <div className="space-y-1 border-t border-border px-3 py-3">
        <NavLink to="/modules" onClick={onNavigate} className={navLinkClass}>
          <LayoutGrid className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
          <span className="flex-1">Switch system</span>
        </NavLink>
        {!inSettings && (
          <NavLink to="/settings" onClick={onNavigate} className={navLinkClass}>
            <Settings className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />
            <span className="flex-1">Settings</span>
          </NavLink>
        )}
      </div>
    </aside>
  );
}
