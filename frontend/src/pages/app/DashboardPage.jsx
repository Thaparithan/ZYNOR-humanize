import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Type,
  Coins,
  KeyRound,
  Cpu,
  Boxes,
  Sparkles,
  FileClock,
  GraduationCap,
  Activity,
  GitBranch,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/apiClient';
import { useAuth } from '../../contexts/AuthContext';

export function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    stats: {
      wordsProcessed: 0,
      documentsCreated: 0,
      totalTokensUsed: 0,
      connectedApiKeys: 0,
      activeProviders: 0,
      currentModel: 'Not connected',
    },
    recentDocuments: [],
    connections: [],
    dailySeries: [],
    preferences: { freeOnlyMode: true, allowPaidFallback: false, autoFailover: true },
  });

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [keysRes, docsRes, usageRes, prefsRes] = await Promise.all([
          api.get('/api/v1/api-keys').catch(() => ({ connections: [] })),
          api.get('/api/v1/documents?limit=5').catch(() => ({ documents: [], total: 0 })),
          api.get('/api/v1/usage?period=weekly').catch(() => ({ summary: {}, series: [] })),
          api.get('/api/v1/preferences').catch(() => ({})),
        ]);
        if (!active) return;

        const connections = keysRes.connections || [];
        const enabledConnections = connections.filter((c) => c.enabled);
        const activeProviders = new Set(enabledConnections.map((c) => c.provider)).size;
        const primaryConn = enabledConnections[0] || connections[0];
        const docs = docsRes.documents || [];
        const wordsProcessed = docs.reduce((acc, d) => acc + (d.wordCountOutput || 0), 0);

        setData({
          stats: {
            wordsProcessed: usageRes.summary?.wordsProcessed ?? wordsProcessed,
            documentsCreated: docsRes.total ?? docs.length,
            totalTokensUsed: usageRes.summary?.totalTokens ?? 0,
            connectedApiKeys: connections.length,
            activeProviders,
            currentModel: primaryConn?.selectedModel || 'No provider connected',
          },
          recentDocuments: docs.slice(0, 5),
          connections,
          dailySeries: usageRes.series || [],
          preferences: prefsRes.providerPreferences || {
            freeOnlyMode: true,
            allowPaidFallback: false,
            autoFailover: true,
          },
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const kpis = [
    { label: 'Words Processed', value: data.stats.wordsProcessed.toLocaleString(), icon: Type },
    { label: 'Documents Created', value: data.stats.documentsCreated.toLocaleString(), icon: FileText },
    { label: 'Total Tokens Used', value: data.stats.totalTokensUsed.toLocaleString(), icon: Coins },
    { label: 'Connected API Keys', value: data.stats.connectedApiKeys, icon: KeyRound },
    { label: 'Active Providers', value: data.stats.activeProviders, icon: Cpu },
    { label: 'Current AI Model', value: data.stats.currentModel, icon: Boxes, isMono: true },
  ];

  const quickActions = [
    { label: 'Humanize Text', to: '/app/humanizer', icon: Sparkles, primary: true },
    { label: 'Add API Key', to: '/app/api-keys?add=openrouter', icon: KeyRound },
    { label: 'Manage Models', to: '/app/models', icon: Boxes },
    { label: 'View History', to: '/app/history', icon: FileClock },
    { label: 'Learn About APIs', to: '/app/api-learning', icon: GraduationCap },
    { label: 'View Usage', to: '/app/usage', icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">
            Welcome back, {user?.fullName?.split(' ')[0] || 'Writer'}
          </h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Your BYOK writing command centre — monitor routing health, tokens, and recent drafts.
          </p>
        </div>
        <Link to="/app/humanizer">
          <Button>
            <Sparkles className="h-4 w-4" />
            Open Humanizer Studio
          </Button>
        </Link>
      </div>

      {!loading && data.stats.connectedApiKeys === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-status-warning/40 bg-status-warning/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-status-warning" />
            <div>
              <p className="text-sm font-semibold text-txt-main">Connect an AI Provider to Start Humanizing</p>
              <p className="text-xs text-txt-secondary">
                Live AI humanization stays paused until you add at least one OpenRouter, Gemini, or
                Anthropic API key.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link to="/app/api-learning">
              <Button size="sm" variant="secondary">
                API Learning Centre
              </Button>
            </Link>
            <Link to="/app/api-keys?add=openrouter">
              <Button size="sm">Add API Key</Button>
            </Link>
          </div>
        </div>
      )}

      {/* 6 Dashboard KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map(({ label, value, icon: Icon, isMono }) => (
          <Card key={label}>
            <CardContent className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-txt-secondary">{label}</p>
                <p
                  className={`mt-2 truncate font-bold text-txt-main tabular-nums ${
                    isMono ? 'font-mono text-sm text-brand-accent' : 'text-2xl'
                  }`}
                  title={String(value)}
                >
                  {loading ? '—' : value}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary">
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {quickActions.map(({ label, to, icon: Icon, primary }) => (
            <Link key={label} to={to}>
              <Button variant={primary ? 'primary' : 'secondary'} className="h-full w-full flex-col py-3 text-xs">
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Button>
            </Link>
          ))}
        </CardContent>
      </Card>

      {/* Usage Overview + Active Routing Config */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Weekly Token Overview</CardTitle>
              <CardDescription>Provider-reported token activity across your connected keys.</CardDescription>
            </div>
            <Link to="/app/usage" className="text-xs font-medium text-brand-secondary hover:underline">
              Full Monitor →
            </Link>
          </CardHeader>
          <CardContent className="h-64">
            {data.dailySeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-txt-secondary">
                Run your first humanization to populate live token analytics.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.dailySeries}>
                  <defs>
                    <linearGradient id="zynorPurple" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                  <Area
                    type="monotone"
                    dataKey="totalTokens"
                    stroke="#8B5CF6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#zynorPurple)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Routing Chain</CardTitle>
            <CardDescription>Priority order used by Smart AI Router.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant={data.preferences.freeOnlyMode ? 'free' : 'warning'}>
                {data.preferences.freeOnlyMode ? 'Free-Only ON' : 'Free-Only OFF'}
              </Badge>
              <Badge variant={data.preferences.autoFailover ? 'purple' : 'default'}>
                {data.preferences.autoFailover ? 'Auto-Failover ON' : 'Failover OFF'}
              </Badge>
            </div>

            {data.connections.length === 0 ? (
              <p className="text-xs text-txt-secondary">No routing connections configured yet.</p>
            ) : (
              <div className="space-y-2">
                {data.connections.slice(0, 4).map((c, idx) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-secondary/60 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-txt-main">
                        P{idx + 1}: {c.nickname}
                      </p>
                      <p className="truncate font-mono text-[11px] text-txt-secondary">
                        {c.selectedModel}
                      </p>
                    </div>
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        c.enabled && c.status !== 'invalid' ? 'text-status-success' : 'text-txt-secondary'
                      }`}
                    />
                  </div>
                ))}
              </div>
            )}

            <Link to="/app/routing-history" className="inline-flex items-center gap-1 text-xs font-medium text-brand-secondary hover:underline">
              <GitBranch className="h-3.5 w-3.5" />
              View Failover History
              <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Recent Documents */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Documents</CardTitle>
            <CardDescription>Latest humanized writings saved to your history.</CardDescription>
          </div>
          <Link to="/app/history" className="text-xs font-medium text-brand-secondary hover:underline">
            View All →
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentDocuments.length === 0 ? (
            <p className="text-sm text-txt-secondary">No saved documents yet.</p>
          ) : (
            <div className="divide-y divide-border-subtle/70">
              {data.recentDocuments.map((doc) => (
                <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-txt-main">{doc.title}</p>
                    <p className="text-xs text-txt-secondary">
                      {doc.style} • {doc.provider} • {doc.wordCountOutput || 0} words
                    </p>
                  </div>
                  <span className="text-xs text-txt-secondary">
                    {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
