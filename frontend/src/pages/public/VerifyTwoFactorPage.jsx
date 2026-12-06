import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { api } from '../../services/apiClient';
import { useAuth } from '../../contexts/AuthContext';

export function VerifyTwoFactorPage() {
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { refreshProfile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from || '/app/dashboard';

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/api/v1/auth/2fa/verify', {
        code: code.trim(),
        isRecoveryCode: useRecovery,
      });
      await refreshProfile();
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Verification failed. Please check your code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="zynor-hero-glow flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="inline-block">
            <BrandLogo size="md" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-txt-main">Two-Step Verification</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            {useRecovery
              ? 'Enter one of your single-use backup recovery codes.'
              : 'Enter the 6-digit code from your authenticator app.'}
          </p>
        </div>

        <Card>
          <CardContent className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-status-error/40 bg-status-error/10 p-3 text-xs text-status-error">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-4">
              <Input
                label={useRecovery ? 'Backup Recovery Code' : '6-Digit Authenticator Code'}
                icon={useRecovery ? KeyRound : ShieldCheck}
                placeholder={useRecovery ? 'XXXX-XXXX' : '123456'}
                inputMode={useRecovery ? 'text' : 'numeric'}
                maxLength={useRecovery ? 16 : 6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <Button type="submit" loading={loading} className="w-full">
                Verify & Continue
              </Button>
            </form>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setUseRecovery((v) => !v);
                  setCode('');
                  setError('');
                }}
                className="font-medium text-brand-secondary hover:underline"
              >
                {useRecovery ? 'Use authenticator app code' : 'Use a backup recovery code'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
                className="text-txt-secondary hover:text-txt-main"
              >
                Sign out
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
