import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/EmptyState";

interface NotSubscribedPageProps {
  moduleName: string;
}

export function NotSubscribedPage({ moduleName }: NotSubscribedPageProps) {
  return (
    <EmptyState
      icon={Lock}
      title={`${moduleName} isn't part of your plan`}
      description={`Your company hasn't subscribed to ${moduleName}. Ask your account owner to add it.`}
      action={
        <Button asChild variant="outline">
          <Link to="/modules">Back to systems</Link>
        </Button>
      }
    />
  );
}
