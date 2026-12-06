import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

export function RegisterPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, loginWithGoogle, isFirebaseConfigured } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.fullName.trim().length < 2) {
      return setError('Please enter your full name.');
    }
    if (form.password.length < 8) {
      return setError('Password must be at least 8 characters long.');
    }
    if (form.password !== form.confirmPassword) {
      return setError('Passwords do not match.');
    }
    if (!form.acceptedTerms) {
      return setError('You must accept the Terms of Service and Privacy Policy to continue.');
    }

    setLoading(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        acceptedTerms: form.acceptedTerms,
      });
      pushToast({
        type: 'success',
        title: 'Account created!',
        message: 'Verification email sent. Check your inbox and complete setup.',
      });
      navigate('/onboarding');
    } catch (err) {
      setError(err.message || 'Unable to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await loginWithGoogle(true);
      const completed = result?.data?.user?.onboardingCompleted;
      navigate(completed ? '/app/dashboard' : '/onboarding');
    } catch (err) {
      setError(err.message || 'Google sign-up failed.');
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
          <h1 className="mt-4 text-2xl font-bold text-txt-main">Create your ZYNOR account</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Connect your own AI provider and start writing naturally in minutes.
          </p>
        </div>

        <Card>
          <CardContent className="space-y-5">
            {!isFirebaseConfigured && (
              <div className="flex items-start gap-2.5 rounded-xl border border-status-warning/40 bg-status-warning/10 p-3 text-xs text-status-warning">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Firebase client environment variables are not set yet. Add them to{' '}
                  <code>frontend/.env</code> to enable live authentication.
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
                label="Full Name"
                icon={User}
                placeholder="Alex Morgan"
                required
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              />
              <Input
                label="Email Address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
              <Input
                label="Password"
                type="password"
                icon={Lock}
                placeholder="At least 8 characters"
                required
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              />
              <Input
                label="Confirm Password"
                type="password"
                icon={Lock}
                placeholder="Re-enter password"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
              />

              <label className="flex items-start gap-2.5 text-xs text-txt-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.acceptedTerms}
                  onChange={(e) => setForm((f) => ({ ...f, acceptedTerms: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded border-border-subtle bg-bg-secondary text-brand-primary focus:ring-brand-primary"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms" className="text-brand-secondary hover:underline">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-brand-secondary hover:underline">
                    Privacy Policy
                  </Link>
                  , and understand ZYNOR HUMANIZE uses a Bring Your Own API Key model.
                </span>
              </label>

              <Button type="submit" loading={loading} className="w-full">
                Create Account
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
              Continue with Google
            </Button>

            <div className="flex items-center justify-center gap-1.5 text-xs text-txt-secondary">
              <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />
              <span>Free-Only Mode is enabled by default for every new account.</span>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-txt-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-secondary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
