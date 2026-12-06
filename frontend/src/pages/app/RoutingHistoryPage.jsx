import React, { useEffect, useState } from 'react';
import { GitBranch, CheckCircle2, XCircle, SkipForward, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { api } from '../../services/apiClient';

export function RoutingHistoryPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | failover | failed

  const load = () => {
    setLoading(true);
    api
      .get('/api/v1/routing-history')
      .then((res) => setEntries(res.history || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = entries.filter((e) => {
    if (filter === 'failover') return e.failoverOccurred;
    if (filter === 'failed') return e.finalStatus === 'failed';
    return true;
  });

  const statusBadge = (status) => {
    if (status === 'success') {
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Successful
        </Badge>
      );
    }
    if (status === 'skipped') {
      return (
        <Badge variant="warning">
          <SkipForward className="h-3 w-3" />
          Skipped
        </Badge>
      );
    }
    return (
      <Badge variant="error">
        <XCircle className="h-3 w-3" />
        Failed
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">Routing & Failover History</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Audit timeline of every Smart AI Router attempt, skip, and automatic provider failover.
            API key values are never recorded.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Requests' },
            { id: 'failover', label: 'Failovers Only' },
            { id: 'failed', label: 'Failed Requests' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                filter === f.id
                  ? 'bg-brand-primary text-white'
                  : 'border border-border-subtle bg-bg-card text-txt-secondary'
              }`}
            >
              {f.label}
            </button>
          ))}
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-2xl bg-bg-card" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="No Routing Events Recorded Yet"
          description="Submit text in Humanizer Studio to see your real-time Smart AI Router timeline, provider hops, and token attribution."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <Card key={item.id || item.requestId}>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/70 pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-txt-secondary">
                      Req #{(item.requestId || '').slice(0, 8)}
                    </span>
                    {statusBadge(item.finalStatus)}
                    {item.failoverOccurred && <Badge variant="purple">Auto Failover</Badge>}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-txt-secondary tabular-nums">
                    <span>
                      Tokens: {(item.inputTokens || 0) + (item.outputTokens || 0)}
                    </span>
                    <span>
                      Cost:{' '}
                      {item.estimatedCostUsd === 0
                        ? '$0.00'
                        : item.estimatedCostUsd != null
                          ? `$${item.estimatedCostUsd.toFixed(6)}`
                          : 'N/A'}
                    </span>
                    <span>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</span>
                  </div>
                </div>

                {/* Chronological Attempt Timeline */}
                <div className="space-y-2">
                  {(item.attempts || []).map((attempt, idx) => (
                    <div
                      key={`${item.requestId}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle/70 bg-bg-secondary/50 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-txt-secondary">
                          {attempt.timestamp
                            ? new Date(attempt.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })
                            : `#${idx + 1}`}
                        </span>
                        <span className="font-semibold text-txt-main">
                          {attempt.provider} • {attempt.nickname}
                        </span>
                        <span className="font-mono text-[11px] text-brand-accent">
                          {attempt.model}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {attempt.reason && (
                          <span className="text-txt-secondary">{attempt.reason}</span>
                        )}
                        {statusBadge(attempt.status)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
