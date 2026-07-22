/**
 * The signed-in user.
 *
 * A tiny pub-sub store (the app's standard cross-route state pattern — see
 * CLAUDE.md). The account is persisted to localStorage at sign-in so it
 * survives reloads, and any component can read it live via `useCurrentUser()`.
 */
import { useEffect, useState } from "react";
import type { AuthUser } from "@/shared/lib/api";

const STORAGE_KEY = "app_current_user";

/** Placeholder shown before a real session is wired in (demo/dev convenience). */
const PLACEHOLDER: AuthUser = {
  id: "demo",
  name: "Demo User",
  email: "demo@example.com",
  role: "Member",
  companyId: "",
  grantedModules: [],
};

function read(): AuthUser {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...PLACEHOLDER, ...(JSON.parse(raw) as Partial<AuthUser>) };
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return PLACEHOLDER;
}

let current: AuthUser = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

/** Snapshot of the current user (never null — falls back to the placeholder). */
export function getCurrentUser(): AuthUser {
  return current;
}

/** Persist the signed-in account and notify subscribers. */
export function setCurrentUser(user: AuthUser): void {
  current = user;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } catch {
    /* ignore */
  }
  notify();
}

/** Drop the stored account (used on sign-out). */
export function clearCurrentUser(): void {
  current = PLACEHOLDER;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  notify();
}

/** Subscribe a component to user changes. Re-renders on sign-in / sign-out. */
export function useCurrentUser(): AuthUser {
  const [user, setUser] = useState(current);
  useEffect(() => {
    const update = () => setUser(current);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return user;
}
