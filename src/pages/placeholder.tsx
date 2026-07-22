import { PageHero } from "@/shared/ui/PageHero";
import { Card, CardContent } from "@/shared/ui/card";
import { Construction } from "lucide-react";

interface PlaceholderPageProps {
  title: string;
  description: string;
  eyebrow?: string;
}

export function PlaceholderPage({ title, description, eyebrow }: PlaceholderPageProps) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} description={description} />
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
            <Construction className="h-5 w-5" />
          </div>
          <p className="font-display text-base font-medium">Nothing here yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            The layout shell is ready — build this page out when you&apos;re
            ready, or check the URL.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
