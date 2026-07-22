import { describe, it, expect, beforeEach, vi } from "vitest";

const STORAGE_KEY = "app_current_company";

describe("company store — read()", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("returns null when localStorage holds malformed JSON", async () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    const { getCurrentCompany } = await import("./model");
    expect(getCurrentCompany()).toBeNull();
  });

  it("returns null when localStorage holds valid JSON of the wrong shape", async () => {
    localStorage.setItem(STORAGE_KEY, '{"id":"c1"}');
    const { getCurrentCompany } = await import("./model");
    expect(getCurrentCompany()).toBeNull();
  });

  it("returns the company when localStorage holds a well-formed Company", async () => {
    const company = {
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: ["payroll.runs"],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(company));
    const { getCurrentCompany } = await import("./model");
    expect(getCurrentCompany()).toEqual(company);
  });
});

describe("company store — setCurrentCompany()", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("denies (clears to null) and persists nothing when given a wrong-shape company", async () => {
    const { setCurrentCompany, getCurrentCompany } = await import("./model");
    const malformed = {
      id: "c1",
      name: "Acme",
      subscribedModules: "payroll,hr",
      subscribedFeatures: "payroll.runs",
    } as unknown as import("@/entities/company").Company;

    setCurrentCompany(malformed);

    expect(getCurrentCompany()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("stores a well-formed company normally", async () => {
    const { setCurrentCompany, getCurrentCompany } = await import("./model");
    const company: import("@/entities/company").Company = {
      id: "c1",
      name: "Acme",
      subscribedModules: ["payroll"],
      subscribedFeatures: ["payroll.runs"],
    };

    setCurrentCompany(company);

    expect(getCurrentCompany()).toEqual(company);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")).toEqual(company);
  });
});
