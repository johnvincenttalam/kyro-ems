import { lazy, type ReactElement } from "react";
import type { FeatureKey } from "@/shared/config/modules";

// Shared across all five modules — each renders its own module's content off
// the pathname. See the Guardrails section in CLAUDE.md.
const DashboardPage = lazy(() => import("@/pages/DashboardPage"));
const ReportsPage = lazy(() => import("@/pages/ReportsPage"));

// The employee master. Bound by BOTH `payroll.employees` and `hr.employees` —
// one employee record, two doors, so a Payroll-only client can still add staff
// without buying HR. See the comment on the payroll module in
// shared/config/modules.ts before changing this.
const EmployeesPage = lazy(() => import("@/pages/EmployeesPage"));

// 1. Payroll
const PayrollProjectsPage = lazy(() => import("@/pages/PayrollProjectsPage"));
const PayrollSalaryPage = lazy(() => import("@/pages/PayrollSalaryPage"));
const PayrollDtrPage = lazy(() => import("@/pages/PayrollDtrPage"));
const PayrollPage = lazy(() => import("@/pages/PayrollPage"));
const PayslipsPage = lazy(() => import("@/pages/PayslipsPage"));
const LoansPage = lazy(() => import("@/pages/LoansPage"));
const PayrollFinalPayPage = lazy(() => import("@/pages/PayrollFinalPayPage"));
const CompliancePage = lazy(() => import("@/pages/CompliancePage"));
const PayrollBankFilesPage = lazy(() => import("@/pages/PayrollBankFilesPage"));

// 2. Accounting
const AccountingAccountsPage = lazy(() => import("@/pages/AccountingAccountsPage"));
const AccountingJournalPage = lazy(() => import("@/pages/AccountingJournalPage"));
const AccountingInvoicesPage = lazy(() => import("@/pages/AccountingInvoicesPage"));
const AccountingReceivablesPage = lazy(() => import("@/pages/AccountingReceivablesPage"));
const AccountingPayablesPage = lazy(() => import("@/pages/AccountingPayablesPage"));
const AccountingExpensesPage = lazy(() => import("@/pages/AccountingExpensesPage"));
const AccountingReconciliationPage = lazy(() => import("@/pages/AccountingReconciliationPage"));
const AccountingStatementsPage = lazy(() => import("@/pages/AccountingStatementsPage"));
const AccountingBirPage = lazy(() => import("@/pages/AccountingBirPage"));
const AccountingBudgetsPage = lazy(() => import("@/pages/AccountingBudgetsPage"));

// 3. Human Resource
const HrRecruitmentPage = lazy(() => import("@/pages/HrRecruitmentPage"));
const HrOnboardingPage = lazy(() => import("@/pages/HrOnboardingPage"));
const HrLeavePage = lazy(() => import("@/pages/HrLeavePage"));
const HrPerformancePage = lazy(() => import("@/pages/HrPerformancePage"));
const HrTrainingPage = lazy(() => import("@/pages/HrTrainingPage"));
const HrOrgChartPage = lazy(() => import("@/pages/HrOrgChartPage"));
const HrDocumentsPage = lazy(() => import("@/pages/HrDocumentsPage"));
const HrCasesPage = lazy(() => import("@/pages/HrCasesPage"));
const SelfServicePage = lazy(() => import("@/pages/SelfServicePage"));
const CompanyProfilePage = lazy(() => import("@/pages/CompanyProfilePage"));

// 4. Fleet Maintenance
const FleetVehiclesPage = lazy(() => import("@/pages/FleetVehiclesPage"));
const FleetDriversPage = lazy(() => import("@/pages/FleetDriversPage"));
const FleetMaintenancePage = lazy(() => import("@/pages/FleetMaintenancePage"));
const FleetWorkOrdersPage = lazy(() => import("@/pages/FleetWorkOrdersPage"));
const FleetFuelPage = lazy(() => import("@/pages/FleetFuelPage"));
const FleetTripsPage = lazy(() => import("@/pages/FleetTripsPage"));
const FleetRenewalsPage = lazy(() => import("@/pages/FleetRenewalsPage"));

