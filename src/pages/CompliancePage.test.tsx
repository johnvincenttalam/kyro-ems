import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CompliancePage from "@/pages/CompliancePage";
import { employees } from "@/entities/payroll";

function renderPage() {
  return render(
    <MemoryRouter>
      <CompliancePage />
    </MemoryRouter>,
  );
}

describe("CompliancePage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("lists every employee for the open filing month by default", () => {
    renderPage();
    expect(
      screen.getByText(`Showing ${employees.length} of ${employees.length} employees`),
    ).toBeInTheDocument();
    // Default period is the open month — July 2026.
    expect(screen.getByText("Employee Contributions — July 2026")).toBeInTheDocument();
  });

  it("narrows the table when a search filter is applied", () => {
    renderPage();
    const search = screen.getByPlaceholderText(/Search employee/i);
    fireEvent.change(search, { target: { value: employees[0].lastName } });
    // At least one row hidden — the count line no longer shows the full roster.
    expect(
      screen.queryByText(`Showing ${employees.length} of ${employees.length} employees`),
    ).not.toBeInTheDocument();
    expect(screen.getByText(employees[0].fullName)).toBeInTheDocument();
  });

  it("generates a government form as a downloadable file", () => {
    const createObjectURL = vi.fn(() => "blob:mock");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    renderPage();
    fireEvent.click(screen.getByLabelText("Generate SSS R-5 / R-3"));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("shows a full statutory breakdown when a row is opened", () => {
    renderPage();
    fireEvent.click(screen.getByText(employees[0].fullName));
    const dialog = screen.getByRole("dialog");
    // The detail dialog carries the four agencies including the BIR line.
    expect(within(dialog).getByText("BIR (Withholding Tax)")).toBeInTheDocument();
  });
});
