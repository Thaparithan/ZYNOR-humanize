import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider } from './contexts/AuthContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { AppLayout } from './components/layout/AppLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { RequireAuth, RequireAdmin } from './components/layout/RouteGuards';

// Public Pages (9)
import { LandingPage } from './pages/public/LandingPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { LoginPage } from './pages/public/LoginPage';
import { VerifyTwoFactorPage } from './pages/public/VerifyTwoFactorPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { PricingPage } from './pages/public/PricingPage';
import { FaqPage } from './pages/public/FaqPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { TermsPage } from './pages/public/TermsPage';

// Lazy-loaded App Pages (14) for faster initial bundle performance
const OnboardingPage = lazy(() =>
  import('./pages/app/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const ApiLearningPage = lazy(() =>
  import('./pages/app/ApiLearningPage').then((m) => ({ default: m.ApiLearningPage }))
);
const ProvidersPage = lazy(() =>
  import('./pages/app/ProvidersPage').then((m) => ({ default: m.ProvidersPage }))
);
const ApiKeysPage = lazy(() =>
  import('./pages/app/ApiKeysPage').then((m) => ({ default: m.ApiKeysPage }))
);
const ModelsPage = lazy(() =>
  import('./pages/app/ModelsPage').then((m) => ({ default: m.ModelsPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/app/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const HumanizerStudioPage = lazy(() =>
  import('./pages/app/HumanizerStudioPage').then((m) => ({ default: m.HumanizerStudioPage }))
);
const UsageMonitorPage = lazy(() =>
  import('./pages/app/UsageMonitorPage').then((m) => ({ default: m.UsageMonitorPage }))
);
const RoutingHistoryPage = lazy(() =>
  import('./pages/app/RoutingHistoryPage').then((m) => ({ default: m.RoutingHistoryPage }))
);
const HistoryPage = lazy(() =>
  import('./pages/app/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/app/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/app/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/app/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const HelpPage = lazy(() =>
  import('./pages/app/HelpPage').then((m) => ({ default: m.HelpPage }))
);

// Lazy-loaded Admin Pages (10)
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminVerifyPage = lazy(() =>
  import('./pages/admin/AdminVerifyPage').then((m) => ({ default: m.AdminVerifyPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminUsagePage = lazy(() =>
  import('./pages/admin/AdminUsagePage').then((m) => ({ default: m.AdminUsagePage }))
);
const AdminSystemPage = lazy(() =>
  import('./pages/admin/AdminSystemPage').then((m) => ({ default: m.AdminSystemPage }))
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminAnnouncementsPage = lazy(() =>
  import('./pages/admin/AdminAnnouncementsPage').then((m) => ({ default: m.AdminAnnouncementsPage }))
);
const AdminSecurityPage = lazy(() =>
  import('./pages/admin/AdminSecurityPage').then((m) => ({ default: m.AdminSecurityPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-brand-primary" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* PUBLIC ROUTES (1–9) */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/verify" element={<VerifyTwoFactorPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
        </Route>

        {/* FIRST-TIME ONBOARDING (10) */}
        <Route
          path="/onboarding"
          element={
            <RequireAuth allowUnverifiedEmail>
              <OnboardingPage />
            </RequireAuth>
          }
        />

        {/* USER APPLICATION ROUTES (11–21 + Routing History & Help) */}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="api-learning" element={<ApiLearningPage />} />
          <Route path="providers" element={<ProvidersPage />} />
          <Route path="api-keys" element={<ApiKeysPage />} />
          <Route path="models" element={<ModelsPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="humanizer" element={<HumanizerStudioPage />} />
          <Route path="usage" element={<UsageMonitorPage />} />
          <Route path="routing-history" element={<RoutingHistoryPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="help" element={<HelpPage />} />
        </Route>

        {/* ADMIN AUTH ROUTES (22–23) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/verify" element={<AdminVerifyPage />} />

        {/* OWNER ADMIN PANEL ROUTES (24–31) */}
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="usage" element={<AdminUsagePage />} />
          <Route path="system" element={<AdminSystemPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="announcements" element={<AdminAnnouncementsPage />} />
          <Route path="security" element={<AdminSecurityPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
