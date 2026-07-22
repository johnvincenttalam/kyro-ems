import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// Routes are React.lazy'd, so a test that renders <App/> must wait for a dynamic
// import to resolve. Testing Library's 1s default is measured against an idle
// machine; under the full suite's parallel workers that resolution regularly
// exceeds it, which made App.test.tsx fail on roughly half of all runs.
//
// 5s was the first fix and it was not enough: the routing tests still went red
// roughly 1 run in 20, and reproduced on demand under CPU contention — the lazy
// chunk took ~8.5s to resolve on a loaded box, so `findByRole` gave up while
// Vitest was still happily waiting. The failure looked like "Unable to find
// role=heading", which reads like a broken component and is nothing of the sort.
//
// This is a ceiling for a hung test, not a target. A healthy run resolves these
// in about a second; the headroom exists so a busy CI runner doesn't report a
// green codebase as broken. It must stay below `testTimeout` in vitest.config.ts
// (20s), or Vitest kills the test before Testing Library can report the real
// reason it failed.
configure({ asyncUtilTimeout: 15_000 });

// jsdom builds a real `Storage`, but it does not survive the hop onto the test
// global here: `"localStorage" in window` is true while `window.localStorage` is
// `undefined`, so every store test died on
// `Cannot read properties of undefined (reading 'clear')` — and with the user,
// company, and token stores all persisted, that took `App.test.tsx` and the
// command palette down with it (~26 tests, all reading like broken components
// and none of them broken).
//
// A faithful in-memory Storage is a legitimate double: `entities/user`,
// `entities/company`, and the API token only ever touch the standard
// getItem/setItem/removeItem/clear surface, so they exercise the same code paths
// they do in a browser. Install it only when the environment failed to provide
// one, so a fixed jsdom silently takes over again.
if (typeof globalThis.localStorage === "undefined") {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    key: (index: number) => [...store.keys()][index] ?? null,
    getItem: (key: string) => store.get(String(key)) ?? null,
    setItem: (key: string, value: string) => void store.set(String(key), String(value)),
    removeItem: (key: string) => void store.delete(String(key)),
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: memoryStorage,
    configurable: true,
    writable: true,
  });
  if (typeof window !== "undefined") {
    Object.defineProperty(window, "localStorage", {
      value: memoryStorage,
      configurable: true,
      writable: true,
    });
  }
}

// jsdom implements no layout, so it ships no Element.prototype.scrollIntoView.
// The command palette scrolls its highlighted row into view — real behaviour in
// a real browser, and a TypeError here. Stub it rather than teaching the
// component to defend against its test environment.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

// jsdom has no matchMedia implementation; useTheme() reads it unconditionally
// whenever the full app shell (Header -> ThemeToggle) mounts in a test.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}
