/**
 * The four account roles — the *other* axis of access, orthogonal to module
 * grants.
 *
 * A grant answers "which systems may this person open"; a role answers "what
 * may they do to the account itself". They are independent: an Owner granted
 * zero modules still administers billing, and a Member granted all five still
 * cannot invite anyone.
 *
 * This lives in `shared/` rather than `entities/platform` because the layers
 * that must *enforce* it — the settings registry, the sidebar, the router
 * guard — all sit below `entities/` and may not import upward. `entities/platform`
 * re-exports it so domain code keeps one import path.
 */
export type Role = "Owner" | "Admin" | "Manager" | "Member";

/** Most privileged first — the order the role reference card reads in. */
export const ROLES: Role[] = ["Owner", "Admin", "Manager", "Member"];

/** Higher rank = more privilege. Compared, never displayed. */
const ROLE_RANK: Record<Role, number> = {
  Owner: 4,
  Admin: 3,
  Manager: 2,
  Member: 1,
};

/** True when `role` is `min` or above — e.g. an Owner satisfies `"Admin"`. */
export function hasRoleAtLeast(role: Role, min: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[min];
}

/**
 * Narrow an untrusted string (a `role` off the wire, or out of localStorage)
 * to a `Role`. An unrecognised value falls back to the *least* privileged role,
 * never the most: an unreadable role must deny, not grant.
 */
export function asRole(value: unknown): Role {
  return ROLES.includes(value as Role) ? (value as Role) : "Member";
}
