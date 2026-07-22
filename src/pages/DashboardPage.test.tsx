import { describe, it, expect, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DashboardPage from "@/pages/DashboardPage";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";

function renderAt(pathname: string) {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <DashboardPage />
    </MemoryRouter>,
  );
}

afterEach(() => {
  clearCurrentCompany();
});

describe("DashboardPage", () => {
  it("renders Payroll's own content at /m/payroll/dashboard, not another module's", () => {
    renderAt("/m/payroll/dashboard");

    expect(screen.getByText("Net Payroll (this cutoff)")).toBeInTheDocument();
    expect(screen.getByText("Active Loans")).toBeInTheDocument();

    // None of the other four modules' distinctive stats leak in.
    expect(screen.queryByText("Headcount")).not.toBeInTheDocument();
    expect(screen.queryByText("Total Receivable")).not.toBeInTheDocument();
    expect(screen.queryByText("Active Vehicles")).not.toBeInTheDocument();
    expect(screen.queryByText("Total Stock Value")).not.toBeInTheDocument();
  });

  it("renders Accounting's own content at /m/accounting/dashboard, not Payroll's", () => {
    renderAt("/m/accounting/dashboard");

    expect(screen.getByText("Total Receivable")).toBeInTheDocument();
    expect(screen.getByText("Net Income")).toBeInTheDocument();

    expect(screen.queryByText("Net Payroll (this cutoff)")).not.toBeInTheDocument();
    expect(screen.queryByText("Headcount")).not.toBeInTheDocument();
  });

  it("renders HR's own content at /m/hr/dashboard, not Payroll's", () => {
    renderAt("/m/hr/dashboard");

    expect(screen.getByText("Headcount")).toBeInTheDocument();
    expect(screen.getByText("Open Positions")).toBeInTheDocument();

    // The failure this test exists to catch: all five dashboards being identical.
    expect(screen.queryByText("Net Payroll (this cutoff)")).not.toBeInTheDocument();
    expect(screen.queryByText("Active Loans")).not.toBeInTheDocument();
  });

  it("renders Fleet's own content at /m/fleet/dashboard, not Payroll's or Inventory's", () => {
    renderAt("/m/fleet/dashboard");

    expect(screen.getByText("Active Vehicles")).toBeInTheDocument();
    expect(screen.getByText("Open Work Orders")).toBeInTheDocument();

    expect(screen.queryByText("Net Payroll (this cutoff)")).not.toBeInTheDocument();
    expect(screen.queryByText("Total Stock Value")).not.toBeInTheDocument();
  });

  it("renders Inventory's own content at /m/inventory/dashboard, not Fleet's", () => {
    renderAt("/m/inventory/dashboard");

    expect(screen.getByText("Total Stock Value")).toBeInTheDocument();
    expect(screen.getByText("Low Stock Items")).toBeInTheDocument();

    expect(screen.queryByText("Active Vehicles")).not.toBeInTheDocument();
    expect(screen.queryByText("Net Payroll (this cutoff)")).not.toBeInTheDocument();
  });

  it("renders nothing module-specific outside a /m/<key>/ route", () => {
    const { container } = renderAt("/modules");
    expect(container).toBeEmptyDOMElement();
  });

  it("points every quick link at a /m/<key>/... path, never a flat route", () => {
    setCurrentCompany({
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
    });
    renderAt("/m/payroll/dashboard");

    const links = screen.getAllByRole("link") as HTMLAnchorElement[];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.getAttribute("href")).toMatch(/^\/m\/payroll\//);
    }
  });

  it("filters a Quick Link out when the company hasn't subscribed to that feature, and keeps the ones it has", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      // Every payroll feature except loans.
      subscribedFeatures: [
        "payroll.dashboard",
        "payroll.runs",
        "payroll.payslips",
        "payroll.compliance",
        "payroll.reports",
      ],
    });
    renderAt("/m/payroll/dashboard");

    expect(screen.getByText("Payslips")).toBeInTheDocument();
    expect(screen.queryByText("Loans & Advances")).not.toBeInTheDocument();
  });

  it("offers no Quick Links at all when there's no company (never fails open)", () => {
    renderAt("/m/payroll/dashboard");

    expect(screen.queryByText("Payslips")).not.toBeInTheDocument();
    expect(screen.queryByText("Loans & Advances")).not.toBeInTheDocument();
    expect(screen.queryByText("Gov't Compliance")).not.toBeInTheDocument();
  });

  describe("hero CTAs", () => {
    it("hides the 'Run payroll' hero CTA and the 'Review & approve' CTA when payroll.runs isn't subscribed, and shows both once it is", () => {
      setCurrentCompany({
        id: "c1",
        name: "Acme",
        subscribedModules: ["payroll"],
        subscribedFeatures: ["payroll.dashboard"], // payroll.runs deliberately absent
      });
      renderAt("/m/payroll/dashboard");

      expect(screen.queryByRole("link", { name: /run payroll/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /review & approve/i })).not.toBeInTheDocument();

      setCurrentCompany({
        id: "c1",
        name: "Acme",
        subscribedModules: ["payroll"],
        subscribedFeatures: ["payroll.dashboard", "payroll.runs"],
      });
      renderAt("/m/payroll/dashboard");

      expect(screen.getByRole("link", { name: /run payroll/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /review & approve/i })).toBeInTheDocument();
    });

    it("hides the HR 'View employees' hero CTA when hr.employees isn't subscribed", () => {
      setCurrentCompany({
        id: "c1",
        name: "Acme",
        subscribedModules: ["hr"],
        subscribedFeatures: ["hr.dashboard"], // hr.employees deliberately absent
      });
      renderAt("/m/hr/dashboard");

      expect(screen.queryByRole("link", { name: /view employees/i })).not.toBeInTheDocument();
    });

    it("hides the Accounting 'View invoices' hero CTA when accounting.invoices isn't subscribed", () => {
      setCurrentCompany({
        id: "c1",
        name: "Acme",
        subscribedModules: ["accounting"],
        subscribedFeatures: ["accounting.dashboard"], // accounting.invoices deliberately absent
      });
      renderAt("/m/accounting/dashboard");

      expect(screen.queryByRole("link", { name: /view invoices/i })).not.toBeInTheDocument();
    });

    it("hides the Fleet 'View vehicles' hero CTA when fleet.vehicles isn't subscribed", () => {
      setCurrentCompany({
        id: "c1",
        name: "Acme",
        subscribedModules: ["fleet"],
        subscribedFeatures: ["fleet.dashboard"], // fleet.vehicles deliberately absent
      });
      renderAt("/m/fleet/dashboard");

      expect(screen.queryByRole("link", { name: /view vehicles/i })).not.toBeInTheDocument();
    });

    it("hides the Inventory 'View items' hero CTA when inventory.items isn't subscribed", () => {
      setCurrentCompany({
        id: "c1",
        name: "Acme",
        subscribedModules: ["inventory"],
        subscribedFeatures: ["inventory.dashboard"], // inventory.items deliberately absent
      });
      renderAt("/m/inventory/dashboard");

      expect(screen.queryByRole("link", { name: /view items/i })).not.toBeInTheDocument();
    });
  });
});
