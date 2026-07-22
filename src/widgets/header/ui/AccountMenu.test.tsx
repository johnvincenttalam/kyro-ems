import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import {
  setCurrentUser,
  clearCurrentUser,
  getCurrentUser,
} from "@/entities/user";
import {
  setCurrentCompany,
  clearCurrentCompany,
  getCurrentCompany,
} from "@/entities/company";
import { getToken, setToken, clearToken } from "@/shared/lib/api";
import { AccountMenu } from "@/widgets/header/ui/AccountMenu";

function renderMenu() {
  return render(
    <MemoryRouter>
      <AccountMenu />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentUser();
  clearCurrentCompany();
  clearToken();
});

describe("AccountMenu", () => {
  it("clears the token, user, and company on sign out", async () => {
    const user = userEvent.setup();

    setToken("test-token-123");
    setCurrentUser({
      id: "u1",
      name: "Test",
      email: "t@example.com",
      role: "Member",
      companyId: "c1",
      grantedModules: ["payroll"],
    });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: [],
    });
    renderMenu();

    // Sanity check: there is something real to clear.
    expect(getToken()).toBe("test-token-123");
    expect(getCurrentUser().grantedModules).toEqual(["payroll"]);
    expect(getCurrentCompany()).not.toBeNull();

    await user.click(screen.getByRole("button", { name: /open account menu/i }));
    await user.click(await screen.findByRole("menuitem", { name: /sign out/i }));

    expect(getToken()).toBeNull();
    expect(getCurrentUser().grantedModules).toEqual([]);
    expect(getCurrentCompany()).toBeNull();
  });

  it("keeps sign out behind the menu rather than on the page", async () => {
    const user = userEvent.setup();
    setCurrentUser({
      id: "u1",
      name: "Test",
      email: "t@example.com",
      role: "Member",
      companyId: "c1",
      grantedModules: [],
    });
    renderMenu();

    // Closed: nothing destructive is one stray click away.
    expect(screen.queryByRole("menuitem", { name: /sign out/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /open account menu/i }));

    expect(await screen.findByRole("menuitem", { name: /sign out/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /settings/i })).toBeInTheDocument();
  });
});
