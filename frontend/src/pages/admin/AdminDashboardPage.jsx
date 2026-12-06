import React, { useEffect, useState } from 'react';
import { Users, Activity, FileText, Coins, Cpu, GitBranch, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { api } from '../../services/apiClient';

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/api/v1/admin/dashboard')
      .then((res) => setStats(res))
      .catch(() => {});
  }, []);

  const kpis = [
    { label: 'Total Registered Users', value: stats?.totalUsers ?? '—', icon: Users },
    { label: 'Active Users (30d)', value: stats?.activeUsers ?? '—', icon: Activity },
    { label: 'Total Documents', value: stats?.totalDocuments ?? '—', icon: FileText },
    {
      label: 'Total Processed Tokens',
      value: stats?.totalTokens != null ? stats.totalTokens.toLocaleString() : '—',
      icon: Coins,
    },
    { label: 'Total AI Requests', value: stats?.totalRequests ?? '—', icon: Cpu },
    {
      label: 'Failover Success Rate',
      value: stats?.failoverSuccessRate != null ? `${stats.failoverSuccessRate}%` : '—',
      icon: GitBranch,
    },
    {
      label: 'System Error Rate',
      value: stats?.systemErrorRate != null ? `${stats.systemErrorRate}%` : '—',
      icon: AlertTriangle,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Platform-wide operational telemetry. Users&apos; raw API keys are cryptographically isolated and never visible here.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="flex items-start justify-between">
              <div>
                <p className="text-xs text-txt-secondary">{label}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums text-txt-main">{value}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary">
                <Icon className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Provider Distribution</CardTitle>
          <CardDescription>Aggregate request share across OpenRouter, Google Gemini, and Anthropic.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {!stats?.providerDistribution?.length ? (
            <div className="flex h-full items-center justify-center text-sm text-txt-secondary">
              No provider usage data recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.providerDistribution}>
                <XAxis dataKey="provider" stroke="#A5A1B2" fontSize={12} />
                <YAxis stroke="#A5A1B2" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171323',
                    borderColor: '#30283E',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="requests" name="Requests" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
