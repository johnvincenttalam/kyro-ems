import type { ReactElement } from "react";
import { useCurrentUser } from "@/entities/user";
import { asRole, hasRoleAtLeast, type Role } from "@/shared/config/roles";
import { NoPermissionPage } from "@/pages/NoPermissionPage";

interface RequireRoleProps {
  /** The least privileged role allowed through. */
  minRole: Role;
  /** What's behind the gate, for the denial copy. */
  section: string;
  children: ReactElement;
}

/**
 * Gates a settings section on the signed-in account's role.
 *
 * Hiding the nav row is presentation, not a gate — `/settings/users` typed into
 * the address bar has to be denied too, which is what this is for. Same
 * contract as `RequireModule`/`RequireFeature`: render the denial in place at
 * the requested URL, never redirect.
 *
 * `asRole` narrows before comparing, so a role that came back malformed from
 * the wire or out of localStorage lands on `Member` — the least privileged —
 * rather than sailing through an unchecked string comparison.
 */
export function RequireRole({ minRole, section, children }: RequireRoleProps) {
  const user = useCurrentUser();
  if (!hasRoleAtLeast(asRole(user.role), minRole)) {
    return <NoPermissionPage section={section} minRole={minRole} />;
  }
  return children;
}
