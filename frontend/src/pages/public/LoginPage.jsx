import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, loginWithGoogle, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/app/dashboard';

  const handleAfterLogin = (data) => {
    if (data?.security?.twoFactorEnabled && !data?.security?.twoFactorVerified) {
      navigate('/verify', { state: { from: redirectTo } });
      return;
    }
    if (data?.user && !data.user.onboardingCompleted) {
      navigate('/onboarding');
      return;
    }
    navigate(redirectTo);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login({ email: email.trim(), password, rememberMe });
      handleAfterLogin(result.data);
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await loginWithGoogle(rememberMe);
      handleAfterLogin(result.data);
    } catch (err) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="zynor-hero-glow flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="inline-block">
            <BrandLogo size="md" showSubBrand />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-txt-main">Welcome back</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Sign in to access your Humanizer Studio and connected API keys.
          </p>
        </div>

        <Card>
          <CardContent className="space-y-5">
            {!isFirebaseConfigured && (
              <div className="flex items-start gap-2.5 rounded-xl border border-status-warning/40 bg-status-warning/10 p-3 text-xs text-status-warning">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Firebase client config is not set in <code>frontend/.env</code> yet.
                </span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-status-error/40 bg-status-error/10 p-3 text-xs text-status-error">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Password"
                type="password"
                icon={Lock}
                placeholder="Enter your password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-txt-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-border-subtle bg-bg-secondary text-brand-primary"
                  />
                  <span>Remember session</span>
                </label>
                <Link to="/forgot-password" className="font-medium text-brand-secondary hover:underline">
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" loading={loading} className="w-full">
                Sign In
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border-subtle" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-bg-card px-2 text-txt-secondary">Or continue with</span>
              </div>
            </div>

            <Button variant="secondary" onClick={handleGoogle} disabled={loading} className="w-full">
              Sign in with Google
            </Button>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-txt-secondary">
          New to ZYNOR HUMANIZE?{' '}
          <Link to="/register" className="font-semibold text-brand-secondary hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
