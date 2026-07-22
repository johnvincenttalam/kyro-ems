import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { setCurrentUser, clearCurrentUser } from "@/entities/user";
import type { AuthUser } from "@/shared/lib/api";
import { RequireRole } from "@/app/guards/RequireRole";

const baseUser: Omit<AuthUser, "role"> = {
  id: "u1",
  name: "Test",
  email: "t@example.com",
  companyId: "c1",
  grantedModules: [],
};

function renderGuard() {
  return render(
    <MemoryRouter>
      <RequireRole minRole="Admin" section="Users & Roles">
        <p>the roster</p>
      </RequireRole>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentUser();
});

describe("RequireRole", () => {
  it("lets the exact role through", () => {
    setCurrentUser({ ...baseUser, role: "Admin" });
    renderGuard();
    expect(screen.getByText("the roster")).toBeInTheDocument();
  });

  it("lets a more privileged role through", () => {
    setCurrentUser({ ...baseUser, role: "Owner" });
    renderGuard();
    expect(screen.getByText("the roster")).toBeInTheDocument();
  });

  // The bug this guard exists for: the HR officer demo account (a Manager)
  // could open Users & Roles and Billing, because nothing gated on the role.
  it("denies a less privileged role, in place, without rendering the section", () => {
    setCurrentUser({ ...baseUser, role: "Manager" });
    renderGuard();
    expect(screen.queryByText("the roster")).not.toBeInTheDocument();
    expect(screen.getByText(/Users & Roles is for Admins/i)).toBeInTheDocument();
  });

  // A role off the wire is a string; an unrecognised one must land on the LEAST
  // privileged role, not sail through an unchecked comparison.
  it("denies when the role is malformed rather than failing open", () => {
    setCurrentUser({ ...baseUser, role: "owner" as AuthUser["role"] });
    renderGuard();
    expect(screen.queryByText("the roster")).not.toBeInTheDocument();
  });
});
