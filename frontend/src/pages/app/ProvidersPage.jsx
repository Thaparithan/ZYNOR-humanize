import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, KeyRound, Boxes, ExternalLink, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/apiClient';

const PROVIDERS = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    role: 'Primary Provider',
    badge: 'FREE :free MODELS',
    badgeVariant: 'free',
    docsUrl: 'https://openrouter.ai/docs',
    description:
      'Unified access to official :free community models and commercial models with per-key spending limits.',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    role: 'Additional Provider',
    badge: 'FREE TIER ELIGIBLE',
    badgeVariant: 'purple',
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
    description:
      'Fast multilingual Gemini models via Google AI Studio for crisp rewriting across English, Tamil, and Sinhala.',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    role: 'Additional Provider',
    badge: 'PAID API CREDITS',
    badgeVariant: 'paid',
    docsUrl: 'https://console.anthropic.com/',
    description:
      'Editorial-grade nuance and long-form clarity via prepaid Anthropic Console API credits (requires explicit paid fallback consent).',
  },
];

export function ProvidersPage() {
  const [keys, setKeys] = useState([]);
  const [prefs, setPrefs] = useState({ freeOnlyMode: true, allowPaidFallback: false, autoFailover: true });

  useEffect(() => {
    Promise.all([
      api.get('/api/v1/api-keys').catch(() => ({ connections: [] })),
      api.get('/api/v1/preferences').catch(() => ({})),
    ]).then(([kRes, pRes]) => {
      setKeys(kRes?.connections || []);
      if (pRes?.providerPreferences) setPrefs(pRes.providerPreferences);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">AI Providers</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Manage your connected Bring-Your-Own-API-Key providers and monitor routing readiness.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/app/api-keys">
            <Button>
              <KeyRound className="h-4 w-4" />
              Manage API Keys
            </Button>
          </Link>
          <Link to="/app/models">
            <Button variant="secondary">
              <Boxes className="h-4 w-4" />
              Browse Models
            </Button>
          </Link>
        </div>
      </div>

      <Card className="border-brand-primary/35 bg-brand-primary/5">
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-brand-secondary" />
            <div>
              <p className="text-sm font-semibold text-txt-main">Active Smart Routing Safeguards</p>
              <p className="text-xs text-txt-secondary">
                Free Mode Only: <strong>{prefs.freeOnlyMode ? 'Enabled' : 'Disabled'}</strong> •
                Paid Model Fallback: <strong>{prefs.allowPaidFallback ? 'Authorized' : 'Blocked'}</strong> •
                Automatic Failover: <strong>{prefs.autoFailover ? 'Enabled' : 'Disabled'}</strong>
              </p>
            </div>
          </div>
          <Link to="/app/settings">
            <Button variant="secondary" size="sm">
              Adjust Routing Policy
            </Button>
          </Link>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        {PROVIDERS.map((p) => {
          const providerKeys = keys.filter((k) => k.provider === p.id);
          const enabledCount = providerKeys.filter((k) => k.enabled).length;
          return (
            <Card key={p.id} hover>
              <CardContent className="flex h-full flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary">
                        <Cpu className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-txt-main">{p.name}</h2>
                        <p className="text-xs text-txt-secondary">{p.role}</p>
                      </div>
                    </div>
                    <Badge variant={p.badgeVariant}>{p.badge}</Badge>
                  </div>

                  <p className="text-sm text-txt-secondary">{p.description}</p>

                  <div className="rounded-xl border border-border-subtle bg-bg-secondary/60 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-txt-secondary">Connected Keys</span>
                      <span className="font-semibold text-txt-main">
                        {enabledCount} active / {providerKeys.length} total
                      </span>
                    </div>
                    {providerKeys.length > 0 && (
                      <div className="mt-2 flex items-center gap-1.5 text-status-success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Ready for Smart AI Routing</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <a
                    href={p.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-txt-secondary hover:text-brand-secondary"
                  >
                    Provider Docs
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <Link to={`/app/api-keys?add=${p.id}`}>
                    <Button size="sm" variant={providerKeys.length ? 'secondary' : 'primary'}>
                      {providerKeys.length ? 'Add Another Key' : 'Connect Provider'}
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
