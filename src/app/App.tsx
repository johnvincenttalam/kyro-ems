import { lazy, Suspense, type ReactElement } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { getToken } from "@/shared/lib/api";
import { modules } from "@/shared/config/modules";
import { settingsNav, SETTINGS_DEFAULT_PATH } from "@/shared/config/settings";
import { AppLayout } from "@/app/layouts/AppLayout";
import { PlainLayout } from "@/app/layouts/PlainLayout";
import { RequireModule } from "@/app/guards/RequireModule";
import { RequireFeature } from "@/app/guards/RequireFeature";
import { RequireRole } from "@/app/guards/RequireRole";
import { featurePages } from "@/app/feature-pages";
import { settingsPages } from "@/app/settings-pages";
import { PlaceholderPage } from "@/pages/placeholder";

// Lazy-load the auth screens and secondary pages so the first paint stays light.
const SignInPage = lazy(() => import("@/pages/SignInPage"));
const RegisterPage = lazy(() => import("@/pages/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("@/pages/ForgotPasswordPage"));
const ModuleSelectorPage = lazy(() => import("@/pages/ModuleSelectorPage"));

/** Fallback used while an authed page's lazy chunk downloads. */
const pageFallback = <div className="min-h-[40vh]" />;

const lazyPage = (el: ReactElement) => (
  <Suspense fallback={pageFallback}>{el}</Suspense>
);

/** Full-screen fallback used while an auth screen's chunk downloads. */
const authFallback = <div className="min-h-screen bg-background" />;

/** Gates the app behind a signed-in session. */
function RequireAuth({ children }: { children: ReactElement }) {
  return getToken() ? children : <Navigate to="/sign-in" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route
        path="/sign-in"
        element={<Suspense fallback={authFallback}><SignInPage /></Suspense>}
      />
      <Route
        path="/register"
        element={<Suspense fallback={authFallback}><RegisterPage /></Suspense>}
      />
      <Route
        path="/forgot-password"
        element={<Suspense fallback={authFallback}><ForgotPasswordPage /></Suspense>}
      />

      {/* Post-login landing: pick a system. Outside the module shell — the
          sidebar projects the active module, and here there isn't one. */}
      <Route
        element={
          <RequireAuth>
            <PlainLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/modules" replace />} />
        <Route path="modules" element={<ModuleSelectorPage />} />
      </Route>

      {/* Authenticated app shell */}
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        {/* One workspace subtree per module, generated from the registry. */}
        {modules.map((m) => (
          <Route
            key={m.key}
            path={`m/${m.key}`}
            element={
              <RequireModule module={m}>
                <Outlet />
              </RequireModule>
            }
          >
            <Route index element={<Navigate to={m.defaultPath} replace />} />
            {m.nav.map((item) => (
              <Route
                key={item.feature}
                path={item.path}
                element={lazyPage(
                  <RequireFeature module={m} feature={item.feature}>
                    {featurePages[item.feature]}
                  </RequireFeature>,
                )}
              />
            ))}
          </Route>
        ))}

        {/* Settings — a pseudo-module: its own sidebar nav and one route per
            section, generated from `settingsNav` exactly the way a module's
            routes are generated from its `nav`. Deliberately NOT behind
            RequireModule/RequireFeature: a user granted zero systems must still
            be able to change their own password.

            It IS behind RequireRole where the section administers the *account*
            rather than the person — billing, the user roster, the audit trail.
            The gate is the item's own `minRole`, so a section's permissions are
            declared once, in the registry the sidebar and palette read too. */}
        <Route path="settings">
          <Route
            index
            element={<Navigate to={SETTINGS_DEFAULT_PATH} replace />}
          />
          {settingsNav.map((item) => {
            const page = lazyPage(settingsPages[item.section]);
            return (
              <Route
                key={item.section}
                path={item.path}
                element={
                  item.minRole ? (
                    <RequireRole minRole={item.minRole} section={item.label}>
                      {page}
                    </RequireRole>
                  ) : (
                    page
                  )
                }
              />
            );
          })}
        </Route>
        <Route
          path="*"
          element={
            <PlaceholderPage
              title="Page not found"
              description="The page you were looking for doesn't exist."
            />
          }
        />
      </Route>
    </Routes>
  );
}
