import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, GitBranch, Info, Coins, Cpu, KeyRound } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/apiClient';

export function UsageMonitorPage() {
  const [period, setPeriod] = useState('weekly');
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState({
    summary: {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      totalRequests: 0,
      freeRequestsToday: 0,
      estimatedCostUsd: 0,
      quotaStatusNote: 'Remaining quota unavailable from provider.',
    },
    series: [],
    byProvider: [],
    byModel: [],
    byConnection: [],
  });

  useEffect(() => {
    setLoading(true);
    api
      .get(`/api/v1/usage?period=${period}`)
      .then((res) => {
        if (res?.summary) setReport(res);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [period]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">Token & Usage Monitor</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Transparent tracking powered exclusively by provider-returned usage metadata.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {['daily', 'weekly', 'monthly'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition-colors ${
                period === p
                  ? 'bg-brand-primary text-white'
                  : 'border border-border-subtle bg-bg-card text-txt-secondary hover:text-txt-main'
              }`}
            >
              {p}
            </button>
          ))}
          <Link to="/app/routing-history">
            <Button variant="secondary" size="sm">
              <GitBranch className="h-4 w-4" />
              Failover History
            </Button>
          </Link>
        </div>
      </div>

      {/* Honest Quota Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-brand-primary/35 bg-brand-primary/10 p-4 text-xs">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-secondary" />
        <p className="text-txt-secondary">
          <strong className="text-txt-main">Provider Quota Transparency:</strong>{' '}
          {report.summary.quotaStatusNote || 'Remaining quota unavailable from provider.'} For
          OpenRouter <code className="text-brand-accent">:free</code> models, ZYNOR tracks daily
          request volume separately from token totals because free tiers commonly enforce daily
          request limits.
        </p>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Input Tokens', value: (report.summary.inputTokens || 0).toLocaleString(), icon: Activity },
          { label: 'Output Tokens', value: (report.summary.outputTokens || 0).toLocaleString(), icon: Activity },
          { label: 'Total Tokens', value: (report.summary.totalTokens || 0).toLocaleString(), icon: Coins },
          { label: 'Total API Requests', value: (report.summary.totalRequests || 0).toLocaleString(), icon: Cpu },
          {
            label: 'Free Requests Today',
            value: (report.summary.freeRequestsToday || 0).toLocaleString(),
            icon: KeyRound,
          },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="space-y-1">
              <div className="flex items-center justify-between text-txt-secondary">
                <span className="text-xs">{label}</span>
                <Icon className="h-4 w-4 text-brand-secondary" />
              </div>
              <p className="text-2xl font-bold tabular-nums text-txt-main">{loading ? '—' : value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Token Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Token Consumption ({period})</CardTitle>
          <CardDescription>Input vs. Output tokens reported by providers.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {report.series.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-txt-secondary">
              No usage recorded for this period yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.series}>
                <XAxis dataKey="label" stroke="#A5A1B2" fontSize={11} />
                <YAxis stroke="#A5A1B2" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171323',
                    borderColor: '#30283E',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="inputTokens" name="Input Tokens" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="outputTokens" name="Output Tokens" fill="#C4B5FD" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Breakdowns: Per Provider & Per API Key */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Usage by Provider & Model</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {report.byModel.length === 0 ? (
              <p className="text-sm text-txt-secondary">No model telemetry recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-subtle text-txt-secondary">
                  <tr>
                    <th className="pb-2">Provider / Model</th>
                    <th className="pb-2 text-right">Requests</th>
                    <th className="pb-2 text-right">Tokens</th>
                    <th className="pb-2 text-right">Est. Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle/60">
                  {report.byModel.map((row) => (
                    <tr key={`${row.provider}-${row.model}`}>
                      <td className="py-2.5 pr-2">
                        <Badge variant="purple" className="mb-1">
                          {row.provider}
                        </Badge>
                        <p className="font-mono text-[11px] text-txt-main">{row.model}</p>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{row.requests}</td>
                      <td className="py-2.5 text-right tabular-nums">
                        {row.totalTokens.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {row.estimatedCostUsd === 0
                          ? '$0.00'
                          : row.estimatedCostUsd != null
                            ? `$${row.estimatedCostUsd.toFixed(5)}`
                            : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Usage by API Connection</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {report.byConnection.length === 0 ? (
              <p className="text-sm text-txt-secondary">No per-key usage recorded yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-subtle text-txt-secondary">
                  <tr>
                    <th className="pb-2">Connection</th>
                    <th className="pb-2 text-right">Requests</th>
                    <th className="pb-2 text-right">Total Tokens</th>
                    <th className="pb-2 text-right">Last Used</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle/60">
                  {report.byConnection.map((row) => (
                    <tr key={row.connectionId || row.connectionNickname}>
                      <td className="py-2.5 pr-2">
                        <p className="font-semibold text-txt-main">{row.connectionNickname}</p>
                        <p className="text-[11px] text-txt-secondary">{row.provider}</p>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{row.requests}</td>
                      <td className="py-2.5 text-right tabular-nums">
                        {row.totalTokens.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right text-txt-secondary">
                        {row.lastUsedAt ? new Date(row.lastUsedAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
