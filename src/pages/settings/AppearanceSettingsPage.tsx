import { Moon, Sun, SunMoon } from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { Card, CardContent } from "@/shared/ui/card";
import { useTheme, type Theme } from "@/shared/lib/theme";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { cn } from "@/shared/lib/utils";

export default function AppearanceSettingsPage() {
  useDocumentTitle("Appearance · Settings");

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Appearance"
        description="Choose how the app looks. System follows your device setting."
      />

      <div className="max-w-2xl">
        <Card>
          <CardContent className="py-5">
            <ThemePicker />
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Saved to this device. Signing in elsewhere uses that device's own
              setting.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const options: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: SunMoon },
  ];

  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme">
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(opt.value)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-lg border px-3 py-4 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
              // The selected card is never colour-only: it takes the foreground
              // border AND a filled surface AND full-contrast text.
              active
                ? "border-foreground bg-muted text-foreground"
                : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground",
            )}
          >
            <Icon className="h-5 w-5" aria-hidden />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
