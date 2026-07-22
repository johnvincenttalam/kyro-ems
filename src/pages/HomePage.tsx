import { Link } from "react-router-dom";
import {
  ArrowRight,
  Boxes,
  KeyRound,
  Palette,
  Settings,
  Sparkles,
} from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { buttonVariants } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { useCurrentUser } from "@/entities/user";
import { useDocumentTitle } from "@/shared/lib/use-document-title";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

const STARTERS = [
  {
    icon: KeyRound,
    title: "Authentication",
    body: "Sign-in, registration, and password reset are wired to a token-based API client. Point it at your backend and go.",
  },
  {
    icon: Palette,
    title: "Theming",
    body: "Light, dark, and system themes via HSL CSS-variable tokens. Switch from the header or the command palette (⌘K).",
  },
  {
    icon: Boxes,
    title: "Design system",
    body: "A full set of shadcn-style primitives — buttons, cards, dialogs, inputs, toasts — ready to compose into pages.",
  },
];

export default function HomePage() {
  useDocumentTitle("Home");
  const user = useCurrentUser();
  const firstName = user.name.split(" ")[0] || "there";

  return (
    <>
      <PageHero
        eyebrow={greeting()}
        title={`Welcome, ${firstName}.`}
        description="This is your starting point. The shell, auth, and design system are in place — build your first feature from here."
        aside={
          <Link
            to="/settings"
            className={buttonVariants({ size: "lg" })}
          >
            <Settings className="h-4 w-4" />
            Open settings
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STARTERS.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title}>
              <CardHeader>
                <div className="mb-1 grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>{item.body}</CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </div>

      <Card className="mt-4 border-dashed">
        <CardContent className="flex flex-col items-start gap-3 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-base font-semibold">
                Build your first page
              </p>
              <p className="mt-0.5 max-w-md text-sm text-muted-foreground">
                Add a page in{" "}
                <span className="font-mono text-xs">src/pages</span>, route it in{" "}
                <span className="font-mono text-xs">app/App.tsx</span>, and link
                it from the sidebar. See CLAUDE.md for the full checklist.
              </p>
            </div>
          </div>
          <Link
            to="/settings"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Explore settings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardContent>
      </Card>
    </>
  );
}
