import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PayrollBankFilesPage from "@/pages/PayrollBankFilesPage";
import { bankFileContent, bankCreditsFor } from "@/entities/payroll";

function renderPage() {
  return render(
    <MemoryRouter>
      <PayrollBankFilesPage />
    </MemoryRouter>,
  );
}

describe("PayrollBankFilesPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("lists bank files for every payroll run, not just the current cutoff", () => {
    renderPage();
    // 5 seeded runs × 4 banks = 20 files → 20 per-row download buttons.
    const downloads = screen.getAllByRole("button", { name: /^Download / });
    expect(downloads.length).toBeGreaterThan(4);
    expect(screen.getByText(/Showing \d+ of \d+ files/)).toBeInTheDocument();
  });

  it("downloads a bank file when a row's download button is clicked", () => {
    const createObjectURL = vi.fn(() => "blob:mock");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    renderPage();
    // There are several download buttons — click the first.
    const [first] = screen.getAllByRole("button", { name: /^Download / });
    fireEvent.click(first);

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("opens the generate dialog and produces a file", () => {
    const createObjectURL = vi.fn(() => "blob:mock");
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Generate Bank File" }));

    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Generate & Download/i }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
  });

  it("renders a bank's file in that bank's format with a control total", () => {
    // BDO is a CSV with a TOTAL trailer; Landbank is fixed-width with amounts in centavos.
    const bdo = bankFileContent("BDO", bankCreditsFor("BDO"));
    expect(bdo.split("\r\n")[0]).toBe("Account Number,Amount,Employee Name");
    expect(bdo).toMatch(/\r\nTOTAL,/);

    const lbp = bankFileContent("Landbank", bankCreditsFor("Landbank"));
    expect(lbp).toMatch(/\r\nTRAILER0*\d/);
  });
});
