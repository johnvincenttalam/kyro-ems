import {
  Bell,
  Building2,
  CreditCard,
  Palette,
  ScrollText,
  ShieldCheck,
  UserCircle,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { hasRoleAtLeast, type Role } from "./roles";

/**
 * Settings is a *pseudo-module*, not a module.
 *
 * It gets the same sidebar treatment as a module workspace — its own nav
 * projected into the left column — but it is deliberately NOT a `ModuleDef` in
 * `shared/config/modules.ts`, and that is not an oversight:
 *
 *   - Modules are subscription-gated. Settings must never be. A user granted
 *     zero modules still has to be able to change their own password, so
 *     putting Settings behind `getModuleAccess` would lock people out of their
 *     own account.
 *   - `ModuleKey` feeds three total `Record`s (feature-pages, moduleDashboards,
 *     reportsContentByModule). Adding `settings` there would force it to grow a
 *     dashboard and a reports page it has no business having, purely to satisfy
 *     the compiler.
 *
 * So it is its own small registry with the same shape. The sidebar, the router,
 * and `settings-pages.tsx` all derive from this list — none of them hardcodes
 * a section.
 */
export type SettingsSection =
  | "profile"
  | "appearance"
  | "notifications"
  | "company"
  | "billing"
  | "users"
  | "audit"
  | "security";

export interface SettingsNavItem {
  section: SettingsSection;
  /** URL segment under `/settings`. */
  path: string;
  label: string;
  icon: LucideIcon;
  /**
   * The least privileged role that may open this section. Omitted = everyone,
   * which is the correct default for the sections that administer *your own*
   * account (profile, appearance, notifications, security) — those must never
   * be gated, or a Member could not change their own password.
   */
  minRole?: Role;
}

export const settingsNav: SettingsNavItem[] = [
  { section: "profile", path: "profile", label: "Profile", icon: UserCircle },
  { section: "appearance", path: "appearance", label: "Appearance", icon: Palette },
  { section: "notifications", path: "notifications", label: "Notifications", icon: Bell },
  { section: "company", path: "company", label: "Company", icon: Building2 },
  // The tenant's own paperwork. Reading the roster tells you who works here and
  // what they can reach; writing it hands out access. Both are administration,
  // not self-service — so an HR officer (Manager) sees neither, and only the
  // Owner touches the money.
  { section: "billing", path: "billing", label: "Billing & Subscription", icon: CreditCard, minRole: "Owner" },
  { section: "users", path: "users", label: "Users & Roles", icon: UsersRound, minRole: "Admin" },
  { section: "audit", path: "audit", label: "Audit Log", icon: ScrollText, minRole: "Admin" },
  { section: "security", path: "security", label: "Security", icon: ShieldCheck },
];

/** The sections a role may open — what the sidebar and command palette list. */
export function settingsNavFor(role: Role): SettingsNavItem[] {
  return settingsNav.filter((item) => canOpenSettings(role, item));
}

export function canOpenSettings(role: Role, item: SettingsNavItem): boolean {
  return item.minRole === undefined || hasRoleAtLeast(role, item.minRole);
}

/** Where bare `/settings` lands. Every existing link to `/settings` still works. */
export const SETTINGS_DEFAULT_PATH = "profile";

export function settingsPath(path: string): string {
  return `/settings/${path}`;
}

/** True on `/settings` and any section beneath it. */
export function isSettingsPath(pathname: string): boolean {
  return pathname === "/settings" || pathname.startsWith("/settings/");
}
