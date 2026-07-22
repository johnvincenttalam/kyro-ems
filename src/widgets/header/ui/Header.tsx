import { Menu, Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";
import { modKey, openPalette } from "@/shared/lib/command-palette";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";
import { AccountMenu } from "@/widgets/header/ui/AccountMenu";

interface HeaderProps {
  onOpenSidebar: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md lg:px-6"
      style={{ paddingTop: "env(safe-area-inset-top)", height: "calc(4rem + env(safe-area-inset-top))" }}
    >
      <Button
        variant="ghost"
        size="icon"
        className="h-10 w-10 lg:hidden"
        onClick={onOpenSidebar}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <div className="hidden flex-1 items-center md:flex">
        <button
          type="button"
          onClick={openPalette}
          aria-label="Open command palette and search"
          className="group relative flex h-9 w-full max-w-md items-center gap-2 rounded-md border border-input bg-card px-3 text-left text-sm text-muted-foreground transition-colors duration-150 hover:border-foreground/25 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden />
          <span className="flex-1 truncate">Search or jump to…</span>
          <kbd
            aria-hidden
            className="pointer-events-none ml-auto hidden shrink-0 items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground lg:inline-flex"
          >
            <span>{modKey}</span>
            <span>K</span>
          </kbd>
        </button>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 md:hidden"
          onClick={openPalette}
          aria-label="Open search"
        >
          <Search className="h-5 w-5" />
        </Button>
        <ThemeToggle />

        <Separator orientation="vertical" className="mx-1 h-6" />

        <AccountMenu />
      </div>
    </header>
  );
}
