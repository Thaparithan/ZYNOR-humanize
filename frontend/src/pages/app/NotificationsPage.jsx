import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { api } from '../../services/apiClient';

export function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get('/api/v1/notifications')
      .then((res) => setItems(res.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.patch(`/api/v1/notifications/${id}/read`, {}).catch(() => {});
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllRead = async () => {
    await api.post('/api/v1/notifications/read-all', {}).catch(() => {});
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const iconFor = (severity) => {
    if (severity === 'success') return <CheckCircle2 className="h-5 w-5 text-status-success" />;
    if (severity === 'warning') return <AlertTriangle className="h-5 w-5 text-status-warning" />;
    if (severity === 'error') return <ShieldAlert className="h-5 w-5 text-status-error" />;
    return <Info className="h-5 w-5 text-brand-secondary" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">Notifications</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            API connection health, automatic failover events, security alerts, and platform announcements.
          </p>
        </div>
        {items.some((i) => !i.read) && (
          <Button variant="secondary" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-20 animate-pulse rounded-2xl bg-bg-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All Caught Up"
          description="Important API connection, failover, security, and announcement alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n.id} className={!n.read ? 'border-brand-primary/45' : 'opacity-80'}>
              <CardContent className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0">{iconFor(n.severity)}</div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-txt-main">{n.title}</h3>
                      {!n.read && <Badge variant="purple">New</Badge>}
                      <Badge>{n.type}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-txt-secondary">{n.message}</p>
                    <p className="mt-1.5 text-[11px] text-txt-secondary">
                      {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                    </p>
                  </div>
                </div>
                {!n.read && (
                  <Button size="xs" variant="ghost" onClick={() => markRead(n.id)}>
                    Mark Read
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
