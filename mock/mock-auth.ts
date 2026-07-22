/**
 * Dev-only mock auth backend.
 *
 * A tiny Vite middleware that answers the auth endpoints the app calls
 * (`/api/login`, `/api/register`, `/api/forgot-password`, `/api/profile/password`)
 * so the sign-in → home flow works end-to-end with no separate server. It runs
 * ONLY under `npm run dev` (`apply: "serve"`) and is never part of a production
 * build — there, the app talks to your real backend via `VITE_API_BASE_URL`.
 *
 * Every credential is accepted; the goal is to exercise the UI, not to secure
 * anything. Delete this plugin (and its import in `vite.config.ts`) once a real
 * backend is wired up.
 */
import type { Connect, Plugin } from "vite";
import type { ServerResponse } from "node:http";

type Json = Record<string, unknown>;

function readJsonBody(req: Connect.IncomingMessage): Promise<Json> {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Json) : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

function send(res: ServerResponse, status: number, payload: Json): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

/** Title-case the local part of an email into a display name. */
function nameFromEmail(email: string): string {
  const local = email.split("@")[0] || "User";
  const name = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return name || "User";
}

function makeToken(email: string): string {
  const seed = Buffer.from(`${email}:${Date.now()}`).toString("base64url");
  return `mock.${seed}`;
}

/**
 * Demo tenant. Acme subscribes to four of the five systems — Payroll,
 * Accounting, HR, and Inventory & Purchasing — at ₱8,000/month each.
 *
 * Fleet Maintenance is deliberately NOT subscribed. That gap is what keeps the
 * `not-subscribed` denial state reachable for every demo account, not just the
 * ones missing a grant, and it gives Billing & Subscription
 * (`/settings/billing`) something real to sell: toggling Fleet on there writes
 * a new company through `setCurrentCompany`, and the module appears in the
 * selector and sidebar immediately. **Keep at least one system unsubscribed**,
 * or that whole denial branch — and the upsell it demonstrates — dies.
 *
 * This list must stay in step with `src/shared/config/modules.ts`. It is spelled
 * out by hand rather than imported from the registry on purpose: this plugin
 * runs in Vite's Node process, and importing the registry would drag
 * `lucide-react` in with it.
 */
const DEMO_COMPANY = {
  id: "c_acme",
  name: "Acme Corporation",
  subscribedModules: ["payroll", "accounting", "hr", "inventory"],
  subscribedFeatures: [
    "payroll.dashboard",
    "payroll.employees",
    "payroll.projects",
    "payroll.salary",
    "payroll.dtr",
    "payroll.runs",
    "payroll.payslips",
    "payroll.loans",
    "payroll.final",
    "payroll.compliance",
    "payroll.bankfiles",
    "payroll.reports",
    "accounting.dashboard",
    "accounting.accounts",
    "accounting.journal",
    "accounting.invoices",
    "accounting.receivables",
    "accounting.payables",
    "accounting.expenses",
    "accounting.reconciliation",
    "accounting.statements",
    "accounting.bir",
    "accounting.budgets",
    "accounting.reports",
    "hr.dashboard",
    "hr.employees",
    "hr.recruitment",
    "hr.onboarding",
    "hr.leave",
    "hr.performance",
    "hr.training",
    "hr.orgchart",
    "hr.documents",
    "hr.cases",
    "hr.selfservice",
    "hr.company",
    "hr.reports",
    "inventory.dashboard",
    "inventory.items",
    "inventory.warehouses",
    "inventory.movements",
    "inventory.requests",
    "inventory.orders",
    "inventory.grn",
    "inventory.suppliers",
    "inventory.reports",
    // "fleet.*" intentionally omitted — Acme hasn't bought Fleet Maintenance,
    // which is what keeps the not-subscribed state (and the Billing upsell)
    // reachable. Subscribe to it from /settings/billing to watch it light up.
  ],
};

const ALL_MODULES = ["payroll", "accounting", "hr", "fleet", "inventory"];

/** Which modules the admin granted each demo account. */
const DEMO_GRANTS: Record<string, string[]> = {
  "owner@demo.com": ALL_MODULES,
  "hr@demo.com": ["hr"],
  "staff@demo.com": [],
};

