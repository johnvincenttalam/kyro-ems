import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { setCurrentUser, clearCurrentUser } from "@/entities/user";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";
import { setToken, clearToken, type AuthUser } from "@/shared/lib/api";
import type { Company } from "@/entities/company";
import App from "@/app/App";

const baseUser: Omit<AuthUser, "grantedModules"> = {
  id: "u1",
  name: "Test",
  email: "t@example.com",
  role: "Member",
  companyId: "c1",
};

const acmeSubscribedToPayroll: Company = {
  id: "c1",
  name: "Acme",
  subscribedModules: ["payroll"],
  subscribedFeatures: [
    "payroll.dashboard",
    "payroll.runs",
    "payroll.payslips",
    "payroll.loans",
    "payroll.compliance",
    "payroll.reports",
  ],
};

/** Surfaces the router's current pathname so tests can assert "did not redirect". */
function LocationBadge() {
  const location = useLocation();
  return <div data-testid="location-badge">{location.pathname}</div>;
}

function renderAt(pathname: string) {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <LocationBadge />
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentUser();
  clearCurrentCompany();
  clearToken();
});

describe("App routing", () => {
  it("renders the Payroll page when signed in with access", async () => {
    setToken("test-token");
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany(acmeSubscribedToPayroll);

    renderAt("/m/payroll/runs");

    expect(
      await screen.findByRole("heading", { name: "Payroll Processing" }),
    ).toBeInTheDocument();
  });

  it("renders the denial page in place, without redirecting, when access is missing", async () => {
    setToken("test-token");
    setCurrentUser({ ...baseUser, grantedModules: [] });
    setCurrentCompany(acmeSubscribedToPayroll);

    renderAt("/m/payroll/runs");

    expect(
      await screen.findByText(/you don't have access to payroll/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("location-badge")).toHaveTextContent(
      "/m/payroll/runs",
    );
  });

  it("falls through to the not-found placeholder for an unknown module key", async () => {
    setToken("test-token");
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany(acmeSubscribedToPayroll);

    renderAt("/m/nonsense");

    expect(await screen.findByText(/page not found/i)).toBeInTheDocument();
  });

  it("redirects a bare module path to its defaultPath", async () => {
    setToken("test-token");
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany(acmeSubscribedToPayroll);

    renderAt("/m/payroll");

    expect(
      await screen.findByRole("heading", { name: "Good morning, Admin." }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("location-badge")).toHaveTextContent(
      "/m/payroll/dashboard",
    );
  });

  it("redirects the root to /modules", async () => {
    setToken("test-token");
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany(acmeSubscribedToPayroll);

    renderAt("/");

    expect(await screen.findByText(/choose a system/i)).toBeInTheDocument();
    expect(screen.getByTestId("location-badge")).toHaveTextContent("/modules");
  });

  it("renders the not-subscribed page in place (no redirect) for a feature the company hasn't subscribed to, even though the module itself is open", async () => {
    setToken("test-token");
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      // Every payroll feature except loans — the module is open, but this one
      // nav item is not.
      subscribedFeatures: [
        "payroll.dashboard",
        "payroll.runs",
        "payroll.payslips",
        "payroll.compliance",
        "payroll.reports",
      ],
    });

    renderAt("/m/payroll/loans");

    expect(
      await screen.findByText(/isn't part of your plan/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Loans & Cash Advances" }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("location-badge")).toHaveTextContent(
      "/m/payroll/loans",
    );
  });
});
