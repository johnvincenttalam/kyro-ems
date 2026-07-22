import type { ReactElement } from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FleetVehiclesPage from "@/pages/FleetVehiclesPage";
import FleetWorkOrdersPage from "@/pages/FleetWorkOrdersPage";
import FleetFuelPage from "@/pages/FleetFuelPage";
import DashboardPage from "@/pages/DashboardPage";
import ReportsPage from "@/pages/ReportsPage";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";

function renderAt(pathname: string, ui: ReactElement) {
  return render(<MemoryRouter initialEntries={[pathname]}>{ui}</MemoryRouter>);
}

afterEach(() => {
  clearCurrentCompany();
});

describe("FleetVehiclesPage", () => {
  it("renders vehicles with plate number, model, status, driver, and odometer", () => {
    renderAt("/m/fleet/vehicles", <FleetVehiclesPage />);

    expect(screen.getByText("Vehicles")).toBeInTheDocument();
    expect(screen.getByText("NBC-1234")).toBeInTheDocument();
    expect(screen.getByText("Toyota Hilux 2.4 G")).toBeInTheDocument();
    expect(screen.getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getByText("Total Vehicles")).toBeInTheDocument();
    expect(screen.getByText("In Maintenance")).toBeInTheDocument();
  });
});

describe("FleetWorkOrdersPage", () => {
  it("renders work orders with vehicle, description, status, date, and cost", () => {
    renderAt("/m/fleet/workorders", <FleetWorkOrdersPage />);

    expect(screen.getByText("Work Orders")).toBeInTheDocument();
    expect(screen.getByText("Open Work Orders")).toBeInTheDocument();
    expect(screen.getByText("Overdue")).toBeInTheDocument();
    expect(screen.getByText("Total Maintenance Cost")).toBeInTheDocument();
    expect(screen.getByText(/Transmission overhaul/)).toBeInTheDocument();
    expect(screen.getAllByText("Ongoing").length).toBeGreaterThan(0);
  });
});

describe("FleetFuelPage", () => {
  it("renders fuel logs and efficiency, with stat tiles for cost, litres, and km/L", () => {
    renderAt("/m/fleet/fuel", <FleetFuelPage />);

    expect(screen.getByText("Fuel Monitoring")).toBeInTheDocument();
    expect(screen.getByText("Fuel Cost (This Month)")).toBeInTheDocument();
    expect(screen.getByText("Litres Consumed")).toBeInTheDocument();
    expect(screen.getByText("Fleet Efficiency")).toBeInTheDocument();
    expect(screen.getByText("Fuel Logs")).toBeInTheDocument();
    expect(screen.getByText("Efficiency by Vehicle")).toBeInTheDocument();

    // Trips moved to their own page (`fleet.trips`) when Fleet gained a full
    // nav — the fuel page must no longer carry them.
    expect(screen.queryByText("Trip Logs")).not.toBeInTheDocument();
  });
});

describe("DashboardPage — fleet", () => {
  it("renders Fleet's own content at /m/fleet/dashboard", () => {
    renderAt("/m/fleet/dashboard", <DashboardPage />);

    expect(screen.getByText("Active Vehicles")).toBeInTheDocument();
    expect(screen.getByText("In Maintenance")).toBeInTheDocument();
    expect(screen.getByText("Open Work Orders")).toBeInTheDocument();
    expect(screen.getByText("Fuel Cost (This Month)")).toBeInTheDocument();
    expect(screen.getByText("Distance (This Month)")).toBeInTheDocument();
    expect(screen.getByText("Recent Work Orders")).toBeInTheDocument();
  });

  it("does NOT render Payroll's, HR's, Accounting's, or Inventory's dashboard markers", () => {
    renderAt("/m/fleet/dashboard", <DashboardPage />);

    expect(screen.queryByText("Net Payroll (this cutoff)")).not.toBeInTheDocument();
    expect(screen.queryByText("Headcount")).not.toBeInTheDocument();
    expect(screen.queryByText("Total Receivable")).not.toBeInTheDocument();
    expect(screen.queryByText("Active Loans")).not.toBeInTheDocument();
    expect(screen.queryByText("Attendance Rate Today")).not.toBeInTheDocument();
    expect(screen.queryByText("Cash & Bank Balance")).not.toBeInTheDocument();
    expect(screen.queryByText("Low Stock Items")).not.toBeInTheDocument();
    expect(screen.queryByText("Total Stock Value")).not.toBeInTheDocument();
    expect(screen.queryByText("Pending Purchase Requests")).not.toBeInTheDocument();
    expect(screen.queryByText("Low Stock Alert")).not.toBeInTheDocument();
  });

  it("points every fleet quick link at a /m/fleet/... path, never a flat route", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["fleet"],
      subscribedFeatures: [
        "fleet.dashboard",
        "fleet.vehicles",
        "fleet.workorders",
        "fleet.fuel",
        "fleet.reports",
      ],
    });
    renderAt("/m/fleet/dashboard", <DashboardPage />);

    const links = screen.getAllByRole("link") as HTMLAnchorElement[];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.getAttribute("href")).toMatch(/^\/m\/fleet\//);
    }
  });

  it("offers no fleet Quick Links when there's no company (never fails open)", () => {
    renderAt("/m/fleet/dashboard", <DashboardPage />);

    expect(screen.queryByText("Vehicles")).not.toBeInTheDocument();
    expect(screen.queryByText("Work Orders")).not.toBeInTheDocument();
  });
});

describe("ReportsPage — fleet", () => {
  it("renders Fleet's own reports at /m/fleet/reports", () => {
    renderAt("/m/fleet/reports", <ReportsPage />);

    expect(screen.getByText("Vehicle Utilization")).toBeInTheDocument();
    expect(screen.getByText("Maintenance Cost")).toBeInTheDocument();
    expect(screen.getByText("Fuel Consumption")).toBeInTheDocument();
    expect(screen.getByText("Trip Log")).toBeInTheDocument();
    expect(screen.getByText("Work Order Summary")).toBeInTheDocument();
  });

  it("does NOT render Payroll's payroll register, remittances, trial balance, net payroll figures, or Inventory's reports", () => {
    renderAt("/m/fleet/reports", <ReportsPage />);

    expect(screen.queryByText("Payroll Register")).not.toBeInTheDocument();
    expect(screen.queryByText(/remittance/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Trial Balance")).not.toBeInTheDocument();
    expect(screen.queryByText(/total net payroll/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Stock On Hand")).not.toBeInTheDocument();
    expect(screen.queryByText("Supplier Spend")).not.toBeInTheDocument();
    expect(screen.queryByText("Stock Movement Ledger")).not.toBeInTheDocument();
  });
});
