import { useEffect, useState } from "react";

export type Theme = "light" | "dark" | "system";

const KEY = "app-theme";

function systemPrefersDark() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

function readStored(): Theme {
  if (typeof window === "undefined") return "system";
  const v = window.localStorage.getItem(KEY) as Theme | null;
  if (v === "light" || v === "dark" || v === "system") return v;
  return "system";
}

function applyTheme(t: Theme) {
  const root = document.documentElement;
  const dark = t === "dark" || (t === "system" && systemPrefersDark());
  root.classList.toggle("dark", dark);
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => readStored());

  useEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem(KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme("system");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  return { theme, setTheme: setThemeState };
}
