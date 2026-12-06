import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { api } from '../../services/apiClient';

export function AdminUsagePage() {
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    api
      .get('/api/v1/admin/usage')
      .then((res) => setUsage(res))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">API Usage & Provider Monitoring</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Aggregated provider metadata and token throughput across the platform (no user secrets exposed).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {(usage?.providers || []).map((p) => (
          <Card key={p.provider}>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold capitalize text-txt-main">{p.provider}</h2>
                <Badge variant={p.healthy ? 'success' : 'warning'}>
                  {p.healthy ? 'Operational' : 'Degraded'}
                </Badge>
              </div>
              <p className="text-xs text-txt-secondary">
                Requests: <strong className="text-txt-main tabular-nums">{p.requests}</strong>
              </p>
              <p className="text-xs text-txt-secondary">
                Total Tokens:{' '}
                <strong className="text-txt-main tabular-nums">{p.totalTokens.toLocaleString()}</strong>
              </p>
              <p className="text-xs text-txt-secondary">
                Connected Keys (Metadata): <strong className="text-txt-main">{p.connectionCount}</strong>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Models by Request Volume</CardTitle>
          <CardDescription>Aggregate model usage across all user-supplied BYOK keys.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {!usage?.topModels?.length ? (
            <p className="text-sm text-txt-secondary">No aggregate model telemetry yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-subtle text-txt-secondary">
                <tr>
                  <th className="pb-2">Provider</th>
                  <th className="pb-2">Model</th>
                  <th className="pb-2 text-right">Requests</th>
                  <th className="pb-2 text-right">Tokens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/60">
                {usage.topModels.map((m) => (
                  <tr key={`${m.provider}-${m.model}`}>
                    <td className="py-2.5 capitalize">{m.provider}</td>
                    <td className="py-2.5 font-mono text-brand-accent">{m.model}</td>
                    <td className="py-2.5 text-right tabular-nums">{m.requests}</td>
                    <td className="py-2.5 text-right tabular-nums">{m.totalTokens.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
