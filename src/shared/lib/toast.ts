import { useEffect, useState } from "react";
import type { ToastVariant } from "@/shared/ui/toast";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  duration?: number; // ms, default 5000; pass Infinity to require manual close
  action?: {
    label: string;
    onClick: () => void;
  };
}

type Listener = (toasts: ToastItem[]) => void;

let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();

function notify() {
  const snapshot = [...toasts];
  listeners.forEach((l) => l(snapshot));
}

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

function add(item: Omit<ToastItem, "id">) {
  const id = genId();
  toasts = [...toasts, { ...item, id }];
  notify();
  return id;
}

export function removeToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  notify();
}

export function dismissAllToasts() {
  toasts = [];
  notify();
}

type Input = Omit<ToastItem, "id" | "variant"> & { variant?: ToastVariant };

function baseToast(input: Input) {
  return add({ variant: input.variant ?? "default", ...input });
}

export const toast = Object.assign(baseToast, {
  success: (input: Omit<ToastItem, "id" | "variant">) =>
    add({ ...input, variant: "success" }),
  error: (input: Omit<ToastItem, "id" | "variant">) =>
    add({ ...input, variant: "error" }),
  warning: (input: Omit<ToastItem, "id" | "variant">) =>
    add({ ...input, variant: "warning" }),
  info: (input: Omit<ToastItem, "id" | "variant">) =>
    add({ ...input, variant: "info" }),
  dismiss: removeToast,
});

// React subscription hook — used internally by <Toaster />
export function useToasts() {
  const [snapshot, setSnapshot] = useState<ToastItem[]>(toasts);
  useEffect(() => {
    listeners.add(setSnapshot);
    return () => {
      listeners.delete(setSnapshot);
    };
  }, []);
  return snapshot;
}
