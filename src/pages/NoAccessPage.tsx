import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/EmptyState";

interface NoAccessPageProps {
  moduleName: string;
}

export function NoAccessPage({ moduleName }: NoAccessPageProps) {
  return (
    <EmptyState
      icon={ShieldAlert}
      title={`You don't have access to ${moduleName}`}
      description={`Your company subscribes to ${moduleName}, but your account hasn't been granted access. Contact your administrator.`}
      action={
        <Button asChild variant="outline">
          <Link to="/modules">Back to systems</Link>
        </Button>
      }
    />
  );
}
