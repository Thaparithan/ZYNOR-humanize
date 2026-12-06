import React, { useEffect, useState } from 'react';
import { ShieldAlert, ClipboardList } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { api } from '../../services/apiClient';

export function AdminSecurityPage() {
  const [tab, setTab] = useState('security');
  const [securityEvents, setSecurityEvents] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);

  useEffect(() => {
    api
      .get('/api/v1/admin/security-logs')
      .then((res) => {
        setSecurityEvents(res.securityEvents || []);
        setAdminLogs(res.adminLogs || []);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">Security Logs & Audit History</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Immutable records of login attempts, 2FA verifications, lockouts, and owner admin actions.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('security')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
            tab === 'security' ? 'bg-brand-primary text-white' : 'border border-border-subtle bg-bg-card text-txt-secondary'
          }`}
        >
          <ShieldAlert className="h-4 w-4" />
          Security Events ({securityEvents.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('audit')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
            tab === 'audit' ? 'bg-brand-primary text-white' : 'border border-border-subtle bg-bg-card text-txt-secondary'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Admin Audit Trail ({adminLogs.length})
        </button>
      </div>

      <Card>
        <CardContent className="space-y-2.5">
          {tab === 'security' ? (
            securityEvents.length === 0 ? (
              <p className="text-sm text-txt-secondary">No security events logged yet.</p>
            ) : (
              securityEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-secondary/60 px-4 py-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-txt-main">{ev.eventType}</span>
                      <Badge
                        variant={
                          ev.severity === 'high' ? 'error' : ev.severity === 'medium' ? 'warning' : 'default'
                        }
                      >
                        {ev.severity || 'info'}
                      </Badge>
                    </div>
                    <p className="text-txt-secondary">
                      User: {ev.uid || 'anonymous'} • IP: {ev.ipAddress || 'n/a'}
                    </p>
                  </div>
                  <span className="text-txt-secondary">
                    {ev.createdAt ? new Date(ev.createdAt).toLocaleString() : ''}
                  </span>
                </div>
              ))
            )
          ) : adminLogs.length === 0 ? (
            <p className="text-sm text-txt-secondary">No admin audit actions logged yet.</p>
          ) : (
            adminLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-secondary/60 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-txt-main">{log.action}</p>
                  <p className="text-txt-secondary">
                    Admin: {log.adminUid} {log.targetUid ? `• Target: ${log.targetUid}` : ''}
                  </p>
                </div>
                <span className="text-txt-secondary">
                  {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
