/**
 * Thin fetch wrapper for the app's backend API.
 *
 * The base URL defaults to `/api`, which the Vite dev server proxies to the
 * real API host (see `vite.config.ts`). Override it with the
 * `VITE_API_BASE_URL` env var for other environments.
 *
 * Every request is time-boxed; a timeout, network error, or non-OK response
 * resolves to `null` so callers can handle failure uniformly.
 */
import type { ApiEnvelope, Company } from "./types";
import type { ModuleKey } from "@/shared/config/modules";
import type { Role } from "@/shared/config/roles";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "/api";

/** Per-request timeout, ms. Kept short so the UI never stalls on a dead API. */
const REQUEST_TIMEOUT = 8000;

// ---------------------------------------------------------------------------
// Auth token — persisted in localStorage so the session survives reloads.
// ---------------------------------------------------------------------------

const TOKEN_KEY = "app_auth_token";

/** The stored token for the signed-in user, or `null` when signed out. */
export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable — ignore */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable — ignore */
  }
}

/** Base request headers, with the bearer token attached when signed in. */
function authHeaders(extra: Record<string, string>): Record<string, string> {
  const token = getToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra;
}

// ---------------------------------------------------------------------------
// Unauthorized handling — when the API rejects our token, force a sign-out
// instead of leaving the UI in a stale signed-in state.
// ---------------------------------------------------------------------------

/** True once we've kicked off a redirect, so parallel 401s don't stack. */
let unauthorizedHandled = false;

/**
 * Path suffixes whose 401s should NOT auto-logout — the auth endpoints, where
 * a 401 means "bad credentials" and the form handles it.
 */
const UNAUTHORIZED_SKIP = ["/login", "/register", "/forgot-password"];

function shouldHandleUnauthorized(path: string): boolean {
  if (UNAUTHORIZED_SKIP.some((p) => path.endsWith(p))) return false;
  // No token means we were never signed in — likely already on /sign-in.
  if (!getToken()) return false;
  return true;
}

function handleUnauthorized(): void {
  if (unauthorizedHandled) return;
  unauthorizedHandled = true;
  clearToken();
  // Dynamic import keeps the toast module out of this file's top-level graph
  // (client.ts can be imported from non-React contexts).
  void import("@/shared/lib/toast").then(({ toast }) => {
    toast.warning({
      title: "Signed out",
      description: "Your session expired. Please sign in again.",
    });
  });
  // Use replace so the back button doesn't return to the now-unauthorized page.
  window.location.replace("/sign-in");
}

/**
 * GET `{API_BASE_URL}{path}` and return the unwrapped `data` payload, or
 * `null` if the request fails for any reason (offline, timeout, 4xx/5xx,
 * malformed JSON, `success: false`).
 */
export async function apiGet<T>(
  path: string,
  params?: Record<string, string | undefined>,
): Promise<T | null> {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value != null && value !== "") url.searchParams.set(key, value);
    }
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: authHeaders({ Accept: "application/json" }),
    });
    if (res.status === 401 && shouldHandleUnauthorized(path)) {
      handleUnauthorized();
      return null;
    }
    if (!res.ok) return null;
    const body = (await res.json()) as ApiEnvelope<T>;
    if (!body || body.success === false) return null;
    return body.data ?? null;
  } catch {
    // Offline, aborted, CORS, or invalid JSON.
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * POST a JSON `body` to `{API_BASE_URL}{path}` and return the unwrapped `data`
 * payload, or `null` if the request fails for any reason. Callers treat `null`
 * as "the write did not reach the server".
 */
export async function apiPost<T>(
  path: string,
  body: unknown,
): Promise<T | null> {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const res = await fetch(url.toString(), {
      method: "POST",
      signal: controller.signal,
      headers: authHeaders({
        "Content-Type": "application/json",
        Accept: "application/json",
      }),
      body: JSON.stringify(body),
    });
    if (res.status === 401 && shouldHandleUnauthorized(path)) {
      handleUnauthorized();
      return null;
    }
    if (!res.ok) return null;
    const payload = (await res.json()) as ApiEnvelope<T>;
    if (!payload || payload.success === false) return null;
    return payload.data ?? null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

/** The signed-in account returned by a successful login or registration. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  /** Gate on the account itself — what they may administer. See `shared/config/roles`. */
  role: Role;
  companyId: string;
  /** Modules the admin granted this user. Gated further by the company's subscription. */
  grantedModules: ModuleKey[];
}

export interface UserSession {
  token: string;
  user: AuthUser;
  company: Company;
}

/**
 * Authenticate a user against `POST /login`. On success the token is stored
 * (so it rides on every later request) and the session is returned. Returns
 * `null` on bad credentials, a server error, or an unreachable API.
 */
export async function loginUser(
  email: string,
  password: string,
): Promise<UserSession | null> {
  const session = await apiPost<UserSession>("/login", { email, password });
  if (session?.token) setToken(session.token);
  return session;
}

/**
 * Create an account against `POST /register`. On success the token is stored
 * and the session returned (auto sign-in). Returns `null` on failure.
 */
export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<UserSession | null> {
  const session = await apiPost<UserSession>("/register", input);
  if (session?.token) setToken(session.token);
  return session;
}

/**
 * Kick off a password-reset email against `POST /forgot-password`. Resolves to
 * `true` when the request was accepted. Intentionally does not reveal whether
 * the email exists.
 */
export async function requestPasswordReset(email: string): Promise<boolean> {
  const res = await apiPost<{ sent: boolean }>("/forgot-password", { email });
  return res != null;
}
