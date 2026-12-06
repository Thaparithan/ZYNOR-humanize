import React, { useCallback, useEffect, useState } from 'react';
import { Search, Ban, CheckCircle2, ShieldOff } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { pushToast } = useToast();

  const load = useCallback(() => {
    setLoading(true);
    api
      .get(`/api/v1/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`)
      .then((res) => setUsers(res.users || []))
      .catch((err) => pushToast({ type: 'error', title: 'Failed to load users', message: err.message }))
      .finally(() => setLoading(false));
  }, [search, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (u) => {
    const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
    if (!window.confirm(`Set ${u.email} to ${nextStatus}?`)) return;
    try {
      await api.patch(`/api/v1/admin/users/${u.uid}/status`, { status: nextStatus });
      pushToast({ type: 'success', title: `User ${nextStatus}` });
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Action failed', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">User Management</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Review registered users, account status, and provider counts. Raw API keys are strictly inaccessible.
        </p>
      </div>

      <Card>
        <CardContent>
          <Input
            icon={Search}
            placeholder="Search by full name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <p className="text-sm text-txt-secondary">Loading users…</p>
          ) : users.length === 0 ? (
            <p className="text-sm text-txt-secondary">No users found.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-subtle text-txt-secondary">
                <tr>
                  <th className="pb-3">User</th>
                  <th className="pb-3">Role</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Registered</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/60">
                {users.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-txt-main">{u.fullName || 'Unnamed'}</p>
                      <p className="text-txt-secondary">{u.email}</p>
                    </td>
                    <td className="py-3">
                      <Badge variant={u.role === 'admin' ? 'purple' : 'default'}>{u.role}</Badge>
                    </td>
                    <td className="py-3">
                      <Badge variant={u.status === 'suspended' ? 'error' : 'success'}>
                        {u.status || 'active'}
                      </Badge>
                    </td>
                    <td className="py-3 text-txt-secondary">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 text-right">
                      {u.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1 text-txt-secondary">
                          <ShieldOff className="h-3.5 w-3.5" />
                          Protected
                        </span>
                      ) : (
                        <Button
                          size="xs"
                          variant={u.status === 'suspended' ? 'success' : 'danger'}
                          onClick={() => toggleStatus(u)}
                        >
                          {u.status === 'suspended' ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Reactivate
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5" />
                              Suspend
                            </>
                          )}
                        </Button>
                      )}
                    </td>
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
