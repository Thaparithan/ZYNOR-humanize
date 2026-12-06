import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  KeyRound,
  GraduationCap,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { api } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';

const DEFAULT_MODELS_BY_PROVIDER = {
  openrouter: [
    { id: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Llama 3.3 70B Instruct (:free)' },
    { id: 'mistralai/mistral-small-3.1-24b-instruct:free', label: 'Mistral Small 3.1 24B (:free)' },
    { id: 'google/gemma-3-27b-it:free', label: 'Gemma 3 27B IT (:free)' },
  ],
  gemini: [
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (Free Tier Eligible)' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Free Tier Eligible)' },
  ],
  anthropic: [
    { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku (Paid API Credits)' },
    { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4 (Paid API Credits)' },
  ],
};

export function OnboardingPage() {
  const [step, setStep] = useState('choose'); // choose | connect
  const [provider, setProvider] = useState('openrouter');
  const [nickname, setNickname] = useState('OpenRouter Primary Key');
  const [apiKey, setApiKey] = useState('');
  const [selectedModel, setSelectedModel] = useState(DEFAULT_MODELS_BY_PROVIDER.openrouter[0].id);
  const [storageMode, setStorageMode] = useState('vault');
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { refreshProfile } = useAuth();

  const handleProviderChange = (nextProvider) => {
    setProvider(nextProvider);
    setSelectedModel(DEFAULT_MODELS_BY_PROVIDER[nextProvider][0].id);
    setNickname(
      nextProvider === 'openrouter'
        ? 'OpenRouter Key 01'
        : nextProvider === 'gemini'
          ? 'Google Gemini Key 01'
          : 'Anthropic Claude Key 01'
    );
    setTestResult(null);
  };

  const handleTest = async () => {
    if (!apiKey.trim()) {
      setError('Paste your API key before testing.');
      return;
    }
    setError('');
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.post('/api/v1/api-keys/test-raw', {
        provider,
        apiKey: apiKey.trim(),
      });
      setTestResult({ valid: res.valid, message: res.message || 'Connection verified!' });
    } catch (err) {
      setTestResult({ valid: false, message: err.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/api/v1/api-keys', {
        provider,
        nickname: nickname.trim() || `${provider} Key`,
        apiKey: apiKey.trim(),
        selectedModel,
        storageMode,
      });
      await api.post('/api/v1/user/onboarding/complete', {}).catch(() => {});
      await refreshProfile();
      pushToast({
        type: 'success',
        title: 'API provider connected!',
        message: 'Your key was encrypted securely. Welcome to ZYNOR HUMANIZE.',
      });
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not save API configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    await api.post('/api/v1/user/onboarding/complete', { skipped: true }).catch(() => {});
    await refreshProfile();
    navigate('/app/dashboard', { replace: true });
  };

  return (
    <div className="zynor-hero-glow min-h-screen bg-bg-primary px-4 py-12 text-txt-main">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="text-center">
          <div className="inline-block">
            <BrandLogo size="md" showSubBrand />
          </div>
          <h1 className="mt-5 text-3xl font-extrabold text-txt-main">Welcome to ZYNOR HUMANIZE!</h1>
          <p className="mt-2 text-base text-txt-secondary">
            Connect your own AI provider to start humanizing your writing.
          </p>
        </div>

        {step === 'choose' ? (
          <div className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              <Card
                hover
                className="cursor-pointer border-brand-primary/40"
                onClick={() => setStep('connect')}
              >
                <CardContent className="flex h-full flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-primary/20 text-brand-secondary">
                      <KeyRound className="h-6 w-6" />
                    </div>
                    <Badge variant="purple">Option A</Badge>
                    <h2 className="text-xl font-bold text-txt-main">I have an API key.</h2>
                    <p className="text-sm text-txt-secondary">
                      Connect your existing OpenRouter, Google Gemini, or Anthropic API key right now,
                      pick a model, test your connection, and enter the Studio.
                    </p>
                  </div>
                  <Button className="w-full">
                    Connect Existing Provider
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>

              <Card
                hover
                className="cursor-pointer"
                onClick={() => navigate('/app/api-learning')}
              >
                <CardContent className="flex h-full flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-status-success/15 text-status-success">
                      <GraduationCap className="h-6 w-6" />
                    </div>
                    <Badge variant="free">Option B • Beginner Friendly</Badge>
                    <h2 className="text-xl font-bold text-txt-main">I don&apos;t have an API key.</h2>
                    <p className="text-sm text-txt-secondary">
                      Open the API Learning Centre for our 12-step OpenRouter guide to create a free
                      API key with spending limits in under 5 minutes.
                    </p>
                  </div>
                  <Button variant="secondary" className="w-full">
                    Open API Learning Centre
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="flex flex-col items-center gap-2 text-center">
              <Button variant="ghost" onClick={handleSkip}>
                Skip for now — Explore Dashboard
              </Button>
              <p className="max-w-md text-xs text-txt-secondary">
                You can explore the dashboard immediately, though live AI humanization remains
                unavailable until at least one valid provider is connected.
              </p>
            </div>
          </div>
        ) : (
          <Card>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between border-b border-border-subtle pb-4">
                <div>
                  <h2 className="text-lg font-bold text-txt-main">Connect Your First AI Provider</h2>
                  <p className="text-xs text-txt-secondary">
                    Free-Only Mode is ON by default so you stay safe from unexpected API costs.
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setStep('choose')}>
                  Back
                </Button>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-status-error/40 bg-status-error/10 p-3 text-xs text-status-error">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="AI Provider"
                    value={provider}
                    onChange={(e) => handleProviderChange(e.target.value)}
                  >
                    <option value="openrouter">OpenRouter (Recommended — Free Models)</option>
                    <option value="gemini">Google Gemini (Free Tier Eligible)</option>
                    <option value="anthropic">Anthropic Claude (Paid API Credits)</option>
                  </Select>

                  <Input
                    label="Connection Nickname"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="e.g., OpenRouter Key 01"
                    required
                  />
                </div>

                <Input
                  label="API Key"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={
                    provider === 'openrouter'
                      ? 'sk-or-v1-...'
                      : provider === 'gemini'
                        ? 'AIza...'
                        : 'sk-ant-...'
                  }
                  helperText="Never saved in browser storage. Encrypted server-side with AES-256-GCM."
                  required
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Default Model"
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                  >
                    {DEFAULT_MODELS_BY_PROVIDER[provider].map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </Select>

                  <Select
                    label="Key Storage Mode"
                    value={storageMode}
                    onChange={(e) => setStorageMode(e.target.value)}
                  >
                    <option value="vault">Remember Key (Encrypted Server Vault)</option>
                    <option value="session">Session-Only (Memory Only, Cleared on Logout)</option>
                  </Select>
                </div>

                {provider === 'anthropic' && (
                  <div className="rounded-xl border border-status-warning/40 bg-status-warning/10 p-3 text-xs text-status-warning">
                    Anthropic Claude API access is generally paid. Remember to enable &ldquo;Allow
                    Paid Model Fallback&rdquo; in Settings when you are ready to route requests to Claude.
                  </div>
                )}

                {testResult && (
                  <div
                    className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${
                      testResult.valid
                        ? 'border-status-success/40 bg-status-success/10 text-status-success'
                        : 'border-status-error/40 bg-status-error/10 text-status-error'
                    }`}
                  >
                    {testResult.valid ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{testResult.message}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button type="button" variant="secondary" loading={testing} onClick={handleTest}>
                    <ShieldCheck className="h-4 w-4" />
                    Test Connection
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="ghost" onClick={handleSkip}>
                      Skip for now
                    </Button>
                    <Button type="submit" loading={saving}>
                      <Sparkles className="h-4 w-4" />
                      Save Configuration
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
