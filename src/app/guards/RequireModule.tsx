import type { ReactElement } from "react";
import type { ModuleDef } from "@/shared/config/modules";
import { useCurrentUser } from "@/entities/user";
import { useCurrentCompany } from "@/entities/company";
import { getModuleAccess } from "@/entities/subscription";
import { NotSubscribedPage } from "@/pages/NotSubscribedPage";
import { NoAccessPage } from "@/pages/NoAccessPage";

/**
 * Gates a module workspace. Denials render in place at the requested URL rather
 * than redirecting — a redirect would make a permission problem look like a
 * broken link.
 *
 * Takes `module` as a prop rather than reading `useParams()`: routes are
 * generated one-per-module (static `m/payroll`, `m/hr`, …), so there is no
 * `:moduleKey` param, and an unknown key never reaches this guard at all — it
 * falls through to the router's `*` not-found instead.
 */
export function RequireModule({
  module,
  children,
}: {
  module: ModuleDef;
  children: ReactElement;
}) {
  const user = useCurrentUser();
  const company = useCurrentCompany();

  const access = getModuleAccess(user, company, module.key);
  if (access.state === "not-subscribed") {
    return <NotSubscribedPage moduleName={module.name} />;
  }
  if (access.state === "no-access") {
    return <NoAccessPage moduleName={module.name} />;
  }

  return children;
}
