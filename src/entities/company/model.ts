/**
 * The signed-in user's company (tenant) — the thing that holds subscriptions.
 *
 * Same pub-sub store pattern as `entities/user`. Unlike the user store this one
 * has NO placeholder fallback: a missing company must deny access, not grant it.
 */
import { useEffect, useState } from "react";
import type { Company } from "@/shared/lib/api";

export type { Company };

const STORAGE_KEY = "app_current_company";

function isCompany(value: unknown): value is Company {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<Company>;
  return (
    Array.isArray(candidate.subscribedModules) && Array.isArray(candidate.subscribedFeatures)
  );
}

function read(): Company | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      // A half-valid company is the same ambiguity as no company: deny, don't patch it up.
      if (isCompany(parsed)) return parsed;
    }
  } catch {
    /* ignore malformed / unavailable storage */
  }
  return null;
}

let current: Company | null = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function getCurrentCompany(): Company | null {
  return current;
}

export function setCurrentCompany(company: Company): void {
  // TS types are erased at runtime — `company` may really be untrusted network JSON,
  // so route it through the same shape guard `read()` uses. Never trust-and-store.
  if (!isCompany(company)) {
    clearCurrentCompany();
    return;
  }
  current = company;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(company));
  } catch {
    /* ignore */
  }
  notify();
}

export function clearCurrentCompany(): void {
  current = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  notify();
}

export function useCurrentCompany(): Company | null {
  const [company, setCompany] = useState(current);
  useEffect(() => {
    const update = () => setCompany(current);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  return company;
}
