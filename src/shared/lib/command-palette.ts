import { useEffect, useState } from "react";

type Listener = (open: boolean) => void;

let isOpen = false;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((l) => l(isOpen));
}

export function openPalette() {
  if (isOpen) return;
  isOpen = true;
  notify();
}

export function closePalette() {
  if (!isOpen) return;
  isOpen = false;
  notify();
}

export function togglePalette() {
  isOpen = !isOpen;
  notify();
}

export function usePaletteOpen() {
  const [open, setOpen] = useState(isOpen);
  useEffect(() => {
    listeners.add(setOpen);
    return () => {
      listeners.delete(setOpen);
    };
  }, []);
  return open;
}

// Cross-platform mod-key detection
export const isMac =
  typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.userAgent);
export const modKey = isMac ? "⌘" : "Ctrl";
