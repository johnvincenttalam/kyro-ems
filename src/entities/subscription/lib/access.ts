import type { Company } from "@/entities/company";
import type { AuthUser } from "@/shared/lib/api";
import type { FeatureKey, ModuleKey } from "@/shared/config/modules";

export type ModuleAccess =
  | { state: "open" }
  | { state: "not-subscribed" }
  | { state: "no-access" };

/**
 * Two independent gates: the company must have bought the module, and the admin
 * must have granted it to this user.
 *
 * When both fail, `not-subscribed` wins — the company-level fact is the upstream
 * blocker, and telling a user to contact their admin is useless when the admin
 * cannot grant a module the company never bought.
 */
export function getModuleAccess(
  user: AuthUser,
  company: Company | null,
  key: ModuleKey,
): ModuleAccess {
  if (!Array.isArray(company?.subscribedModules) || !company.subscribedModules.includes(key)) {
    return { state: "not-subscribed" };
  }
  if (!user.grantedModules.includes(key)) return { state: "no-access" };
  return { state: "open" };
}

export function isFeatureSubscribed(
  company: Company | null,
  feature: FeatureKey,
): boolean {
  if (!Array.isArray(company?.subscribedFeatures)) return false;
  return company.subscribedFeatures.includes(feature);
}
