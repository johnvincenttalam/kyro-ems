/**
 * Wire types for the app's backend API.
 *
 * Base URL: `/api` (proxied to the API server in dev — see `vite.config.ts`).
 * Add your domain response shapes here as you build features.
 */
import type { FeatureKey, ModuleKey } from "@/shared/config/modules";

/** Every endpoint wraps its payload in `{ success, data }`. */
export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  /** Optional human-readable message — surfaced on errors. */
  message?: string;
}

/** The tenant that holds subscriptions. Returned by login alongside the user. */
export interface Company {
  id: string;
  name: string;
  /** Systems the company bought. */
  subscribedModules: ModuleKey[];
  /** Sub-modules the company bought, namespaced (`payroll.runs`). */
  subscribedFeatures: FeatureKey[];
}
