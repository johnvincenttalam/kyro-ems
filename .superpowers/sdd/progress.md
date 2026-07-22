# SDD Progress — subscription module access

Plan: docs/superpowers/plans/2026-07-13-subscription-module-access.md
Branch: feat/module-subscription-access

## Decisions
- Company wire type lives in shared/lib/api/types.ts, re-exported from entities/company (FSD downward-only).

## Tasks

- Task 1: complete (commits f404ae3..c031d2e, review clean). Registry + Vitest, 7 tests green.
- Task 2: complete (commits c031d2e..0446919, review clean after 2 fix rounds). 27 tests green.
  - Fixed CRITICAL: access.ts crashed on wrong-shape company (plan's own example code was buggy).
  - Fixed CRITICAL fail-open: subscribedModules as a string granted access via substring .includes().
  - setCurrentCompany now validates every write through isCompany(); invalid -> null (deny).
  - MINOR (open, for final review): isCompany checks Array.isArray but not element types or id/name types.
- Task 3: complete (commit 285f5ae, review clean). Seeded demo tenants; 27 tests green.
  - Found 2nd clearCurrentUser site (CommandPalette) not in plan; both now clear company.
  - UserSession widening actually happened here, not in Task 2 (plan misattributed it).
- Task 4: complete (commit 6c3507d, review clean). RequireModule + denial pages; 31 tests green.
- Task 5: complete (commits 9890458, d0482fa; review clean). Module selector; 35 tests green.
  - Hardened tests: sign-out now actually clicked (clears token+user+company); per-card denial-copy assertions proven real via swap test; keyboard activation covered.
  - MINOR (open): aria-disabled on a focusable+operable locked card is semantically odd (deliberate: locked cards inform via toast).
- Task 6: complete (commit a6a96c1, review clean). Registry-driven sidebar; 39 tests green.
  - Uses useLocation+moduleKeyFromPath (NOT useParams) - required for Task 7 static routes.
  - Header 'Switch system' intentionally skipped; sidebar footer covers it.
- Task 7: complete (commit 77d5f9d, review clean). Registry-generated routes; 44 tests green.
  - Routes genuinely derived from modules.map (no hand-written module Routes). ess reuses payslips/attendance paths - no collision.
  - feature-pages.tsx is a TOTAL Record<FeatureKey, ReactElement> -> missing page = compile error.
  - Denial-in-place proven by test asserting location unchanged at /m/payroll/runs.
  - OPEN DECISION: DashboardPage.tsx orphaned w/ 3 dead links. Awaiting user call.
  - Task 8 must fix 9 dead CommandPalette links (/employees, /payroll, ...).
- Task 7b: complete (commit fedfac8, review clean). Per-module dashboards (user decision); 50 tests green.
  - 4 dashboards verified genuinely distinct (distinct data slices + negative assertions).
  - defaultPath now 'dashboard' for all 4 modules.
  - TASK 8 MUST FIX these dead flat links: CommandPalette.tsx:105,113,121,129,137,145,153,161,169; SelfServicePage.tsx:90; PayrollPage.tsx:206.
- Task 8: complete (commit 149dec4, review clean). Palette derived from registry + access-filtered; all dead flat links fixed; CLAUDE.md rewritten. 54 tests green.

## All 8 tasks complete. Open minors for final review:
- isCompany() validates Array.isArray but not element/id/name types.
- aria-disabled on focusable locked cards (selector + sidebar).
- Palette lost rich search keywords (sss, philhealth, dtr) - registry has no keywords field.
- HomePage.tsx is orphaned dead code (pre-existing, never routed).
- No manual browser walkthrough performed by any agent.

## FINAL: merge-ready (HEAD 1277aba, 73 tests green)
Final whole-branch review found 2 holes every task-scoped review missed:
- Feature gate was decorative: routes generated for every nav item w/o isFeatureSubscribed check. FIXED via RequireFeature guard.
- ReportsPage leaked payroll data to HR/Time (hr@demo.com denied Payroll could read payroll register via /m/hr/reports). FIXED via per-module scoping.
- Same class found again in SelfServicePage (3 ESS routes rendered identical payslip). FIXED via per-feature scoping.
All verified by execution: 18/18 feature routes deny in place, fail closed w/ no company, tsc exhaustiveness proven by probe.

Open follow-ups (non-blocking): ESS PageHero copy still mentions payslips on all 3 routes; palette lost sss/philhealth/dtr keywords; HomePage.tsx orphaned; npm run lint broken (no eslint.config.js, pre-existing); no cross-tab store sync; handleUnauthorized clears token but not user/company.

## SEVEN-MODULE SUITE — complete (119 tests green)
Added Accounting, Fleet Maintenance, Inventory & Purchasing (4 -> 7 systems).
- Registry-driven: no router edit needed, proven by test.
- Exhaustive Record<ModuleKey> guardrails forced distinct dashboard+reports per module.
  Verified by a 7x2 cross-contamination matrix run against the real components: zero leaks.
- Found + fixed 3 DEAD negative assertions (queryByText is exact-match; "Low Stock" never
  matched Inventory's real "Low Stock Items"). Proven dead by mutation testing.
- Fixed a real flaky test: App.test.tsx failed ~50% of full-suite runs. Root cause was
  Testing Library's 1s asyncUtilTimeout being exceeded by React.lazy chunk resolution
  under parallel workers. Raised to 5s in src/test/setup.ts. Now 6/6 clean.
- peso()/pesoK() lifted from entities/payroll to shared/lib/currency.

Open follow-ups: npm run lint still broken (no eslint.config.js, pre-existing);
palette lost sss/philhealth/dtr search keywords; HomePage.tsx orphaned.
