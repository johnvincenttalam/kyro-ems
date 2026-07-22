import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ReportsPage from "@/pages/ReportsPage";

function renderAt(pathname: string) {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <ReportsPage />
    </MemoryRouter>,
  );
}

describe("ReportsPage", () => {
  it("renders Payroll's own reports at /m/payroll/reports", () => {
    renderAt("/m/payroll/reports");

    expect(screen.getByText("Payroll Register")).toBeInTheDocument();
    expect(screen.getByText(/total net payroll this cutoff/i)).toBeInTheDocument();
  });

  it("renders HR's own workforce reports at /m/hr/reports, and none of Payroll's payroll data", () => {
    renderAt("/m/hr/reports");

    expect(screen.getByText("Headcount Report")).toBeInTheDocument();

    // The failure this test exists to catch: ReportsPage is a fixed
    // payroll-centric page that leaks payroll data into every module that
    // binds a "reports" feature to it.
    expect(screen.queryByText("Payroll Register")).not.toBeInTheDocument();
    expect(screen.queryByText(/total net payroll this cutoff/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/government remittance/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Loan Ledger")).not.toBeInTheDocument();
  });

  it("renders Accounting's own reports at /m/accounting/reports, and none of Payroll's payroll data", () => {
    renderAt("/m/accounting/reports");

    expect(screen.getByText("Trial Balance")).toBeInTheDocument();
    // "AR Aging" is both a row in the report catalog and the title of the aging
    // card below it, so it legitimately appears twice.
    expect(screen.getAllByText("AR Aging").length).toBeGreaterThan(0);

    expect(screen.queryByText("Payroll Register")).not.toBeInTheDocument();
    expect(screen.queryByText(/total net payroll this cutoff/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Loan Ledger")).not.toBeInTheDocument();
  });

  it("renders Fleet's own reports at /m/fleet/reports, and none of Payroll's or Inventory's", () => {
    renderAt("/m/fleet/reports");

    expect(screen.getByText("Vehicle Utilization")).toBeInTheDocument();
    expect(screen.getByText("Fuel Consumption")).toBeInTheDocument();

    expect(screen.queryByText("Payroll Register")).not.toBeInTheDocument();
    expect(screen.queryByText("Stock On Hand")).not.toBeInTheDocument();
  });

  it("renders Inventory's own reports at /m/inventory/reports, and none of Fleet's", () => {
    renderAt("/m/inventory/reports");

    expect(screen.getByText("Stock On Hand")).toBeInTheDocument();
    expect(screen.getByText("Supplier Spend")).toBeInTheDocument();

    expect(screen.queryByText("Vehicle Utilization")).not.toBeInTheDocument();
    expect(screen.queryByText("Payroll Register")).not.toBeInTheDocument();
  });

  it("renders nothing module-specific outside a /m/<key>/ route", () => {
    const { container } = renderAt("/modules");
    expect(container).toBeEmptyDOMElement();
  });
});
