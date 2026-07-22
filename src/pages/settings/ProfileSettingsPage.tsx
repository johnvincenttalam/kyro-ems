import { Mail, Shield, User } from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { Card, CardContent } from "@/shared/ui/card";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
import { useCurrentUser } from "@/entities/user";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { initials } from "@/shared/lib/utils";

export default function ProfileSettingsPage() {
  useDocumentTitle("Profile · Settings");
  const user = useCurrentUser();

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Profile"
        description="How you appear across every system you can open."
      />

      <div className="max-w-2xl">
        <Card>
          <CardContent className="flex items-center gap-4 py-5">
            <InitialsAvatar initials={initials(user.name)} hue={224} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {user.email}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardContent className="divide-y divide-border py-0">
            <Row icon={User} label="Name" value={user.name} />
            <Row icon={Mail} label="Email" value={user.email} />
            <Row icon={Shield} label="Role" value={user.role} />
          </CardContent>
        </Card>

        {/* Said plainly rather than shown as disabled inputs. A greyed-out form
            invites the user to try to type in it and discover nothing happens;
            a sentence tells them where the change actually gets made. */}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Your name, email, and role are managed by your administrator. Contact
          them to have any of these changed.
        </p>
      </div>
    </>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="w-24 shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
        {value || "—"}
      </span>
    </div>
  );
}
