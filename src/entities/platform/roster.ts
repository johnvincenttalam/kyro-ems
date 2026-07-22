/**
 * The tenant's live roster — the seeded accounts as an admin has since edited
 * them, plus anyone they invited.
 *
 * Users & Roles used to hold all of this in `useState`, which made the page a
 * demo of a control rather than the control itself: the switches moved, the
 * toast fired, and the account they described still signed in with exactly the
 * grants the mock backend had hardcoded. Invited users vanished on reload. The
 * page and the session never met.
 *
 * This is the join. The page writes here; sign-in reads back. Keyed by email
 * (lower-cased) rather than by user id, because email is the only identifier the
 * two sides share — the mock backend mints its own `u_mock` id and knows nothing
 * of `USR-01`.
 *
 * Same singleton pub-sub shape as `entities/user` and `entities/company`, and
 * persisted to localStorage so an edit survives sign-out → sign-in, which is the
 * whole point: revoke Payroll from an account, sign in as it, and the system is
 * gone.
 *
 * A real backend deletes this file and stores all of it on the user row.
 */
import { useEffect, useState } from "react";
import type { ModuleKey } from "@/shared/config/modules";
import { platformUsers, seededGrantsFor } from "./data";
import type { PlatformUser } from "./model";

const STORAGE_KEY = "app_platform_roster";

interface RosterEdits {
  /** email (lower-cased) → the modules an admin granted that account. */
  grants: Record<string, ModuleKey[]>;
  /** Accounts invited since the seed. Seeded users are never duplicated here. */
  invited: PlatformUser[];
}

const EMPTY: RosterEdits = { grants: {}, invited: [] };

function isEdits(value: unknown): value is RosterEdits {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<RosterEdits>;
  if (typeof v.grants !== "object" || v.grants === null || Array.isArray(v.grants)) return false;
  if (!Array.isArray(v.invited)) return false;
  return Object.values(v.grants).every(
    (g) => Array.isArray(g) && g.every((k) => typeof k === "string"),
  );
}

function read(): RosterEdits {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      // A half-valid edit set is the same ambiguity as none: fall back to the
      // seed rather than patching it into something that might silently grant.
      if (isEdits(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return EMPTY;
}

let current: RosterEdits = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function persist(next: RosterEdits) {
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  notify();
}

function key(email: string): string {
  return email.trim().toLowerCase();
}

/** The roster as it stands: seeded accounts with any grant edits applied, then invitees. */
function buildRoster(edits: RosterEdits): PlatformUser[] {
  const seeded = platformUsers.map((u) => {
    const edited = edits.grants[key(u.email)];
    return edited ? { ...u, grantedModules: edited } : u;
  });
  const invited = edits.invited.map((u) => {
    const edited = edits.grants[key(u.email)];
    return edited ? { ...u, grantedModules: edited } : u;
  });
  return [...seeded, ...invited];
}

export function getRoster(): PlatformUser[] {
  return buildRoster(current);
}

/** Record what an admin granted an account. Takes effect at that account's next sign-in. */
export function setUserGrants(email: string, grants: ModuleKey[]): void {
  persist({ ...current, grants: { ...current.grants, [key(email)]: grants } });
}

/** Add an invited account to the roster. */
export function addInvitedUser(user: PlatformUser): void {
  persist({
    ...current,
    invited: [...current.invited, user],
    grants: { ...current.grants, [key(user.email)]: user.grantedModules },
  });
}

/**
 * The grants an account signs in with: the admin's edit if there is one, else
 * the seeded grants for that demo account, else `fallback` (whatever the backend
 * said) — an address nobody administers here keeps what it was given.
 */
export function grantsForEmail(email: string, fallback: ModuleKey[]): ModuleKey[] {
  return current.grants[key(email)] ?? seededGrantsFor(email) ?? fallback;
}

/** Subscribe to roster edits. */
export function useRoster(): PlatformUser[] {
  const [roster, setRoster] = useState(() => buildRoster(current));
  useEffect(() => {
    const update = () => setRoster(buildRoster(current));
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return roster;
}
