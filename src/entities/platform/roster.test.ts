import { describe, it, expect, beforeEach, vi } from "vitest";

const STORAGE_KEY = "app_platform_roster";

describe("roster store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("seeds exactly the three accounts that can sign in", async () => {
    const { getRoster } = await import("./roster");
    expect(getRoster().map((u) => u.email)).toEqual([
      "owner@demo.com",
      "hr@demo.com",
      "staff@demo.com",
    ]);
  });

  // The whole point of the store: a grant edited in Users & Roles is the grant
  // that account signs in with. Before it existed, the page held its edits in
  // component state and the session read a hardcoded list — the switches moved
  // and nothing happened.
  it("hands an edited grant back to the next sign-in", async () => {
    const { setUserGrants, grantsForEmail } = await import("./roster");

    expect(grantsForEmail("hr@demo.com", [])).toEqual(["hr"]);

    setUserGrants("hr@demo.com", ["hr", "payroll"]);

    expect(grantsForEmail("hr@demo.com", [])).toEqual(["hr", "payroll"]);
  });

  it("revokes down to nothing — an empty grant is an edit, not a missing one", async () => {
    const { setUserGrants, grantsForEmail } = await import("./roster");
    setUserGrants("owner@demo.com", []);
    // Not the seeded five: an explicit empty list must survive the ?? fallback.
    expect(grantsForEmail("owner@demo.com", ["payroll"])).toEqual([]);
  });

  it("matches the address case-insensitively — email is the join key", async () => {
    const { setUserGrants, grantsForEmail } = await import("./roster");
    setUserGrants("HR@Demo.com", ["inventory"]);
    expect(grantsForEmail("hr@demo.com", [])).toEqual(["inventory"]);
  });

  it("falls back to what the backend said for an address it doesn't administer", async () => {
    const { grantsForEmail } = await import("./roster");
    expect(grantsForEmail("someone@else.com", ["payroll"])).toEqual(["payroll"]);
  });

  it("survives a reload — the edit is persisted, not in memory", async () => {
    const { setUserGrants } = await import("./roster");
    setUserGrants("staff@demo.com", ["payroll"]);

    vi.resetModules();
    const reloaded = await import("./roster");

    expect(reloaded.grantsForEmail("staff@demo.com", [])).toEqual(["payroll"]);
    expect(
      reloaded.getRoster().find((u) => u.email === "staff@demo.com")?.grantedModules,
    ).toEqual(["payroll"]);
  });

  it("falls back to the seed when storage holds malformed JSON", async () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const { grantsForEmail } = await import("./roster");
    expect(grantsForEmail("hr@demo.com", [])).toEqual(["hr"]);
  });

  it("falls back to the seed when storage holds valid JSON of the wrong shape", async () => {
    localStorage.setItem(STORAGE_KEY, '{"grants":"payroll,hr"}');
    const { getRoster, grantsForEmail } = await import("./roster");
    expect(grantsForEmail("hr@demo.com", [])).toEqual(["hr"]);
    expect(getRoster()).toHaveLength(3);
  });

  it("adds an invited user to the roster with their grants", async () => {
    const { addInvitedUser, getRoster, grantsForEmail } = await import("./roster");
    addInvitedUser({
      id: "USR-04",
      name: "New Hire",
      email: "new@acme.com.ph",
      initials: "NH",
      hue: 200,
      role: "Member",
      status: "invited",
      lastActive: "2026-07-14T00:00:00",
      grantedModules: ["inventory"],
    });

    expect(getRoster()).toHaveLength(4);
    expect(grantsForEmail("new@acme.com.ph", [])).toEqual(["inventory"]);
  });
});
