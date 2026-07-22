import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { Toaster } from "@/shared/ui/toaster";
import { PlainHeader } from "@/widgets/header/ui/PlainHeader";

/**
 * Chrome for the authenticated screens that sit *outside* a module — today,
 * only the module selector. It deliberately has no sidebar: the sidebar is a
 * projection of the active module, and on the screen where you pick one there
 * is no active module to project.
 *
 * It does get a header, though. The brand and the account menu belong to the
 * app, not to a module, so they live here rather than being re-implemented by
 * whatever page happens to be routed underneath.
 *
 * It still mounts the Toaster, because the selector's locked cards answer with
 * a toast and would otherwise fail silently.
 */
export function PlainLayout() {
  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-screen bg-background">
        <PlainHeader />
        <Suspense fallback={<div className="min-h-screen" />}>
          <Outlet />
        </Suspense>
      </div>
      <Toaster />
    </TooltipProvider>
  );
}
