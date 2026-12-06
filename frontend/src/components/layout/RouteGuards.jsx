import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, MailWarning } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { useToast } from '../../contexts/ToastContext';

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-primary">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-brand-primary" />
        <p className="text-sm text-txt-secondary">Verifying session security…</p>
      </div>
    </div>
  );
}

export function RequireAuth({ children, allowUnverifiedEmail = false }) {
  const { loading, isAuthenticated, firebaseUser, user, securityState, resendVerificationEmail, refreshProfile, logout } = useAuth();
  const { pushToast } = useToast();
  const location = useLocation();

  if (loading) return <FullPageLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (user?.status === 'suspended') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-primary p-4">
        <Card className="max-w-md text-center">
          <CardContent className="space-y-4">
            <h1 className="text-xl font-bold text-status-error">Account Suspended</h1>
            <p className="text-sm text-txt-secondary">
              Your ZYNOR HUMANIZE account has been suspended by an administrator. Contact ZYNOR TECH
              support if you believe this is an error.
            </p>
            <Button variant="secondary" onClick={logout} className="w-full">
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (securityState.twoFactorEnabled && !securityState.twoFactorVerified) {
    return <Navigate to="/verify" state={{ from: location.pathname }} replace />;
  }

  if (!allowUnverifiedEmail && firebaseUser && !firebaseUser.emailVerified && !user?.emailVerified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-primary p-4">
        <Card className="max-w-md">
          <CardContent className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-status-warning/15 text-status-warning">
              <MailWarning className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-txt-main">Verify Your Email Address</h1>
            <p className="text-sm text-txt-secondary">
              We sent a verification link to <strong className="text-txt-main">{firebaseUser.email}</strong>.
              Please verify your inbox before accessing ZYNOR HUMANIZE.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                className="flex-1"
                onClick={async () => {
                  const res = await refreshProfile();
                  if (!res?.user?.emailVerified) {
                    pushToast({
                      type: 'warning',
                      title: 'Not verified yet',
                      message: 'Click the link in your email, then click Check Again.',
                    });
                  }
                }}
              >
                I Verified — Check Again
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={async () => {
                  try {
                    await resendVerificationEmail();
                    pushToast({
                      type: 'success',
                      title: 'Email sent',
                      message: 'Check your inbox and spam folder for the verification link.',
                    });
                  } catch (err) {
                    pushToast({ type: 'error', title: 'Could not resend', message: err.message });
                  }
                }}
              >
                Resend Email
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={logout}>
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return children;
}

export function RequireAdmin({ children }) {
  const { loading, isAuthenticated, isAdmin, securityState } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  if (!securityState.adminTwoFactorVerified) {
    return <Navigate to="/admin/verify" state={{ from: location.pathname }} replace />;
  }

  return children;
}
