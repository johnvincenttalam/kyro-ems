import { useEffect, useState } from "react";

/**
 * Notification preferences.
 *
 * A singleton pub-sub store, same shape as `toast.ts` / `command-palette.ts` /
 * `entities/user` — see the pub-sub note in CLAUDE.md.
 *
 * HONESTY NOTE: there is no notifications backend. These toggles persist to
 * `localStorage` on this device and nothing reads them yet. They are a real,
 * working preference store — not a fake switch that resets on reload — but
 * flipping one does not currently cause or suppress any email. When a backend
 * lands, `savePrefs` is the single place to POST from.
 */
export interface NotificationPrefs {
  payrollRunReady: boolean;
  approvalRequests: boolean;
  lowStock: boolean;
  productUpdates: boolean;
}

export const NOTIFICATION_PREFS: {
  key: keyof NotificationPrefs;
  label: string;
  description: string;
}[] = [
  {
    key: "payrollRunReady",
    label: "Payroll run ready",
    description: "When a cutoff finishes computing and is waiting for approval.",
  },
  {
    key: "approvalRequests",
    label: "Approval requests",
    description: "When a document, leave request, or purchase request needs your sign-off.",
  },
  {
    key: "lowStock",
    label: "Low stock",
    description: "When an inventory item drops to or below its reorder level.",
  },
  {
    key: "productUpdates",
    label: "Product updates",
    description: "Occasional news about new systems and features. Not operational.",
  },
];

const STORAGE_KEY = "notification-prefs";

const DEFAULTS: NotificationPrefs = {
  payrollRunReady: true,
  approvalRequests: true,
  lowStock: true,
  productUpdates: false,
};

function read(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    // Spread over the defaults rather than trusting the blob: a key added to
    // NotificationPrefs after a user last saved would otherwise come back
    // `undefined` and render an uncontrolled switch.
    return { ...DEFAULTS, ...parsed };
  } catch {
    return { ...DEFAULTS };
  }
}

let prefs: NotificationPrefs = read();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function getPrefs(): NotificationPrefs {
  return prefs;
}

export function setPref(key: keyof NotificationPrefs, value: boolean) {
  prefs = { ...prefs, [key]: value };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Private mode / quota — keep the in-memory value so the UI stays honest
    // about what the user just clicked.
  }
  notify();
}

export function useNotificationPrefs(): NotificationPrefs {
  const [value, setValue] = useState(prefs);
  useEffect(() => {
    const listener = () => setValue(prefs);
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return value;
}
