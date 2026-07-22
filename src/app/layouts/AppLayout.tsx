import { Suspense, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { Toaster } from "@/shared/ui/toaster";
import { CommandPalette } from "@/widgets/command-palette/ui/CommandPalette";
import { Sidebar } from "@/widgets/sidebar/ui/Sidebar";
import { Header } from "@/widgets/header/ui/Header";
import { getRouteSkeleton } from "@/app/route-skeletons";
import { getModule, moduleKeyFromPath } from "@/shared/config/modules";
import { cn } from "@/shared/lib/utils";

/**
 * The authenticated app shell: a fixed sidebar (collapsible drawer on mobile),
 * a sticky header, and the routed page in the main column. Wraps everything in
 * the tooltip provider, command palette, and toaster.
 */
export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const activeKey = moduleKeyFromPath(location.pathname);
  const activeModule = activeKey ? getModule(activeKey) : undefined;

  return (
    <TooltipProvider delayDuration={200}>
      <a
        href="#main"
        className="skip-link rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground shadow-elevated"
      >
        Skip to main content
      </a>
      {/* The active system's hue, published once for the whole workspace: the
          hero, the sidebar's active row, and the data bars all read it, so a
          module is one colour everywhere instead of navy chrome around an
          orange band. Falls back to the brand navy outside a module. */}
      <div
        className="flex min-h-screen w-full bg-background"
        style={
          activeModule
            ? ({
                "--accent-h": String(activeModule.hue),
                "--accent-s": `${activeModule.sat}%`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {/* Desktop sidebar */}
        <div className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-0 h-screen">
            <Sidebar />
          </div>
        </div>

        {/* Mobile sidebar overlay */}
        <div
          className={cn(
            "fixed inset-0 z-40 transition-opacity lg:hidden",
            mobileOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0",
          )}
          aria-hidden={!mobileOpen}
        >
          <div
            className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div
            className={cn(
              "absolute inset-y-0 left-0 w-72 max-w-[85vw] transform border-r border-border bg-card shadow-elevated transition-transform duration-200",
              mobileOpen ? "translate-x-0" : "-translate-x-full",
            )}
          >
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <Header onOpenSidebar={() => setMobileOpen(true)} />
          <main
            id="main"
            tabIndex={-1}
            className="flex-1 px-4 pb-8 pt-5 focus:outline-none sm:pt-6 lg:px-8 lg:pb-10"
            style={{ paddingBottom: "max(env(safe-area-inset-bottom), 2rem)" }}
          >
            <div className="w-full animate-fade-in">
              <Suspense fallback={getRouteSkeleton(location.pathname)}>
                <Outlet />
              </Suspense>
            </div>
          </main>
        </div>
      </div>
      <Toaster />
      <CommandPalette />
    </TooltipProvider>
  );
}
