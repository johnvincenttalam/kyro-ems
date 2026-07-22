import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { clearCurrentCompany, setCurrentCompany } from "@/entities/company";
import { clearCurrentUser, setCurrentUser } from "@/entities/user";
import type { AuthUser } from "@/shared/lib/api";
import { Sidebar } from "@/widgets/sidebar/ui/Sidebar";

const baseUser: Omit<AuthUser, "grantedModules" | "role"> = {
  id: "u1",
  name: "Test",
  email: "t@example.com",
  companyId: "c1",
};

function renderSidebar(pathname: string) {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <Sidebar />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentCompany();
  clearCurrentUser();
});

describe("Sidebar", () => {
  it("renders the active module's nav items and not another module's", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll", "hr"],
      subscribedFeatures: [
        "payroll.runs",
        "payroll.payslips",
        "payroll.loans",
        "payroll.compliance",
        "payroll.reports",
      ],
    });

    renderSidebar("/m/payroll/runs");

    expect(screen.getByRole("link", { name: /payroll processing/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^payslips$/i })).toBeInTheDocument();

    // HR-only rows must not appear. "Employees" is deliberately NOT one of
    // them: Payroll carries its own Employees item, because a Payroll-only
    // client still has to be able to add staff (see modules.ts).
    expect(screen.queryByText(/company profile/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/recruitment/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/disciplinary cases/i)).not.toBeInTheDocument();
  });

  it("renders a nav item as locked, not a link, when its feature isn't subscribed", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: ["payroll.runs"],
    });

    renderSidebar("/m/payroll/runs");

    expect(screen.getByRole("link", { name: /payroll processing/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^payslips$/i })).not.toBeInTheDocument();
    expect(screen.getByText(/^payslips$/i)).toBeInTheDocument();
  });

  it("renders no module nav items and does not crash on /modules", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll", "hr"],
      subscribedFeatures: ["payroll.runs", "hr.employees"],
    });

    renderSidebar("/modules");

    expect(screen.queryByRole("link", { name: /payroll processing/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /employees/i })).not.toBeInTheDocument();
  });

  it('links "Switch system" to /modules', () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: ["payroll.runs"],
    });

    renderSidebar("/m/payroll/runs");

    expect(screen.getByRole("link", { name: /switch system/i })).toHaveAttribute(
      "href",
      "/modules",
    );
  });

  // The sidebar now projects TWO different navs — a module's, or Settings'.
  // Each of these pairs a positive assertion with a negative one from the other
  // nav, so the two can never quietly bleed into each other.
  describe("on /settings", () => {
    it("renders Settings' sections for an Owner, and no module nav", () => {
      setCurrentUser({ ...baseUser, role: "Owner", grantedModules: ["payroll"] });
      setCurrentCompany({
        id: "c1",
        name: "Acme",
        subscribedModules: ["payroll"],
        subscribedFeatures: ["payroll.runs", "payroll.payslips"],
      });

      renderSidebar("/settings/appearance");

      expect(screen.getByRole("link", { name: /^profile$/i })).toHaveAttribute(
        "href",
        "/settings/profile",
      );
      expect(screen.getByRole("link", { name: /^appearance$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^security$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^company$/i })).toBeInTheDocument();

      // The SaaS administration sections — a subscription portal has to let an
      // admin see the plan, the seats, and who did what.
      expect(
        screen.getByRole("link", { name: /^billing & subscription$/i }),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^users & roles$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^audit log$/i })).toBeInTheDocument();

      // Payroll is subscribed and its rows would render inside the module —
      // they must not appear here.
      expect(
        screen.queryByRole("link", { name: /payroll processing/i }),
      ).not.toBeInTheDocument();
    });

    // The role gate, from the other side. A Manager (the HR officer demo
    // account) administers nothing about the tenant, so the tenant's own
    // paperwork isn't in their sidebar at all — while the sections that
    // administer their OWN account stay, because a role must never be able to
    // lock someone out of their own password.
    it("hides the administration sections from a Manager, keeping their own account's", () => {
      setCurrentUser({ ...baseUser, role: "Manager", grantedModules: ["hr"] });
      setCurrentCompany({
        id: "c1",
        name: "Acme",
        subscribedModules: ["hr"],
        subscribedFeatures: ["hr.leave"],
      });

      renderSidebar("/settings/profile");

      expect(screen.getByRole("link", { name: /^profile$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^security$/i })).toBeInTheDocument();

      expect(
        screen.queryByRole("link", { name: /^users & roles$/i }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: /^billing & subscription$/i }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /^audit log$/i })).not.toBeInTheDocument();
    });

    // Users & Roles is an Admin section, Billing an Owner one — an Admin sees
    // the roster but never the money.
    it("shows an Admin the roster and the audit log, but not billing", () => {
      setCurrentUser({ ...baseUser, role: "Admin", grantedModules: [] });

      renderSidebar("/settings/profile");

      expect(screen.getByRole("link", { name: /^users & roles$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^audit log$/i })).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: /^billing & subscription$/i }),
      ).not.toBeInTheDocument();
    });

    it("drops the footer Settings link, since you're already in it", () => {
      renderSidebar("/settings/profile");

      // "Switch system" stays — it's the way out. A second "Settings" row
      // pointing at the page you're standing on would light a duplicate rail.
      expect(screen.getByRole("link", { name: /switch system/i })).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: /^settings$/i }),
      ).not.toBeInTheDocument();
    });

    it("shows Settings' sections even when the user has no company at all", () => {
      // A user granted nothing must still reach their own password. If Settings
      // ever drifted behind a subscription gate, this is what would catch it.
      clearCurrentCompany();

      renderSidebar("/settings/security");

      expect(screen.getByRole("link", { name: /^security$/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /^profile$/i })).toBeInTheDocument();
    });
  });

  it("renders the module's nav, and never Settings' sections, inside a module", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["hr"],
      subscribedFeatures: ["hr.employees", "hr.company"],
    });

    renderSidebar("/m/hr/employees");

    expect(screen.getByRole("link", { name: /^employees$/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^appearance$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^billing & subscription$/i })).not.toBeInTheDocument();
  });
});
