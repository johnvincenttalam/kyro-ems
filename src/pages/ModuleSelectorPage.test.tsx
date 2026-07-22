import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { setCurrentUser, clearCurrentUser } from "@/entities/user";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";
import { clearToken, type AuthUser } from "@/shared/lib/api";
import { toast } from "@/shared/lib/toast";
import ModuleSelectorPage from "@/pages/ModuleSelectorPage";

const baseUser: Omit<AuthUser, "grantedModules"> = {
  id: "u1",
  name: "Test",
  email: "t@example.com",
  role: "Member",
  companyId: "c1",
};

function renderPage() {
  return render(
    <MemoryRouter>
      <ModuleSelectorPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentUser();
  clearCurrentCompany();
  clearToken();
  vi.restoreAllMocks();
});

describe("ModuleSelectorPage", () => {
  it("renders an open card as a link, and locked cards as non-links with per-card denial copy", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll", "hr"],
      subscribedFeatures: [],
    });
    renderPage();

    expect(screen.getByRole("link", { name: /payroll/i })).toHaveAttribute(
      "href",
      "/m/payroll/dashboard",
    );
    expect(screen.queryByRole("link", { name: /^human resource/i })).not.toBeInTheDocument();

    // Human Resource: subscribed by the company but not granted to this user
    // -> "no-access".
    const hrCard = screen.getByText("Human Resource Management").closest('[role="button"]');
    expect(hrCard).not.toBeNull();
    expect(
      within(hrCard as HTMLElement).getByText(/contact your administrator/i),
    ).toBeInTheDocument();
    expect(
      within(hrCard as HTMLElement).queryByText(/not subscribed/i),
    ).not.toBeInTheDocument();

    // Fleet Maintenance: the company never bought it -> "not-subscribed".
    const fleetCard = screen.getByText("Fleet Management").closest('[role="button"]');
    expect(fleetCard).not.toBeNull();
    expect(
      within(fleetCard as HTMLElement).getByText(/not subscribed/i),
    ).toBeInTheDocument();
    expect(
      within(fleetCard as HTMLElement).queryByText(/contact your administrator/i),
    ).not.toBeInTheDocument();
  });

  it("shows the empty state when no module is accessible", () => {
    setCurrentUser({ ...baseUser, grantedModules: [] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: [],
      subscribedFeatures: [],
    });
    renderPage();

    expect(screen.getByText(/no systems available/i)).toBeInTheDocument();
  });

  // Sign-out moved off this page and into the shared AccountMenu in the header
  // (see AccountMenu.test.tsx) — a destructive action doesn't belong as a
  // top-level button on the screen you land on.

  it("filters the grid by search, matching on name", async () => {
    const user = userEvent.setup();
    setCurrentUser({ ...baseUser, grantedModules: ["payroll", "hr"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll", "hr"],
      subscribedFeatures: [],
    });
    renderPage();

    expect(screen.getByRole("link", { name: /payroll/i })).toBeInTheDocument();
    expect(screen.getByText("Human Resource Management")).toBeInTheDocument();

    await user.type(screen.getByRole("searchbox", { name: /search systems/i }), "payroll");

    expect(screen.getByRole("link", { name: /payroll/i })).toBeInTheDocument();
    expect(screen.queryByText("Human Resource Management")).not.toBeInTheDocument();
  });

  it("hides locked systems behind the Open filter, and open ones behind Locked", async () => {
    const user = userEvent.setup();
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      // Payroll: subscribed + granted -> open. HR: subscribed, not granted -> locked.
      subscribedModules: ["payroll", "hr"],
      subscribedFeatures: [],
    });
    renderPage();

    await user.click(screen.getByRole("radio", { name: /^open/i }));
    expect(screen.getByRole("link", { name: /payroll/i })).toBeInTheDocument();
    expect(screen.queryByText("Human Resource Management")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /^locked/i }));
    expect(screen.getByText("Human Resource Management")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /payroll/i })).not.toBeInTheDocument();
  });

  it('tells the user a search found nothing, rather than claiming they have no systems', async () => {
    const user = userEvent.setup();
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: [],
    });
    renderPage();

    await user.type(screen.getByRole("searchbox", { name: /search systems/i }), "zzzz");

    expect(screen.getByText(/no systems match your search/i)).toBeInTheDocument();
    // The account-level empty state must NOT fire here — this user does have a
    // system; they just typed something that matches nothing.
    expect(screen.queryByText(/no systems available/i)).not.toBeInTheDocument();
  });

  it("raises a toast when a locked card is activated via the keyboard", async () => {
    const user = userEvent.setup();
    const warningSpy = vi.spyOn(toast, "warning");

    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll", "hr"],
      subscribedFeatures: [],
    });
    renderPage();

    const hrCard = screen.getByText("Human Resource Management").closest('[role="button"]') as HTMLElement;
    hrCard.focus();
    await user.keyboard("{Enter}");

    expect(warningSpy).toHaveBeenCalledTimes(1);
    expect(warningSpy).toHaveBeenCalledWith({
      title: "Human Resource Management",
      description: expect.stringMatching(/contact your administrator/i),
    });
  });
});
