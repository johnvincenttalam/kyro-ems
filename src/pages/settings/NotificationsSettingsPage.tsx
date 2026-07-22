import { PageHero } from "@/shared/ui/PageHero";
import { Card, CardContent } from "@/shared/ui/card";
import { Switch } from "@/shared/ui/switch";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  NOTIFICATION_PREFS,
  setPref,
  useNotificationPrefs,
} from "@/shared/lib/notification-prefs";

export default function NotificationsSettingsPage() {
  useDocumentTitle("Notifications · Settings");
  const prefs = useNotificationPrefs();

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Notifications"
        description="Choose what you want to be told about."
      />

      <div className="max-w-2xl">
        <Card>
          <CardContent className="divide-y divide-border py-0">
            {NOTIFICATION_PREFS.map((pref) => (
              <div
                key={pref.key}
                className="flex items-start justify-between gap-6 py-4"
              >
                <div className="min-w-0">
                  <label
                    htmlFor={`notif-${pref.key}`}
                    className="text-sm font-medium text-foreground"
                  >
                    {pref.label}
                  </label>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {pref.description}
                  </p>
                </div>
                <Switch
                  id={`notif-${pref.key}`}
                  checked={prefs[pref.key]}
                  onCheckedChange={(v) => setPref(pref.key, v)}
                  aria-label={pref.label}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Don't let the UI imply a capability the product doesn't have yet.
            A switch that looks live but sends nothing is worse than one that
            says so. */}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Delivery isn't wired up yet — these preferences are saved to this
          device and will apply once notification sending goes live.
        </p>
      </div>
    </>
  );
}
