import { useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { useCurrentUser, clearCurrentUser } from "@/entities/user";
import { clearCurrentCompany } from "@/entities/company";
import { clearToken } from "@/shared/lib/api";
import { initials } from "@/shared/lib/utils";

/**
 * The signed-in account, as an avatar with a menu. Shared by both headers — the
 * module workspace's and the selector's — so "where do I sign out" has exactly
 * one answer everywhere in the product.
 *
 * Sign out lives in here rather than as a bare button on the page. It is
 * destructive and it is not the thing you came to the page to do; surfacing it
 * as a top-level control puts it one stray click from the work.
 */
export function AccountMenu() {
  const navigate = useNavigate();
  const user = useCurrentUser();

  function signOut() {
    clearToken();
    clearCurrentUser();
    clearCurrentCompany();
    navigate("/sign-in", { replace: true });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar className="h-7 w-7">
            <AvatarFallback className="border border-border bg-muted text-[11px] font-medium text-foreground">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="hidden flex-col text-left leading-tight md:flex">
            <span className="text-sm font-medium text-foreground">
              {user.name}
            </span>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px]">
        <div className="flex flex-col gap-0.5 px-2 py-1.5">
          <span className="text-sm font-medium text-foreground">
            {user.name || "Signed in"}
          </span>
          {user.email ? (
            <span className="truncate text-xs font-normal text-muted-foreground">
              {user.email}
            </span>
          ) : null}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/settings")}>
          <Settings className="h-4 w-4" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="destructive" onSelect={signOut}>
          <LogOut className="h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