// 5. Inventory & Purchasing
const InventoryItemsPage = lazy(() => import("@/pages/InventoryItemsPage"));
const InventoryWarehousesPage = lazy(() => import("@/pages/InventoryWarehousesPage"));
const InventoryMovementsPage = lazy(() => import("@/pages/InventoryMovementsPage"));
const InventoryRequestsPage = lazy(() => import("@/pages/InventoryRequestsPage"));
const InventoryOrdersPage = lazy(() => import("@/pages/InventoryOrdersPage"));
const InventoryGrnPage = lazy(() => import("@/pages/InventoryGrnPage"));
const InventorySuppliersPage = lazy(() => import("@/pages/InventorySuppliersPage"));

/**
 * The one place a feature key binds to a page. Typing it as a total
 * Record<FeatureKey, ReactElement> means adding a feature key without a page
 * is a type error, not a blank screen at runtime.
 */
export const featurePages: Record<FeatureKey, ReactElement> = {
  "payroll.dashboard": <DashboardPage />,
  "payroll.employees": <EmployeesPage />,
  "payroll.projects": <PayrollProjectsPage />,
  "payroll.salary": <PayrollSalaryPage />,
  "payroll.dtr": <PayrollDtrPage />,
  "payroll.runs": <PayrollPage />,
  "payroll.payslips": <PayslipsPage />,
  "payroll.loans": <LoansPage />,
  "payroll.final": <PayrollFinalPayPage />,
  "payroll.compliance": <CompliancePage />,
  "payroll.bankfiles": <PayrollBankFilesPage />,
  "payroll.reports": <ReportsPage />,

  "accounting.dashboard": <DashboardPage />,
  "accounting.accounts": <AccountingAccountsPage />,
  "accounting.journal": <AccountingJournalPage />,
  "accounting.invoices": <AccountingInvoicesPage />,
  "accounting.receivables": <AccountingReceivablesPage />,
  "accounting.payables": <AccountingPayablesPage />,
  "accounting.expenses": <AccountingExpensesPage />,
  "accounting.reconciliation": <AccountingReconciliationPage />,
  "accounting.statements": <AccountingStatementsPage />,
  "accounting.bir": <AccountingBirPage />,
  "accounting.budgets": <AccountingBudgetsPage />,
  "accounting.reports": <ReportsPage />,

  "hr.dashboard": <DashboardPage />,
  "hr.employees": <EmployeesPage />,
  "hr.recruitment": <HrRecruitmentPage />,
  "hr.onboarding": <HrOnboardingPage />,
  "hr.leave": <HrLeavePage />,
  "hr.performance": <HrPerformancePage />,
  "hr.training": <HrTrainingPage />,
  "hr.orgchart": <HrOrgChartPage />,
  "hr.documents": <HrDocumentsPage />,
  "hr.cases": <HrCasesPage />,
  "hr.selfservice": <SelfServicePage />,
  "hr.company": <CompanyProfilePage />,
  "hr.reports": <ReportsPage />,

  "fleet.dashboard": <DashboardPage />,
  "fleet.vehicles": <FleetVehiclesPage />,
  "fleet.drivers": <FleetDriversPage />,
  "fleet.maintenance": <FleetMaintenancePage />,
  "fleet.workorders": <FleetWorkOrdersPage />,
  "fleet.fuel": <FleetFuelPage />,
  "fleet.trips": <FleetTripsPage />,
  "fleet.renewals": <FleetRenewalsPage />,
  "fleet.reports": <ReportsPage />,

  "inventory.dashboard": <DashboardPage />,
  "inventory.items": <InventoryItemsPage />,
  "inventory.warehouses": <InventoryWarehousesPage />,
  "inventory.movements": <InventoryMovementsPage />,
  "inventory.requests": <InventoryRequestsPage />,
  "inventory.orders": <InventoryOrdersPage />,
  "inventory.grn": <InventoryGrnPage />,
  "inventory.suppliers": <InventorySuppliersPage />,
  "inventory.reports": <ReportsPage />,
};
