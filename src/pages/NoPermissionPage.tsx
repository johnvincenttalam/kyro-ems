import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/EmptyState";
import { SETTINGS_DEFAULT_PATH, settingsPath } from "@/shared/config/settings";
import type { Role } from "@/shared/config/roles";

interface NoPermissionPageProps {
  /** What they tried to open, e.g. "Users & Roles". */
  section: string;
  /** The least privileged role that may open it. */
  minRole: Role;
}

/**
 * The role-gate denial — the third denial state, alongside `not-subscribed`
 * (the company never bought it) and `no-access` (nobody granted it to you).
 * This one is neither: the section exists and the company has it, but
 * administering the account is not this person's job.
 *
 * Rendered in place at the requested URL, never redirected to — same rule as
 * the other two, so a permission problem doesn't masquerade as a broken link.
 */
export function NoPermissionPage({ section, minRole }: NoPermissionPageProps) {
  return (
    <EmptyState
      icon={Lock}
      title={`${section} is for ${minRole}s`}
      description={`Your role doesn't include account administration. Ask an ${minRole === "Owner" ? "Owner" : "Admin or Owner"} if you need to change this.`}
      action={
        <Button asChild variant="outline">
          <Link to={settingsPath(SETTINGS_DEFAULT_PATH)}>Back to your settings</Link>
        </Button>
      }
    />
  );
}
