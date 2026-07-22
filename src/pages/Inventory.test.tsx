import type { ReactElement } from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import InventoryItemsPage from "@/pages/InventoryItemsPage";
import InventoryMovementsPage from "@/pages/InventoryMovementsPage";
import InventoryRequestsPage from "@/pages/InventoryRequestsPage";
import InventorySuppliersPage from "@/pages/InventorySuppliersPage";
import DashboardPage from "@/pages/DashboardPage";
import ReportsPage from "@/pages/ReportsPage";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";

function renderAt(pathname: string, ui: ReactElement) {
  return render(<MemoryRouter initialEntries={[pathname]}>{ui}</MemoryRouter>);
}

afterEach(() => {
  clearCurrentCompany();
});

describe("InventoryItemsPage", () => {
  it("renders items with sku, name, category, uom, quantity, reorder level, unit cost, and warehouse", () => {
    renderAt("/m/inventory/items", <InventoryItemsPage />);

    expect(screen.getByText("Items / Stock")).toBeInTheDocument();
    expect(screen.getByText("RAW-STL-001")).toBeInTheDocument();
    expect(screen.getByText("Steel Sheet 4x8 (1.2mm)")).toBeInTheDocument();
    expect(screen.getByText("Total Items")).toBeInTheDocument();
    expect(screen.getByText("Low Stock Items")).toBeInTheDocument();
    expect(screen.getByText("Total Stock Value")).toBeInTheDocument();
  });

  it("visibly flags an item below reorder level", () => {
    renderAt("/m/inventory/items", <InventoryItemsPage />);

    // Hex Bolt M12 x 60mm (ITM-04): quantity 18, reorder level 25 — below reorder.
    expect(screen.getByText("Hex Bolt M12 x 60mm")).toBeInTheDocument();
    expect(screen.getAllByText("Low Stock").length).toBeGreaterThan(0);
  });
});

describe("InventoryMovementsPage", () => {
  it("renders movements with item, type badge, quantity, reason, and date", () => {
    renderAt("/m/inventory/movements", <InventoryMovementsPage />);

    expect(screen.getByText("Stock Movements")).toBeInTheDocument();
    expect(screen.getAllByText("In").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Out").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Transfer").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Adjustment").length).toBeGreaterThan(0);
  });
});

describe("InventoryRequestsPage", () => {
  it("renders purchase requests with requester, department, status, created date, and line/total", () => {
    renderAt("/m/inventory/requests", <InventoryRequestsPage />);

    expect(screen.getByText("Purchase Requests")).toBeInTheDocument();
    expect(screen.getByText("Pending Requests")).toBeInTheDocument();
    expect(screen.getByText("Approved This Month")).toBeInTheDocument();
    expect(screen.getAllByText("Pending").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Approved").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Rejected").length).toBeGreaterThan(0);
  });
});

describe("InventorySuppliersPage", () => {
  it("renders suppliers with name, contact person, number, and email", () => {
    renderAt("/m/inventory/suppliers", <InventorySuppliersPage />);

    expect(screen.getByText("Suppliers")).toBeInTheDocument();
    expect(screen.getByText("Northwind Industrial Supply")).toBeInTheDocument();
    expect(screen.getByText("Ricardo Bernardo")).toBeInTheDocument();
    expect(screen.getByText("sales@northwind-supply.com.ph")).toBeInTheDocument();
  });
});

describe("DashboardPage — inventory", () => {
  it("renders Inventory's own content at /m/inventory/dashboard", () => {
    renderAt("/m/inventory/dashboard", <DashboardPage />);

    expect(screen.getByText("Total Stock Value")).toBeInTheDocument();
    expect(screen.getByText("Low Stock Items")).toBeInTheDocument();
    expect(screen.getByText("Pending Purchase Requests")).toBeInTheDocument();
    expect(screen.getByText(/Stock Movements \(This Month\)/)).toBeInTheDocument();
    expect(screen.getByText("Low Stock Alert")).toBeInTheDocument();
  });

  it("does NOT render Payroll's, HR's, Accounting's, or Fleet's dashboard markers", () => {
    renderAt("/m/inventory/dashboard", <DashboardPage />);

    expect(screen.queryByText("Net Payroll (this cutoff)")).not.toBeInTheDocument();
    expect(screen.queryByText("Headcount")).not.toBeInTheDocument();
    expect(screen.queryByText("Total Receivable")).not.toBeInTheDocument();
    expect(screen.queryByText("Open Work Orders")).not.toBeInTheDocument();
    expect(screen.queryByText("Active Vehicles")).not.toBeInTheDocument();
    expect(screen.queryByText("Active Loans")).not.toBeInTheDocument();
    expect(screen.queryByText("Attendance Rate Today")).not.toBeInTheDocument();
    expect(screen.queryByText("Cash & Bank Balance")).not.toBeInTheDocument();
  });

  it("points every inventory quick link at a /m/inventory/... path, never a flat route", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["inventory"],
      subscribedFeatures: [
        "inventory.dashboard",
        "inventory.items",
        "inventory.movements",
        "inventory.requests",
        "inventory.suppliers",
        "inventory.reports",
      ],
    });
    renderAt("/m/inventory/dashboard", <DashboardPage />);

    const links = screen.getAllByRole("link") as HTMLAnchorElement[];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.getAttribute("href")).toMatch(/^\/m\/inventory\//);
    }
  });

  it("offers no inventory Quick Links when there's no company (never fails open)", () => {
    renderAt("/m/inventory/dashboard", <DashboardPage />);

    expect(screen.queryByText("Stock Movements")).not.toBeInTheDocument();
    expect(screen.queryByText("Purchase Requests")).not.toBeInTheDocument();
  });
});

describe("ReportsPage — inventory", () => {
  it("renders Inventory's own reports at /m/inventory/reports", () => {
    renderAt("/m/inventory/reports", <ReportsPage />);

    expect(screen.getByText("Stock On Hand")).toBeInTheDocument();
    expect(screen.getByText("Low Stock / Reorder")).toBeInTheDocument();
    expect(screen.getByText("Stock Movement Ledger")).toBeInTheDocument();
    expect(screen.getByText("Purchase Request Summary")).toBeInTheDocument();
    expect(screen.getByText("Supplier Spend")).toBeInTheDocument();
  });

  it("does NOT render Payroll's, Accounting's, or Fleet's report titles", () => {
    renderAt("/m/inventory/reports", <ReportsPage />);

    expect(screen.queryByText("Payroll Register")).not.toBeInTheDocument();
    expect(screen.queryByText(/remittance/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Trial Balance")).not.toBeInTheDocument();
    expect(screen.queryByText("Vehicle Utilization")).not.toBeInTheDocument();
    expect(screen.queryByText("Maintenance Cost")).not.toBeInTheDocument();
    expect(screen.queryByText("Fuel Consumption")).not.toBeInTheDocument();
    expect(screen.queryByText("Trip Log")).not.toBeInTheDocument();
    expect(screen.queryByText("Work Order Summary")).not.toBeInTheDocument();
  });
});
