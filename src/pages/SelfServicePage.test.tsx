import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import SelfServicePage from "@/pages/SelfServicePage";

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/m/hr/self-service"]}>
      <SelfServicePage />
    </MemoryRouter>,
  );
}

/**
 * Self-service used to be its own module, with payslips / attendance / requests
 * as three routes. The proposal folds it into Human Resource as a single nav
 * item, so the three are tabs now — but the thing these tests guard is
 * unchanged: switching tabs must actually swap the content, and the payslip's
 * monetary figures must not bleed into the other two.
 */
describe("SelfServicePage", () => {
  it("lands on My Payslips", () => {
    renderPage();

    expect(screen.getByText("Latest Payslip")).toBeInTheDocument();
    expect(screen.getByText("Net Pay")).toBeInTheDocument();
    expect(screen.getByText("Withholding Tax")).toBeInTheDocument();
  });

  it("swaps to My Attendance, leaving none of the payslip's monetary figures behind", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("radio", { name: "My Attendance" }));

    expect(screen.getByText("This Period")).toBeInTheDocument();
    expect(screen.getByText("Leave Balances")).toBeInTheDocument();

    // The failure this test exists to catch: the page rendering its payslip
    // content regardless of which view is selected, leaking net pay / SSS /
    // withholding tax into the other two.
    expect(screen.queryByText("Latest Payslip")).not.toBeInTheDocument();
    expect(screen.queryByText("Net Pay")).not.toBeInTheDocument();
    expect(screen.queryByText("Gross Pay")).not.toBeInTheDocument();
    expect(screen.queryByText("Withholding Tax")).not.toBeInTheDocument();
    expect(screen.queryByText(/₱/)).not.toBeInTheDocument();
  });

  it("swaps to My Requests, leaving neither the payslip nor the attendance content behind", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("radio", { name: "My Requests" }));

    expect(screen.getByText("My Requests & Loans")).toBeInTheDocument();

    expect(screen.queryByText("Latest Payslip")).not.toBeInTheDocument();
    expect(screen.queryByText("Net Pay")).not.toBeInTheDocument();
    expect(screen.queryByText("This Period")).not.toBeInTheDocument();
    expect(screen.queryByText("Leave Balances")).not.toBeInTheDocument();
  });

  it("marks exactly one tab as the checked radio", async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByRole("radio", { name: "My Payslips" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "My Requests" }));

    expect(screen.getByRole("radio", { name: "My Requests" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "My Payslips" })).not.toBeChecked();
  });
});
