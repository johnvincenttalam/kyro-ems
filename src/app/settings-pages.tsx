import { lazy, type ReactElement } from "react";
import type { SettingsSection } from "@/shared/config/settings";

const ProfileSettingsPage = lazy(() => import("@/pages/settings/ProfileSettingsPage"));
const AppearanceSettingsPage = lazy(() => import("@/pages/settings/AppearanceSettingsPage"));
const NotificationsSettingsPage = lazy(() => import("@/pages/settings/NotificationsSettingsPage"));
const CompanySettingsPage = lazy(() => import("@/pages/settings/CompanySettingsPage"));
const BillingSettingsPage = lazy(() => import("@/pages/settings/BillingSettingsPage"));
const UsersSettingsPage = lazy(() => import("@/pages/settings/UsersSettingsPage"));
const AuditSettingsPage = lazy(() => import("@/pages/settings/AuditSettingsPage"));
const SecuritySettingsPage = lazy(() => import("@/pages/settings/SecuritySettingsPage"));

/**
 * The one place a settings section binds to a page — the same guardrail as
 * `feature-pages.tsx`, for the same reason. Typing it as a total
 * `Record<SettingsSection, ReactElement>` means adding a section to
 * `shared/config/settings.ts` without writing its page is a compile error, not
 * a nav row that leads to a blank screen.
 */
export const settingsPages: Record<SettingsSection, ReactElement> = {
  profile: <ProfileSettingsPage />,
  appearance: <AppearanceSettingsPage />,
  notifications: <NotificationsSettingsPage />,
  company: <CompanySettingsPage />,
  billing: <BillingSettingsPage />,
  users: <UsersSettingsPage />,
  audit: <AuditSettingsPage />,
  security: <SecuritySettingsPage />,
};