/**
 * The role each demo account holds — the *other* access axis, and one this
 * plugin used to ignore entirely: every login came back as `Member`, including
 * the owner's. Nothing gated on it, so the omission was invisible until the
 * settings sections grew a `minRole` — at which point an HR officer could still
 * open Users & Roles and Billing, because as far as the session knew, everyone
 * was the same person.
 *
 * Keep in step with `USER_SEEDS` in `src/entities/platform/data.ts`: same three
 * emails, same three roles.
 */
const DEMO_ROLES: Record<string, string> = {
  "owner@demo.com": "Owner",
  "hr@demo.com": "Manager",
  "staff@demo.com": "Member",
};

/**
 * The person behind each demo login. Without these, `nameFromEmail` greeted the
 * HR officer as "Hr" and the roster in Users & Roles named the same account
 * "Gabriel Zamora" — two names for one person. These are the payroll 201 file's
 * names for employees 0, 6, and 19 (see `USER_SEEDS`).
 */
const DEMO_NAMES: Record<string, string> = {
  "owner@demo.com": "Maria Torres",
  "hr@demo.com": "Gabriel Zamora",
  "staff@demo.com": "Alexa Ignacio",
};

function grantsFor(email: string): string[] {
  return DEMO_GRANTS[email.toLowerCase()] ?? ALL_MODULES;
}

function displayName(email: string): string {
  return DEMO_NAMES[email.toLowerCase()] ?? nameFromEmail(email);
}

/**
 * An unrecognised address is treated as an Owner, matching the all-modules
 * grant it already gets: a demo tenant of one, who must be able to reach
 * Billing to see the subscription model at all. This is a dev convenience and
 * dies with the plugin — a real backend reads the role off the user row.
 */
function roleFor(email: string): string {
  return DEMO_ROLES[email.toLowerCase()] ?? "Owner";
}

export function mockAuth(): Plugin {
  return {
    name: "mock-auth",
    apply: "serve",
    configureServer(server) {
      // Registered in the hook body → runs BEFORE Vite's proxy middleware, so
      // these routes are handled locally instead of forwarded upstream.
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? "").split("?")[0];
        if (req.method !== "POST" || !path.startsWith("/api/")) return next();

        if (path.endsWith("/login")) {
          const body = await readJsonBody(req);
          const email = String(body.email ?? "").trim();
          const password = String(body.password ?? "");
          if (!email || !password) {
            return send(res, 401, {
              success: false,
              message: "Email and password are required.",
            });
          }
          return send(res, 200, {
            success: true,
            data: {
              token: makeToken(email),
              user: {
                id: "u_mock",
                name: displayName(email),
                email,
                role: roleFor(email),
                companyId: DEMO_COMPANY.id,
                grantedModules: grantsFor(email),
              },
              company: DEMO_COMPANY,
            },
          });
        }

        if (path.endsWith("/register")) {
          const body = await readJsonBody(req);
          const email = String(body.email ?? "").trim();
          const name = String(body.name ?? "").trim() || nameFromEmail(email);
          if (!email) {
            return send(res, 400, {
              success: false,
              message: "Email is required.",
            });
          }
          return send(res, 200, {
            success: true,
            data: {
              token: makeToken(email),
              user: {
                id: "u_mock",
                name,
                email,
                // Registering creates the account, so the registrant owns it —
                // and an Owner who couldn't reach Billing could never subscribe
                // to anything, which is the first thing a new tenant must do.
                role: roleFor(email),
                companyId: DEMO_COMPANY.id,
                grantedModules: grantsFor(email),
              },
              company: DEMO_COMPANY,
            },
          });
        }

        if (path.endsWith("/forgot-password")) {
          // Always 200 — never reveal whether the email exists.
          await readJsonBody(req);
          return send(res, 200, { success: true, data: { sent: true } });
        }

        if (path.endsWith("/profile/password")) {
          const body = await readJsonBody(req);
          const current = String(body.currentPassword ?? "");
          if (!current) {
            return send(res, 400, {
              success: false,
              message: "Current password is required.",
            });
          }
          return send(res, 200, { success: true, data: { updated: true } });
        }

        return next();
      });
    },
  };
}
