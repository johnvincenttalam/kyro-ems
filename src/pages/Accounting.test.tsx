import type { ReactElement } from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AccountingAccountsPage from "@/pages/AccountingAccountsPage";
import AccountingJournalPage from "@/pages/AccountingJournalPage";
import AccountingInvoicesPage from "@/pages/AccountingInvoicesPage";
import DashboardPage from "@/pages/DashboardPage";
import ReportsPage from "@/pages/ReportsPage";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";

function renderAt(pathname: string, ui: ReactElement) {
  return render(<MemoryRouter initialEntries={[pathname]}>{ui}</MemoryRouter>);
}

afterEach(() => {
  clearCurrentCompany();
});

describe("AccountingAccountsPage", () => {
  it("renders the chart of accounts with code, name, type, and balance", () => {
    renderAt("/m/accounting/accounts", <AccountingAccountsPage />);

    expect(screen.getByText("Chart of Accounts")).toBeInTheDocument();
    expect(screen.getByText("1000")).toBeInTheDocument();
    expect(screen.getByText("Cash on Hand")).toBeInTheDocument();
    expect(screen.getAllByText("Asset").length).toBeGreaterThan(0);
  });
});

describe("AccountingJournalPage", () => {
  it("renders journal entries with reference, memo, status, and balancing debit/credit totals", () => {
    renderAt("/m/accounting/journal", <AccountingJournalPage />);

    expect(screen.getByText("Journal Entries")).toBeInTheDocument();
    expect(screen.getByText("PR-2026-06B")).toBeInTheDocument();
    expect(screen.getAllByText("Posted").length).toBeGreaterThan(0);
    expect(screen.getByText("Total Debits = Credits")).toBeInTheDocument();
  });
});

describe("AccountingInvoicesPage", () => {
  it("renders invoices with stat tiles for total receivable and overdue count", () => {
    renderAt("/m/accounting/invoices", <AccountingInvoicesPage />);

    expect(screen.getByText("Invoices / Accounts Receivable")).toBeInTheDocument();
    expect(screen.getByText("Total Receivable")).toBeInTheDocument();
    expect(screen.getByText("Overdue Invoices")).toBeInTheDocument();
    expect(screen.getByText("INV-2026-003")).toBeInTheDocument();
    expect(screen.getAllByText("Overdue").length).toBeGreaterThan(0);
  });
});

describe("DashboardPage — accounting", () => {
  it("renders Accounting's own content at /m/accounting/dashboard", () => {
    renderAt("/m/accounting/dashboard", <DashboardPage />);

    expect(screen.getByText("Total Receivable")).toBeInTheDocument();
    expect(screen.getByText("Overdue Invoices")).toBeInTheDocument();
    expect(screen.getByText("Cash & Bank Balance")).toBeInTheDocument();
    expect(screen.getByText("Net Income")).toBeInTheDocument();
    expect(screen.getByText("Recent Journal Entries")).toBeInTheDocument();
  });

  it("does NOT render Payroll's, HR's, Fleet's, or Inventory's dashboard markers", () => {
    renderAt("/m/accounting/dashboard", <DashboardPage />);

    expect(screen.queryByText("Net Payroll (this cutoff)")).not.toBeInTheDocument();
    expect(screen.queryByText("Headcount")).not.toBeInTheDocument();
    expect(screen.queryByText("Active Loans")).not.toBeInTheDocument();
    expect(screen.queryByText("Attendance Rate Today")).not.toBeInTheDocument();
    expect(screen.queryByText("Fuel Cost (This Month)")).not.toBeInTheDocument();
    expect(screen.queryByText("Low Stock Items")).not.toBeInTheDocument();
    expect(screen.queryByText("Low Stock Alert")).not.toBeInTheDocument();
  });

  it("points every accounting quick link at a /m/accounting/... path, never a flat route", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["accounting"],
      subscribedFeatures: [
        "accounting.dashboard",
        "accounting.accounts",
        "accounting.journal",
        "accounting.invoices",
        "accounting.reports",
      ],
    });
    renderAt("/m/accounting/dashboard", <DashboardPage />);

    const links = screen.getAllByRole("link") as HTMLAnchorElement[];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.getAttribute("href")).toMatch(/^\/m\/accounting\//);
    }
  });

  it("offers no accounting Quick Links when there's no company (never fails open)", () => {
    renderAt("/m/accounting/dashboard", <DashboardPage />);

    expect(screen.queryByText("Chart of Accounts")).not.toBeInTheDocument();
    expect(screen.queryByText("Journal Entries")).not.toBeInTheDocument();
  });
});

describe("ReportsPage — accounting", () => {
  it("renders Accounting's own reports at /m/accounting/reports", () => {
    renderAt("/m/accounting/reports", <ReportsPage />);

    expect(screen.getByText("Trial Balance")).toBeInTheDocument();
    expect(screen.getByText("General Ledger")).toBeInTheDocument();
    expect(screen.getByText("Income Statement")).toBeInTheDocument();
    expect(screen.getByText("Balance Sheet")).toBeInTheDocument();
    expect(screen.getAllByText("AR Aging").length).toBeGreaterThan(0);
  });

  it("does NOT render Payroll's payroll register, remittances, or net payroll figures", () => {
    renderAt("/m/accounting/reports", <ReportsPage />);

    expect(screen.queryByText("Payroll Register")).not.toBeInTheDocument();
    expect(screen.queryByText(/remittance/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/total net payroll/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Headcount Report")).not.toBeInTheDocument();
  });
});
