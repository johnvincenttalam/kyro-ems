/**
 * API surface for the app.
 *
 * A thin fetch wrapper (`apiGet` / `apiPost`) plus token-based auth helpers.
 * There is no startup data prefetch in the base template — fetch what each
 * page needs, where it needs it. Add cross-route caches as the app grows.
 */
export * from "./types";
export {
  API_BASE_URL,
  apiGet,
  apiPost,
  loginUser,
  registerUser,
  requestPasswordReset,
  getToken,
  setToken,
  clearToken,
} from "./client";
export type { AuthUser, UserSession } from "./client";
