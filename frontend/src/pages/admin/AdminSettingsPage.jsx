import React, { useEffect, useState } from 'react';
import { Save, KeyRound } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Toggle } from '../../components/ui/Toggle';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

export function AdminSettingsPage() {
  const [settings, setSettings] = useState({
    adminSessionTimeoutMins: 30,
    maxKeysPerFreeUser: 5,
    maintenanceMode: false,
  });
  const [newRecoveryCodes, setNewRecoveryCodes] = useState([]);
  const [saving, setSaving] = useState(false);
  const { pushToast } = useToast();

  useEffect(() => {
    api
      .get('/api/v1/admin/settings')
      .then((res) => {
        if (res?.settings) setSettings((s) => ({ ...s, ...res.settings }));
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/v1/admin/settings', settings);
      pushToast({ type: 'success', title: 'Admin platform settings saved' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleRotateRecoveryCodes = async () => {
    if (!window.confirm('Generate new admin backup recovery codes? Existing codes will be invalidated.')) {
      return;
    }
    try {
      const res = await api.post('/api/v1/admin/auth/regenerate-recovery-codes', {});
      setNewRecoveryCodes(res.recoveryCodes || []);
      pushToast({ type: 'success', title: 'New backup recovery codes generated' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Rotation failed', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">Admin Settings</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Configure owner session policies, platform limits, and mandatory 2FA recovery credentials.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Platform Security & Limits</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Admin 2FA Session Timeout (Minutes)"
                type="number"
                min={5}
                max={240}
                value={settings.adminSessionTimeoutMins}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, adminSessionTimeoutMins: Number(e.target.value) }))
                }
              />
              <Input
                label="Free Tier Max API Keys per User"
                type="number"
                min={1}
                max={50}
                value={settings.maxKeysPerFreeUser}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, maxKeysPerFreeUser: Number(e.target.value) }))
                }
              />
            </div>

            <Toggle
              label="Maintenance Mode"
              description="Pause new humanization requests temporarily while displaying a maintenance advisory."
              checked={settings.maintenanceMode}
              onChange={(val) => setSettings((s) => ({ ...s, maintenanceMode: val }))}
            />

            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Platform Settings
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mandatory Admin 2FA Recovery Codes</CardTitle>
          <CardDescription>
            Store single-use recovery codes offline in case your authenticator device is lost.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button variant="secondary" onClick={handleRotateRecoveryCodes}>
            <KeyRound className="h-4 w-4" />
            Regenerate Admin Recovery Codes
          </Button>

          {newRecoveryCodes.length > 0 && (
            <div className="rounded-xl border border-status-warning/40 bg-status-warning/10 p-4 space-y-2">
              <p className="text-xs font-bold text-status-warning">
                Save these codes offline now (shown once):
              </p>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-5">
                {newRecoveryCodes.map((c) => (
                  <code key={c} className="rounded bg-bg-primary px-2 py-1 text-center text-txt-main">
                    {c}
                  </code>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
