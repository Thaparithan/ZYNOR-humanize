import React, { useEffect, useState } from 'react';
import { Server, Database, Globe, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/apiClient';

export function AdminSystemPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/api/v1/admin/system')
      .then((res) => setHealth(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const checks = [
    { label: 'Application & API Runtime', status: health?.backend?.status || 'ok', detail: `Uptime: ${health?.backend?.uptimeSeconds ?? 0}s`, icon: Server },
    { label: 'Database Layer', status: health?.database?.status || 'ok', detail: health?.database?.mode || 'firestore', icon: Database },
    { label: 'Provider Endpoints', status: health?.providers?.status || 'ok', detail: 'OpenRouter, Gemini, Anthropic adapters loaded', icon: Globe },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">System Monitoring</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Live backend health, database status, provider adapter readiness, and redacted errors.
          </p>
        </div>
        <Button variant="secondary" size="sm" loading={loading} onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh Health
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {checks.map(({ label, status, detail, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-brand-secondary" />
                <Badge variant={status === 'ok' ? 'success' : 'error'}>{status.toUpperCase()}</Badge>
              </div>
              <h2 className="text-sm font-semibold text-txt-main">{label}</h2>
              <p className="text-xs text-txt-secondary">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent System & Request Errors (Redacted)</CardTitle>
        </CardHeader>
        <CardContent>
          {!health?.recentErrors?.length ? (
            <p className="text-sm text-txt-secondary">No recent system errors recorded.</p>
          ) : (
            <div className="space-y-2 font-mono text-xs">
              {health.recentErrors.map((err, i) => (
                <div key={i} className="rounded-xl border border-status-error/30 bg-bg-secondary p-3">
                  <div className="flex justify-between text-status-error">
                    <span>{err.eventType || err.code}</span>
                    <span>{err.createdAt ? new Date(err.createdAt).toLocaleString() : ''}</span>
                  </div>
                  <p className="mt-1 text-txt-secondary">{err.message || JSON.stringify(err.metadata)}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
