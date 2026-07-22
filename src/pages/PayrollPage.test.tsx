import { describe, it, expect, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PayrollPage from "@/pages/PayrollPage";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";

function renderAt(pathname: string) {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <PayrollPage />
    </MemoryRouter>,
  );
}

afterEach(() => {
  clearCurrentCompany();
});

describe("PayrollPage", () => {
  it("hides the per-row payslip link when payroll.payslips isn't subscribed", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: ["payroll.runs"], // payroll.payslips deliberately absent
    });
    renderAt("/m/payroll/runs");

    expect(screen.queryAllByLabelText(/^Payslip for /)).toHaveLength(0);
  });

  it("shows the per-row payslip link once payroll.payslips is subscribed", () => {
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: ["payroll.runs", "payroll.payslips"],
    });
    renderAt("/m/payroll/runs");

    expect(screen.queryAllByLabelText(/^Payslip for /).length).toBeGreaterThan(0);
  });
});
