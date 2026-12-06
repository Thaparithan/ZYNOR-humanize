import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { api } from '../../services/apiClient';
import { useAuth } from '../../contexts/AuthContext';

export function AdminVerifyPage() {
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { refreshProfile, logout } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/api/v1/admin/auth/verify-2fa', {
        code: code.trim(),
        isRecoveryCode: useRecovery,
        trustDevice,
      });
      await refreshProfile();
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="zynor-hero-glow flex min-h-screen items-center justify-center bg-bg-primary px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-block">
            <BrandLogo size="md" />
          </div>
          <div>
            <Badge variant="purple">Step 2 of 2 • Mandatory Admin 2FA</Badge>
          </div>
          <h1 className="text-2xl font-bold text-txt-main">Verify Authenticator Code</h1>
          <p className="text-xs text-txt-secondary">
            {useRecovery
              ? 'Enter a single-use administrator backup recovery code.'
              : 'Enter the 6-digit TOTP code from your authenticator app.'}
          </p>
        </div>

        <Card className="border-brand-primary/35">
          <CardContent className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-status-error/40 bg-status-error/10 p-3 text-xs text-status-error">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label={useRecovery ? 'Backup Recovery Code' : '6-Digit TOTP Code'}
                icon={useRecovery ? KeyRound : ShieldCheck}
                placeholder={useRecovery ? 'XXXX-XXXX' : '123456'}
                maxLength={useRecovery ? 16 : 6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />

              <label className="flex items-center gap-2 text-xs text-txt-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={trustDevice}
                  onChange={(e) => setTrustDevice(e.target.checked)}
                  className="h-4 w-4 rounded border-border-subtle bg-bg-secondary text-brand-primary"
                />
                <span>Mark this device as trusted (recorded in security audit logs)</span>
              </label>

              <Button type="submit" loading={loading} className="w-full">
                Verify & Enter Admin Console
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
                {useRecovery ? 'Use 6-digit TOTP code' : 'Use backup recovery code'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/admin/login');
                }}
                className="text-txt-secondary hover:text-txt-main"
              >
                Cancel
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
