import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { setCurrentUser, clearCurrentUser } from "@/entities/user";
import type { AuthUser } from "@/shared/lib/api";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";
import { openPalette, closePalette } from "@/shared/lib/command-palette";
import { CommandPalette } from "@/widgets/command-palette/ui/CommandPalette";

const baseUser: Omit<AuthUser, "grantedModules"> = {
  id: "u1",
  name: "Test",
  email: "t@example.com",
  role: "Member",
  companyId: "c1",
};

function renderPalette() {
  return render(
    <MemoryRouter>
      <CommandPalette />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentUser();
  clearCurrentCompany();
  openPalette();
});

afterEach(() => {
  closePalette();
});

describe("CommandPalette", () => {
  it("only offers commands for modules the user can open", async () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll", "hr", "accounting"],
      subscribedFeatures: [
        "payroll.dashboard",
        "payroll.runs",
        "payroll.payslips",
        "payroll.loans",
        "payroll.compliance",
        "payroll.reports",
        "hr.dashboard",
        "hr.employees",
        "hr.company",
        "hr.reports",
        "accounting.dashboard",
        "accounting.accounts",
        "accounting.journal",
        "accounting.reports",
      ],
    });

    renderPalette();

    // Human Resource and Accounting are subscribed by the company but not
    // granted to this user, so getModuleAccess is not "open" for them — no
    // commands at all.
    expect(screen.getByText("Payroll Management · Payroll Processing")).toBeInTheDocument();
    expect(screen.queryByText(/^Human Resource Management ·/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Accounting Management ·/)).not.toBeInTheDocument();
  });

  it("labels commands with their owning module so same-named pages are unambiguous", async () => {
    const user = userEvent.setup();
    setCurrentUser({
      ...baseUser,
      grantedModules: ["payroll", "hr", "accounting"],
    });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll", "hr", "accounting"],
      subscribedFeatures: [
        "payroll.dashboard",
        "payroll.runs",
        "payroll.reports",
        "hr.dashboard",
        "hr.reports",
        "accounting.dashboard",
        "accounting.reports",
      ],
    });

    renderPalette();

    // Every module has a page literally called "Reports" — the module prefix is
    // the only thing telling the three apart.
    await user.type(screen.getByPlaceholderText(/type a command/i), "reports");

    expect(screen.getByText("Payroll Management · Reports")).toBeInTheDocument();
    expect(screen.getByText("Human Resource Management · Reports")).toBeInTheDocument();
    expect(screen.getByText("Accounting Management · Reports")).toBeInTheDocument();
  });

  it("has a Switch system command pointing at /modules", () => {
    setCurrentUser({ ...baseUser, grantedModules: [] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: [],
      subscribedFeatures: [],
    });

    renderPalette();

    expect(screen.getByText("Switch system")).toBeInTheDocument();
  });

  it("does not offer a command for an unsubscribed feature", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      // Payroll module is open, but "payroll.loans" itself isn't subscribed.
      subscribedFeatures: ["payroll.dashboard", "payroll.runs"],
    });

    renderPalette();

    expect(screen.getByText("Payroll Management · Payroll Processing")).toBeInTheDocument();
    expect(screen.queryByText("Payroll Management · Loans & Advances")).not.toBeInTheDocument();
  });
});
