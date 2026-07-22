import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

/**
 * ESLint flat config.
 *
 * There was no linting here before — `npm run lint` pointed at an `eslint`
 * binary the project never depended on, so it fell through to whatever npx
 * could find and died on a missing config. It had never worked on any commit.
 *
 * The point of this config is the things `tsc` structurally cannot see:
 * `react-hooks/exhaustive-deps` (a stale closure over a dependency you forgot
 * to list type-checks perfectly and is still a bug) and the pub-sub
 * subscribe/unsubscribe effects this codebase leans on throughout.
 */
export default tseslint.config(
  { ignores: ["dist", "coverage", "node_modules", "*.config.js"] },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser, ...globals.es2021 },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,

      // Fast Refresh only works if a module exports components and nothing
      // else. Warn rather than error: `buttonVariants` is deliberately exported
      // alongside `Button` (the shadcn pattern), and that is worth the reload.
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],

      // An unused parameter is often intentional (a callback signature you must
      // match); an unused *variable* almost never is. Underscore opts out.
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],

      // `any` erases exactly the guarantees this codebase relies on — the
      // exhaustive Record<ModuleKey, …> guards are worthless if a cast can slip
      // past them. Warn, so it shows up in review without blocking a build.
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },

  /**
   * Fast Refresh only preserves state if a module exports components and
   * nothing else. These files legitimately export other things, so the rule has
   * nothing useful to say about them — and 31 warnings nobody can action is how
   * a team learns to scroll past lint output:
   *
   *  - feature-pages / settings-pages are *registries*. They export a lookup
   *    object (the total Record that makes a missing page a compile error) and
   *    happen to define lazy components alongside it. There is no component to
   *    hot-reload here.
   *  - button / badge export their `cva` variants next to the component. That
   *    is the shadcn pattern, it is deliberate, and a full reload is a fine
   *    price for it.
   */
  {
    files: [
      "src/app/feature-pages.tsx",
      "src/app/settings-pages.tsx",
      "src/shared/ui/button.tsx",
      "src/shared/ui/badge.tsx",
    ],
    rules: { "react-refresh/only-export-components": "off" },
  },

  // Tests get the vitest globals (`describe`, `it`, `expect`) — `globals: true`
  // is set in vitest.config.ts, so they are not imported.
  {
    files: ["**/*.test.{ts,tsx}", "src/test/**/*.ts"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, ...globals.vitest },
    },
  },

  // Vite plugins and config run in Node, not the browser.
  {
    files: ["vite.config.ts", "vitest.config.ts", "mock/**/*.ts"],
    languageOptions: { globals: { ...globals.node } },
  },
);
