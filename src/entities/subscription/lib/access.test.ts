import { describe, it, expect } from "vitest";
import type { AuthUser } from "@/shared/lib/api";
import type { Company } from "@/entities/company";
import { getModuleAccess, isFeatureSubscribed } from "@/entities/subscription";

const user = (grantedModules: AuthUser["grantedModules"]): AuthUser => ({
  id: "u1",
  name: "Test",
  email: "t@example.com",
  role: "Member",
  companyId: "c1",
  grantedModules,
});

const company = (
  subscribedModules: Company["subscribedModules"],
  subscribedFeatures: Company["subscribedFeatures"] = [],
): Company => ({
  id: "c1",
  name: "Acme",
  subscribedModules,
  subscribedFeatures,
});

describe("getModuleAccess", () => {
  it("opens when the company subscribed AND the user was granted", () => {
    expect(getModuleAccess(user(["payroll"]), company(["payroll"]), "payroll")).toEqual({
      state: "open",
    });
  });

  it("denies with no-access when subscribed but not granted", () => {
    expect(getModuleAccess(user([]), company(["payroll"]), "payroll")).toEqual({
      state: "no-access",
    });
  });

  it("denies with not-subscribed when granted but the company did not subscribe", () => {
    expect(getModuleAccess(user(["payroll"]), company([]), "payroll")).toEqual({
      state: "not-subscribed",
    });
  });

  it("prefers not-subscribed when BOTH gates fail", () => {
    expect(getModuleAccess(user([]), company([]), "payroll")).toEqual({
      state: "not-subscribed",
    });
  });

  it("denies when there is no company — never fails open", () => {
    expect(getModuleAccess(user(["payroll"]), null, "payroll")).toEqual({
      state: "not-subscribed",
    });
  });

  it("denies without throwing when the company is malformed (missing subscribedModules)", () => {
    const malformed = { id: "c1" } as unknown as Company;
    expect(() => getModuleAccess(user(["payroll"]), malformed, "payroll")).not.toThrow();
    expect(getModuleAccess(user(["payroll"]), malformed, "payroll")).toEqual({
      state: "not-subscribed",
    });
  });

  it("denies rather than substring-matching when subscribedModules is a string", () => {
    const malformed = {
      id: "c1",
      subscribedModules: "payroll,hr",
    } as unknown as Company;
    expect(getModuleAccess(user(["payroll"]), malformed, "payroll")).toEqual({
      state: "not-subscribed",
    });
  });

  it("denies without throwing when subscribedModules is a number", () => {
    const malformed = { id: "c1", subscribedModules: 5 } as unknown as Company;
    expect(() => getModuleAccess(user(["payroll"]), malformed, "payroll")).not.toThrow();
    expect(getModuleAccess(user(["payroll"]), malformed, "payroll")).toEqual({
      state: "not-subscribed",
    });
  });

  it("denies without throwing when subscribedModules is a plain object", () => {
    const malformed = { id: "c1", subscribedModules: {} } as unknown as Company;
    expect(() => getModuleAccess(user(["payroll"]), malformed, "payroll")).not.toThrow();
    expect(getModuleAccess(user(["payroll"]), malformed, "payroll")).toEqual({
      state: "not-subscribed",
    });
  });
});

describe("isFeatureSubscribed", () => {
  it("is true when the feature is in the company's list", () => {
    expect(isFeatureSubscribed(company(["payroll"], ["payroll.runs"]), "payroll.runs")).toBe(true);
  });

  it("is false when the feature is absent", () => {
    expect(isFeatureSubscribed(company(["payroll"], []), "payroll.runs")).toBe(false);
  });

  it("is false when there is no company", () => {
    expect(isFeatureSubscribed(null, "payroll.runs")).toBe(false);
  });

  it("is false without throwing when the company is malformed (missing subscribedFeatures)", () => {
    const malformed = { id: "c1", subscribedModules: ["payroll"] } as unknown as Company;
    expect(() => isFeatureSubscribed(malformed, "payroll.runs")).not.toThrow();
    expect(isFeatureSubscribed(malformed, "payroll.runs")).toBe(false);
  });

  it("is false without throwing when subscribedFeatures is a number", () => {
    const malformed = {
      id: "c1",
      subscribedModules: ["payroll"],
      subscribedFeatures: 5,
    } as unknown as Company;
    expect(() => isFeatureSubscribed(malformed, "payroll.runs")).not.toThrow();
    expect(isFeatureSubscribed(malformed, "payroll.runs")).toBe(false);
  });

  it("is false without throwing when subscribedFeatures is a string", () => {
    const malformed = {
      id: "c1",
      subscribedModules: ["payroll"],
      subscribedFeatures: "payroll.runs",
    } as unknown as Company;
    expect(() => isFeatureSubscribed(malformed, "payroll.runs")).not.toThrow();
    expect(isFeatureSubscribed(malformed, "payroll.runs")).toBe(false);
  });
});
