import React, { useState } from 'react';
import { User, Mail, Calendar, ShieldCheck, Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../services/apiClient';

export function ProfilePage() {
  const { user, securityState, refreshProfile } = useAuth();
  const { pushToast } = useToast();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/api/v1/user/profile', {
        fullName: fullName.trim(),
        avatarUrl: avatarUrl.trim(),
      });
      await refreshProfile();
      pushToast({ type: 'success', title: 'Profile updated' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">My Profile</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Manage your personal account information and view account status.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col items-center space-y-4 text-center">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user?.fullName || 'Avatar'}
                className="h-20 w-20 rounded-2xl border border-brand-primary/40 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-primary/20 text-2xl font-bold text-brand-accent ring-1 ring-brand-primary/40">
                {(user?.fullName || user?.email || 'Z').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-lg font-bold text-txt-main">{user?.fullName || 'ZYNOR User'}</h2>
              <p className="text-xs text-txt-secondary">{user?.email}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Badge variant="purple">{user?.role === 'admin' ? 'Owner Admin' : 'BYOK Member'}</Badge>
              <Badge variant={securityState.twoFactorEnabled ? 'success' : 'default'}>
                <ShieldCheck className="h-3 w-3" />
                {securityState.twoFactorEnabled ? '2FA Active' : '2FA Optional'}
              </Badge>
            </div>
            <div className="w-full space-y-2 border-t border-border-subtle pt-4 text-left text-xs text-txt-secondary">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined
                </span>
                <span className="text-txt-main">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  Email Status
                </span>
                <Badge variant={user?.emailVerified ? 'success' : 'warning'}>
                  {user?.emailVerified ? 'Verified' : 'Pending'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Edit Profile Information</CardTitle>
            <CardDescription>Keep your name and avatar up to date.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <Input
                label="Full Name"
                icon={User}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label="Email Address"
                icon={Mail}
                value={user?.email || ''}
                disabled
                helperText="Managed securely via Firebase Authentication."
              />
              <Input
                label="Avatar Image URL (Optional)"
                type="url"
                placeholder="https://example.com/avatar.png"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
              />
              <div className="flex justify-end pt-2">
                <Button type="submit" loading={saving}>
                  <Save className="h-4 w-4" />
                  Save Profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
