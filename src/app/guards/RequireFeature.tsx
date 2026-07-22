import type { ReactElement } from "react";
import type { FeatureKey, ModuleDef } from "@/shared/config/modules";
import { useCurrentCompany } from "@/entities/company";
import { isFeatureSubscribed } from "@/entities/subscription";
import { NotSubscribedPage } from "@/pages/NotSubscribedPage";

/**
 * Gates a single nav item inside an already-open module. Composed with
 * `RequireModule` rather than replacing it — a module can be `"open"` while
 * one of its features is still outside the company's plan, and that's a
 * distinct gate from the module-level one.
 *
 * Denies in place at the requested URL, same as `RequireModule` — no
 * redirect, so a permission problem doesn't masquerade as a broken link.
 */
export function RequireFeature({
  module,
  feature,
  children,
}: {
  module: ModuleDef;
  feature: FeatureKey;
  children: ReactElement;
}) {
  const company = useCurrentCompany();
  if (!isFeatureSubscribed(company, feature)) {
    const item = module.nav.find((n) => n.feature === feature);
    return <NotSubscribedPage moduleName={item?.label ?? module.name} />;
  }
  return children;
}
