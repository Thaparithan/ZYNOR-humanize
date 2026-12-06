import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/apiClient';

export function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login({ email: email.trim(), password, rememberMe: false });
      const check = await api.post('/api/v1/admin/auth/initiate', {});
      if (result?.data?.user?.role !== 'admin' && !check?.authorizedFor2FA) {
        await logout();
        setError('Access denied. Owner administrator credentials required.');
        return;
      }
      navigate('/admin/verify', { replace: true });
    } catch (err) {
      setError(err.message || 'Admin authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="zynor-hero-glow flex min-h-screen items-center justify-center bg-bg-primary px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-block">
            <BrandLogo size="md" showSubBrand />
          </div>
          <div>
            <Badge variant="purple">
              <Shield className="h-3.5 w-3.5" />
              Restricted Owner Access
            </Badge>
          </div>
          <h1 className="text-2xl font-bold text-txt-main">Administrator Sign In</h1>
          <p className="text-xs text-txt-secondary">
            Step 1 of 2: Authenticate with owner credentials. Mandatory authenticator verification follows.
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
                label="Admin Email"
                type="email"
                icon={Mail}
                required
                placeholder="owner@zynortech.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Password"
                type="password"
                icon={Lock}
                required
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button type="submit" loading={loading} className="w-full">
                Continue to Mandatory 2FA
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
