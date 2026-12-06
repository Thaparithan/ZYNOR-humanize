import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  Sun,
  Moon,
  Trash2,
  KeyRound,
  Save,
  Lock,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Toggle } from '../../components/ui/Toggle';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../services/apiClient';

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { securityState, refreshProfile, logout } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [providerPrefs, setProviderPrefs] = useState({
    freeOnlyMode: true,
    allowPaidFallback: false,
    autoFailover: true,
    notificationsEnabled: true,
  });

  const [modelPrefs, setModelPrefs] = useState({
    defaultStyle: 'Professional',
    defaultLanguage: 'English',
    defaultLength: 'Similar',
    documentRetentionDays: 90,
  });

  const [saving, setSaving] = useState(false);
  const [paidConsentOpen, setPaidConsentOpen] = useState(false);

  // User optional 2FA setup state
  const [totpEnrollment, setTotpEnrollment] = useState(null);
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [twoFaLoading, setTwoFaLoading] = useState(false);

  useEffect(() => {
    api
      .get('/api/v1/preferences')
      .then((res) => {
        if (res.providerPreferences) {
          setProviderPrefs((prev) => ({ ...prev, ...res.providerPreferences }));
        }
        if (res.modelPreferences) {
          setModelPrefs((prev) => ({ ...prev, ...res.modelPreferences }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      await api.put('/api/v1/preferences', {
        providerPreferences: providerPrefs,
        modelPreferences: modelPrefs,
      });
      pushToast({ type: 'success', title: 'Settings saved' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Could not save settings', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePaidFallback = (nextValue) => {
    if (nextValue) {
      setPaidConsentOpen(true);
    } else {
      setProviderPrefs((p) => ({ ...p, allowPaidFallback: false }));
    }
  };

  const confirmPaidConsent = async () => {
    const updated = { ...providerPrefs, freeOnlyMode: false, allowPaidFallback: true };
    setProviderPrefs(updated);
    setPaidConsentOpen(false);
    try {
      await api.put('/api/v1/preferences', {
        providerPreferences: { ...updated, paidConsentConfirmed: true },
        modelPreferences: modelPrefs,
      });
      pushToast({
        type: 'warning',
        title: 'Paid Model Fallback Authorized',
        message: 'Paid connections can now be used according to your routing priority.',
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: err.message });
    }
  };

  const handleStart2FA = async () => {
    setTwoFaLoading(true);
    try {
      const res = await api.post('/api/v1/auth/2fa/setup', {});
      setTotpEnrollment(res);
    } catch (err) {
      pushToast({ type: 'error', title: '2FA setup failed', message: err.message });
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleConfirm2FA = async (e) => {
    e.preventDefault();
    setTwoFaLoading(true);
    try {
      const res = await api.post('/api/v1/auth/2fa/enable', { code: totpCode.trim() });
      setRecoveryCodes(res.recoveryCodes || []);
      setTotpEnrollment(null);
      setTotpCode('');
      await refreshProfile();
      pushToast({ type: 'success', title: 'Two-Factor Authentication Enabled' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Invalid code', message: err.message });
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleDisable2FA = async () => {
    if (!window.confirm('Disable two-factor authentication on your user account?')) return;
    setTwoFaLoading(true);
    try {
      await api.post('/api/v1/auth/2fa/disable', {});
      await refreshProfile();
      pushToast({ type: 'info', title: 'Two-Factor Authentication Disabled' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Could not disable 2FA', message: err.message });
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleRevokeAllKeys = async () => {
    if (!window.confirm('Permanently delete ALL your saved API keys and encrypted credentials?')) return;
    try {
      await api.delete('/api/v1/api-keys');
      pushToast({ type: 'success', title: 'All API keys permanently removed' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to remove keys', message: err.message });
    }
  };

  const handleDeleteAccount = async () => {
    const confirmText = window.prompt(
      'Type DELETE to permanently delete your ZYNOR HUMANIZE account, saved API keys, and documents.'
    );
    if (confirmText !== 'DELETE') return;
    try {
      await api.delete('/api/v1/user/account');
      await logout();
      navigate('/');
      pushToast({ type: 'info', title: 'Account permanently deleted' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Account deletion failed', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">Settings</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Configure appearance, default writing styles, Smart AI Router protections, and security.
          </p>
        </div>
        <Button loading={saving} onClick={handleSavePrefs}>
          <Save className="h-4 w-4" />
          Save Settings
        </Button>
      </div>

      {/* Appearance & Defaults */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Appearance & Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-txt-main">Theme Mode</p>
                <p className="text-xs text-txt-secondary">Choose between signature ZYNOR Dark or Light.</p>
              </div>
              <div className="flex rounded-xl border border-border-subtle bg-bg-secondary p-1">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                    theme === 'dark' ? 'bg-brand-primary text-white' : 'text-txt-secondary'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                    theme === 'light' ? 'bg-brand-primary text-white' : 'text-txt-secondary'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </button>
              </div>
            </div>

            <Toggle
              label="In-App Notifications"
              description="Show alerts for automatic failovers, quota exhaustion, key errors, and announcements."
              checked={providerPrefs.notificationsEnabled}
              onChange={(val) => setProviderPrefs((p) => ({ ...p, notificationsEnabled: val }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Default Writing Preferences</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Default Writing Style"
              value={modelPrefs.defaultStyle}
              onChange={(e) => setModelPrefs((m) => ({ ...m, defaultStyle: e.target.value }))}
            >
              {['Professional', 'Academic', 'Conversational', 'Casual', 'Simple English', 'Creative', 'Concise'].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                )
              )}
            </Select>
            <Select
              label="Default Language"
              value={modelPrefs.defaultLanguage}
              onChange={(e) => setModelPrefs((m) => ({ ...m, defaultLanguage: e.target.value }))}
            >
              {['English', 'Tamil', 'Sinhala', 'Spanish', 'French', 'German', 'Hindi', 'Arabic'].map(
                (l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                )
              )}
            </Select>
            <Select
              label="Document Retention"
              value={modelPrefs.documentRetentionDays}
              onChange={(e) =>
                setModelPrefs((m) => ({ ...m, documentRetentionDays: Number(e.target.value) }))
              }
            >
              <option value={7}>7 Days</option>
              <option value={30}>30 Days</option>
              <option value={90}>90 Days</option>
              <option value={365}>1 Year</option>
              <option value={0}>Keep Until Deleted</option>
            </Select>
            <div className="flex items-end">
              <Link to="/app/api-keys" className="w-full">
                <Button variant="secondary" className="w-full">
                  <KeyRound className="h-4 w-4" />
                  Manage Key Priority Order
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Smart Routing Safety Controls */}
      <Card className="border-brand-primary/35">
        <CardHeader>
          <CardTitle>Smart AI Routing & Cost Protection</CardTitle>
          <CardDescription>
            Protect yourself from unexpected paid provider usage. API key spending limits are never
            treated as permission to run paid models.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <Toggle
            label="FREE MODE ONLY (Enabled by Default)"
            description="Only route to eligible free models (such as OpenRouter :free or eligible free tiers). Paid models are strictly skipped."
            checked={providerPrefs.freeOnlyMode}
            onChange={(val) =>
              setProviderPrefs((p) => ({
                ...p,
                freeOnlyMode: val,
                allowPaidFallback: val ? false : p.allowPaidFallback,
              }))
            }
          />
          <Toggle
            label="ALLOW PAID MODEL FALLBACK (Disabled by Default)"
            description="Requires explicit consent. Allows routing to paid models (e.g., Anthropic Claude or paid OpenRouter models) billed directly by your provider."
            checked={providerPrefs.allowPaidFallback}
            onChange={handleTogglePaidFallback}
          />
          <Toggle
            label="Automatic AI Failover"
            description="When a connection hits rate limits or temporary provider errors, safely switch to the next priority-ordered eligible key."
            checked={providerPrefs.autoFailover}
            onChange={(val) => setProviderPrefs((p) => ({ ...p, autoFailover: val }))}
          />
        </CardContent>
      </Card>

      {/* Account Security (Optional User TOTP 2FA) */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Two-Factor Authentication (TOTP)</CardTitle>
              <CardDescription>
                Add an authenticator app layer (Google Authenticator, Authy, 1Password) plus recovery codes.
              </CardDescription>
            </div>
            <Badge variant={securityState.twoFactorEnabled ? 'success' : 'default'}>
              {securityState.twoFactorEnabled ? 'Enabled' : 'Not Enabled'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {securityState.twoFactorEnabled ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-status-success">
                <ShieldCheck className="h-5 w-5" />
                <span>Your account is protected with TOTP two-factor authentication.</span>
              </div>
              <Button variant="danger" size="sm" loading={twoFaLoading} onClick={handleDisable2FA}>
                Disable 2FA
              </Button>
            </div>
          ) : totpEnrollment ? (
            <form onSubmit={handleConfirm2FA} className="grid gap-5 md:grid-cols-2 items-center">
              <div className="space-y-2 text-center">
                <img
                  src={totpEnrollment.qrCodeDataUrl}
                  alt="TOTP QR Code"
                  className="mx-auto h-44 w-44 rounded-xl bg-white p-2"
                />
                <p className="font-mono text-xs text-txt-secondary break-all">
                  Manual Key: {totpEnrollment.manualSecret}
                </p>
              </div>
              <div className="space-y-4">
                <p className="text-xs text-txt-secondary">
                  Scan the QR code in your authenticator app, then enter the 6-digit verification code below.
                </p>
                <Input
                  label="6-Digit Verification Code"
                  placeholder="123456"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button type="submit" loading={twoFaLoading}>
                    Confirm & Enable 2FA
                  </Button>
                  <Button variant="ghost" onClick={() => setTotpEnrollment(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </form>
          ) : (
            <Button variant="secondary" loading={twoFaLoading} onClick={handleStart2FA}>
              <Lock className="h-4 w-4" />
              Set Up Authenticator 2FA
            </Button>
          )}

          {recoveryCodes.length > 0 && (
            <div className="rounded-xl border border-status-warning/40 bg-status-warning/10 p-4 space-y-2">
              <p className="text-xs font-bold text-status-warning">
                Save Your Backup Recovery Codes (Shown Once)
              </p>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-5">
                {recoveryCodes.map((rc) => (
                  <code key={rc} className="rounded bg-bg-primary px-2 py-1 text-center text-txt-main">
                    {rc}
                  </code>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Privacy & Danger Zone */}
      <Card className="border-status-error/35">
        <CardHeader>
          <CardTitle className="text-status-error">Privacy & Danger Zone</CardTitle>
          <CardDescription>
            Irreversible actions for revoking credentials or permanently removing your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" onClick={handleRevokeAllKeys}>
            <KeyRound className="h-4 w-4" />
            Remove All Saved API Keys
          </Button>
          <Button variant="danger" onClick={handleDeleteAccount}>
            <Trash2 className="h-4 w-4" />
            Delete Account Permanently
          </Button>
        </CardContent>
      </Card>

      {/* Explicit Paid Model Consent Modal */}
      <Modal
        open={paidConsentOpen}
        onClose={() => setPaidConsentOpen(false)}
        title="Confirm Paid Model Authorization"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-status-warning/40 bg-status-warning/10 p-3 text-xs text-status-warning">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              Enabling <strong>Allow Paid Model Fallback</strong> disables Free-Only restrictions
              and authorizes ZYNOR HUMANIZE to send requests to paid models (such as Anthropic
              Claude or paid OpenRouter models) using your connected API keys.
            </p>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-xs text-txt-secondary">
            <li>All paid API charges are billed directly by your AI provider.</li>
            <li>ZYNOR TECH does not cover or refund third-party API usage.</li>
            <li>Set spending caps inside OpenRouter / Google Cloud / Anthropic consoles first.</li>
          </ul>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPaidConsentOpen(false)}>
              Cancel (Keep Free-Only)
            </Button>
            <Button onClick={confirmPaidConsent}>I Understand — Enable Paid Models</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
