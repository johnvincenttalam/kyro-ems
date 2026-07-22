import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/shared/ui/toast";
import type { ToastVariant } from "@/shared/ui/toast";
import { useToasts, removeToast } from "@/shared/lib/toast";
import { cn } from "@/shared/lib/utils";

const variantConfig: Record<
  ToastVariant,
  { icon: React.ElementType; tone: string }
> = {
  default: { icon: Sparkles, tone: "bg-muted text-muted-foreground" },
  success: {
    icon: CheckCircle2,
    tone: "bg-present-muted text-present-ink",
  },
  error: {
    icon: AlertCircle,
    tone: "bg-absent-muted text-absent-ink",
  },
  warning: {
    icon: AlertTriangle,
    tone: "bg-late-muted text-late-ink",
  },
  info: { icon: Info, tone: "bg-primary/10 text-primary" },
};

export function Toaster() {
  const toasts = useToasts();

  return (
    <ToastProvider swipeDirection="right">
      {toasts.map((t) => {
        const { icon: Icon, tone } = variantConfig[t.variant];
        return (
          <Toast
            key={t.id}
            variant={t.variant}
            duration={t.duration ?? 5000}
            onOpenChange={(open) => {
              if (!open) removeToast(t.id);
            }}
          >
            <span
              className={cn(
                "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg",
                tone,
              )}
              aria-hidden
            >
              <Icon className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0 flex-1">
              <ToastTitle>{t.title}</ToastTitle>
              {t.description ? (
                <ToastDescription>{t.description}</ToastDescription>
              ) : null}
            </div>
            {t.action ? (
              <ToastAction altText={t.action.label} onClick={t.action.onClick}>
                {t.action.label}
              </ToastAction>
            ) : null}
            <ToastClose />
            {/* Count-down progress strip */}
            {t.duration !== Infinity ? (
              <span
                aria-hidden
                className="absolute bottom-0 left-0 h-0.5 w-full origin-left bg-foreground/10"
                style={{
                  animation: `toast-progress ${t.duration ?? 5000}ms linear forwards`,
                  animationPlayState: "running",
                }}
              />
            ) : null}
          </Toast>
        );
      })}
      <ToastViewport />
      <style>{`
        @keyframes toast-progress {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>
    </ToastProvider>
  );
}
