import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  test: {
    globals: true,
    environment: "jsdom",
    /**
     * jsdom exposes `localStorage` only to a document with a real, non-opaque
     * origin. Vitest's default document URL is `about:blank`, whose origin is
     * opaque — so `window` exists but `window.localStorage` is `undefined`, and
     * every test that touches persisted state dies on
     * `Cannot read properties of undefined (reading 'clear')`.
     *
     * That is most of them: the user and company stores, the auth token, and so
     * anything rendering `<App/>` behind them. Giving the document an http
     * origin is all jsdom needs to hand back a working Storage.
     */
    environmentOptions: { jsdom: { url: "http://localhost" } },
    setupFiles: ["./src/test/setup.ts"],
    /**
     * Vitest's default is 5s, which is too tight for this suite.
     *
     * The routing tests (`App.test.tsx`, `registry-routing.test.tsx`) render a
     * route whose page is behind `React.lazy` + `Suspense`, so the assertion
     * can't resolve until the dynamic import has actually been transformed and
     * loaded. On an idle machine that lands in ~1s and nobody notices. On a
     * loaded one — a busy CI runner, or a dev box that happens to be building
     * at the same time — it blows straight past 5s and the test "fails" for a
     * reason that has nothing to do with the code under test.
     *
     * This was a genuine intermittent: it went red roughly 1 run in 20 here,
     * and reproduced on demand only under CPU contention. A test that fails
     * when the machine is busy is worse than no test, because it teaches you to
     * ignore red.
     *
     * 20s is a ceiling for a hung test, not a target — a healthy run still
     * finishes the whole suite in well under a minute.
     */
    testTimeout: 20_000,
  },
});
