import React, { useCallback, useEffect, useState } from 'react';
import { Megaphone, Send, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input, Textarea, Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { api } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

export function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState('info');
  const [publishing, setPublishing] = useState(false);
  const { pushToast } = useToast();

  const load = useCallback(() => {
    api
      .get('/api/v1/admin/announcements')
      .then((res) => setAnnouncements(res.announcements || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handlePublish = async (e) => {
    e.preventDefault();
    setPublishing(true);
    try {
      await api.post('/api/v1/admin/announcements', { title, message, severity });
      setTitle('');
      setMessage('');
      pushToast({ type: 'success', title: 'Announcement published to users' });
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Publish failed', message: err.message });
    } finally {
      setPublishing(false);
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/api/v1/admin/announcements/${id}`).catch(() => {});
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">System Announcements</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Broadcast maintenance notices, provider advisories, and feature updates to in-app notifications.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-brand-secondary" />
            Publish New Announcement
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePublish} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Input
                  label="Headline"
                  required
                  placeholder="e.g., New OpenRouter Free Models Supported"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <Select label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                <option value="info">Info</option>
                <option value="success">Update / Success</option>
                <option value="warning">Advisory / Warning</option>
              </Select>
            </div>
            <Textarea
              label="Message"
              rows={3}
              required
              placeholder="Write a concise, clear update for users…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Button type="submit" loading={publishing}>
              <Send className="h-4 w-4" />
              Publish Announcement
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {announcements.map((a) => (
          <Card key={a.id}>
            <CardContent className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-txt-main">{a.title}</h3>
                  <Badge variant={a.severity === 'warning' ? 'warning' : 'purple'}>{a.severity}</Badge>
                </div>
                <p className="mt-1 text-xs text-txt-secondary">{a.message}</p>
                <p className="mt-1 text-[11px] text-txt-secondary">
                  {a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}
                </p>
              </div>
              <Button size="xs" variant="danger" onClick={() => handleDelete(a.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
