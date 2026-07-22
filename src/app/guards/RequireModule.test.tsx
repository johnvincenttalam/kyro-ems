import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { setCurrentUser, clearCurrentUser } from "@/entities/user";
import type { AuthUser } from "@/shared/lib/api";
import { setCurrentCompany, clearCurrentCompany } from "@/entities/company";
import { getModule } from "@/shared/config/modules";
import { RequireModule } from "@/app/guards/RequireModule";

const payroll = getModule("payroll")!;

const baseUser: Omit<AuthUser, "grantedModules"> = {
  id: "u1",
  name: "Test",
  email: "t@example.com",
  role: "Member",
  companyId: "c1",
};

function renderGuard() {
  return render(
    <MemoryRouter>
      <RequireModule module={payroll}>
        <div>WORKSPACE</div>
      </RequireModule>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  clearCurrentUser();
  clearCurrentCompany();
});

describe("RequireModule", () => {
  it("renders the workspace when subscribed and granted", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: [],
    });
    renderGuard();
    expect(screen.getByText("WORKSPACE")).toBeInTheDocument();
  });

  it("renders not-subscribed instead of the workspace", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: [],
      subscribedFeatures: [],
    });
    renderGuard();
    expect(screen.queryByText("WORKSPACE")).not.toBeInTheDocument();
    expect(screen.getByText(/hasn't subscribed/i)).toBeInTheDocument();
  });

  it("renders no-access instead of the workspace", () => {
    setCurrentUser({ ...baseUser, grantedModules: [] });
    setCurrentCompany({
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: [],
    });
    renderGuard();
    expect(screen.queryByText("WORKSPACE")).not.toBeInTheDocument();
    expect(screen.getByText(/administrator/i)).toBeInTheDocument();
  });

  it("denies when there is no company at all", () => {
    setCurrentUser({ ...baseUser, grantedModules: ["payroll"] });
    renderGuard();
    expect(screen.queryByText("WORKSPACE")).not.toBeInTheDocument();
    expect(screen.getByText(/hasn't subscribed/i)).toBeInTheDocument();
  });
});
