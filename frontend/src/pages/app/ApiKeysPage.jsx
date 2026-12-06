import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  KeyRound,
  Plus,
  GripVertical,
  Trash2,
  RefreshCw,
  Edit3,
  BarChart2,
  ShieldCheck,
  AlertTriangle,
  Power,
  Replace,
  GraduationCap,
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import { api } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

const PROVIDER_LABELS = {
  openrouter: 'OpenRouter',
  gemini: 'Google Gemini',
  anthropic: 'Anthropic Claude',
};

const QUICK_MODELS = {
  openrouter: [
    'meta-llama/llama-3.3-70b-instruct:free',
    'mistralai/mistral-small-3.1-24b-instruct:free',
    'google/gemma-3-27b-it:free',
    'qwen/qwen-2.5-72b-instruct:free',
  ],
  gemini: ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-1.5-flash'],
  anthropic: ['claude-3-5-haiku-latest', 'claude-sonnet-4-20250514'],
};

function SortableKeyRow({ conn, index, onTest, onToggle, onEdit, onReplace, onDelete, onUsage, testingId }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: conn.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
  };

  const statusVariant =
    conn.status === 'connected'
      ? 'success'
      : conn.status === 'rate_limited' || conn.status === 'cooldown'
        ? 'warning'
        : conn.status === 'invalid'
          ? 'error'
          : 'default';

  return (
    <div ref={setNodeRef} style={style}>
      <Card className={!conn.enabled ? 'opacity-65' : ''}>
        <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              className="mt-1 cursor-grab rounded-lg p-1 text-txt-secondary hover:bg-bg-elevated hover:text-txt-main active:cursor-grabbing"
              aria-label={`Drag to reorder priority for ${conn.nickname}`}
              {...attributes}
              {...listeners}
            >
              <GripVertical className="h-5 w-5" />
            </button>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-6 items-center rounded-md bg-brand-primary/20 px-2 font-mono text-xs font-bold text-brand-accent">
                  P{index + 1}
                </span>
                <h3 className="truncate text-base font-semibold text-txt-main">{conn.nickname}</h3>
                <Badge variant="purple">{PROVIDER_LABELS[conn.provider] || conn.provider}</Badge>
                <Badge variant={conn.modelIsFree ? 'free' : 'paid'}>
                  {conn.modelIsFree ? 'FREE' : 'PAID'}
                </Badge>
                <Badge variant={statusVariant}>{conn.status || 'connected'}</Badge>
                {conn.storageMode === 'session' && <Badge variant="warning">Session-Only</Badge>}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-txt-secondary">
                <span className="font-mono">Key: {conn.maskedKey}</span>
                <span className="truncate">
                  Model: <strong className="font-mono text-txt-main">{conn.selectedModel}</strong>
                </span>
                <span>
                  Last used:{' '}
                  {conn.lastUsedAt ? new Date(conn.lastUsedAt).toLocaleString() : 'Never used'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="xs"
              variant="secondary"
              loading={testingId === conn.id}
              onClick={() => onTest(conn.id)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Test
            </Button>
            <Button size="xs" variant="secondary" onClick={() => onEdit(conn)}>
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button size="xs" variant="secondary" onClick={() => onReplace(conn)}>
              <Replace className="h-3.5 w-3.5" />
              Replace Key
            </Button>
            <Button size="xs" variant="secondary" onClick={() => onUsage(conn)}>
              <BarChart2 className="h-3.5 w-3.5" />
              Usage
            </Button>
            <Button
              size="xs"
              variant={conn.enabled ? 'outline' : 'success'}
              onClick={() => onToggle(conn)}
            >
              <Power className="h-3.5 w-3.5" />
              {conn.enabled ? 'Disable' : 'Enable'}
            </Button>
            <Button size="xs" variant="danger" onClick={() => onDelete(conn)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function ApiKeysPage() {
  const [searchParams] = useSearchParams();
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [testingId, setTestingId] = useState(null);

  const [addOpen, setAddOpen] = useState(Boolean(searchParams.get('add')));
  const [addForm, setAddForm] = useState({
    provider: searchParams.get('add') || 'openrouter',
    nickname: '',
    apiKey: '',
    selectedModel: QUICK_MODELS[searchParams.get('add') || 'openrouter']?.[0] || QUICK_MODELS.openrouter[0],
    storageMode: 'vault',
  });
  const [submitting, setSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [replacementKey, setReplacementKey] = useState('');
  const [usageTarget, setUsageTarget] = useState(null);
  const [usageStats, setUsageStats] = useState(null);

  const { pushToast } = useToast();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchConnections = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/v1/api-keys');
      setConnections(res.connections || []);
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to load API keys', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    fetchConnections();
  }, [fetchConnections]);

  const handleAddKey = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/v1/api-keys', {
        provider: addForm.provider,
        nickname: addForm.nickname.trim() || `${PROVIDER_LABELS[addForm.provider]} Key`,
        apiKey: addForm.apiKey.trim(),
        selectedModel: addForm.selectedModel.trim(),
        storageMode: addForm.storageMode,
      });
      pushToast({
        type: 'success',
        title: 'API Key Connected',
        message: 'Encrypted and added to your Smart AI Router priority chain.',
      });
      setAddOpen(false);
      setAddForm((f) => ({ ...f, nickname: '', apiKey: '' }));
      fetchConnections();
    } catch (err) {
      pushToast({ type: 'error', title: 'Could not add API key', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = connections.findIndex((c) => c.id === active.id);
    const newIndex = connections.findIndex((c) => c.id === over.id);
    const reordered = arrayMove(connections, oldIndex, newIndex);
    setConnections(reordered);

    try {
      await api.put('/api/v1/api-keys/reorder', {
        orderedIds: reordered.map((c) => c.id),
      });
      pushToast({ type: 'success', title: 'Routing priority saved' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Reorder failed', message: err.message });
      fetchConnections();
    }
  };

  const handleTest = async (id) => {
    setTestingId(id);
    try {
      const res = await api.post(`/api/v1/api-keys/${id}/test`, {});
      pushToast({
        type: res.valid ? 'success' : 'error',
        title: res.valid ? 'Connection Healthy' : 'Connection Failed',
        message: res.message,
      });
      fetchConnections();
    } catch (err) {
      pushToast({ type: 'error', title: 'Test failed', message: err.message });
    } finally {
      setTestingId(null);
    }
  };

  const handleToggle = async (conn) => {
    try {
      await api.patch(`/api/v1/api-keys/${conn.id}`, { enabled: !conn.enabled });
      fetchConnections();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: err.message });
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await api.patch(`/api/v1/api-keys/${editTarget.id}`, {
        nickname: editTarget.nickname,
        selectedModel: editTarget.selectedModel,
      });
      pushToast({ type: 'success', title: 'Connection updated' });
      setEditTarget(null);
      fetchConnections();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: err.message });
    }
  };

  const handleReplaceSubmit = async (e) => {
    e.preventDefault();
    if (!replaceTarget || !replacementKey.trim()) return;
    try {
      await api.put(`/api/v1/api-keys/${replaceTarget.id}/secret`, {
        apiKey: replacementKey.trim(),
      });
      pushToast({
        type: 'success',
        title: 'API Key Replaced',
        message: 'Previous encrypted credential was securely overwritten.',
      });
      setReplaceTarget(null);
      setReplacementKey('');
      fetchConnections();
    } catch (err) {
      pushToast({ type: 'error', title: 'Replacement failed', message: err.message });
    }
  };

  const handleDelete = async (conn) => {
    if (!window.confirm(`Permanently delete "${conn.nickname}" and purge its encrypted key?`)) return;
    try {
      await api.delete(`/api/v1/api-keys/${conn.id}`);
      pushToast({ type: 'success', title: 'API key permanently deleted' });
      fetchConnections();
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', message: err.message });
    }
  };

  const handleViewUsage = async (conn) => {
    setUsageTarget(conn);
    setUsageStats(null);
    try {
      const res = await api.get(`/api/v1/usage?connectionId=${conn.id}`);
      setUsageStats(res.summary);
    } catch {
      setUsageStats({ totalRequests: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0 });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">API Key Management & Routing Priority</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Connect multiple keys across OpenRouter, Gemini, and Anthropic. Drag rows to reorder
            Smart AI Router failover priority.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/app/api-learning">
            <Button variant="secondary">
              <GraduationCap className="h-4 w-4" />
              API Setup Guide
            </Button>
          </Link>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add API Key
          </Button>
        </div>
      </div>

      {/* Security & Quota Transparency Banner */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-brand-primary/30 bg-bg-card p-4 text-xs">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" />
          <p className="text-txt-secondary">
            <strong className="text-txt-main">Zero Key Exposure:</strong> Saved keys are encrypted
            with AES-256-GCM on our backend and shown masked only. Full keys are never returned or
            stored in browser storage.
          </p>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-status-warning/30 bg-bg-card p-4 text-xs">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-status-warning" />
          <p className="text-txt-secondary">
            <strong className="text-txt-main">Provider Quota Notice:</strong> Multiple API keys
            created under the same provider account may still share the same underlying rate limit
            or free quota.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-bg-card" />
          ))}
        </div>
      ) : connections.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="No API Keys Connected Yet"
          description="Add your own OpenRouter, Google Gemini, or Anthropic API key to unlock the Humanizer Studio and Smart AI Router."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Your First API Key
              </Button>
              <Link to="/app/api-learning">
                <Button variant="secondary">Learn How to Get a Free Key</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={connections.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {connections.map((conn, idx) => (
                <SortableKeyRow
                  key={conn.id}
                  conn={conn}
                  index={idx}
                  testingId={testingId}
                  onTest={handleTest}
                  onToggle={handleToggle}
                  onEdit={(c) => setEditTarget({ ...c })}
                  onReplace={(c) => setReplaceTarget(c)}
                  onDelete={handleDelete}
                  onUsage={handleViewUsage}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Add API Key Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New API Key"
        description="Connect another provider or key to strengthen your automatic failover pool."
      >
        <form onSubmit={handleAddKey} className="space-y-4">
          <Select
            label="AI Provider"
            value={addForm.provider}
            onChange={(e) => {
              const p = e.target.value;
              setAddForm((f) => ({
                ...f,
                provider: p,
                selectedModel: QUICK_MODELS[p]?.[0] || '',
              }));
            }}
          >
            <option value="openrouter">OpenRouter (Primary — :free Models)</option>
            <option value="gemini">Google Gemini</option>
            <option value="anthropic">Anthropic Claude (Paid API)</option>
          </Select>

          <Input
            label="Custom Connection Name"
            placeholder="e.g., OpenRouter Key 01"
            required
            value={addForm.nickname}
            onChange={(e) => setAddForm((f) => ({ ...f, nickname: e.target.value }))}
          />

          <Input
            label="Secret API Key"
            type="password"
            placeholder="Paste your provider API key"
            required
            value={addForm.apiKey}
            onChange={(e) => setAddForm((f) => ({ ...f, apiKey: e.target.value }))}
            helperText="Stored encrypted server-side or in session-only memory."
          />

          <Input
            label="Selected Model ID"
            value={addForm.selectedModel}
            onChange={(e) => setAddForm((f) => ({ ...f, selectedModel: e.target.value }))}
            helperText={`Suggested: ${(QUICK_MODELS[addForm.provider] || []).join(', ')}`}
            required
          />

          <Select
            label="Credential Storage Mode"
            value={addForm.storageMode}
            onChange={(e) => setAddForm((f) => ({ ...f, storageMode: e.target.value }))}
          >
            <option value="vault">Remember Key (Encrypted AES-256-GCM Vault)</option>
            <option value="session">Session-Only (Never persisted to database)</option>
          </Select>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Save API Key
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Name & Model Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Connection Settings"
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <Input
              label="Connection Nickname"
              value={editTarget.nickname}
              onChange={(e) => setEditTarget((t) => ({ ...t, nickname: e.target.value }))}
              required
            />
            <Input
              label="Model ID"
              value={editTarget.selectedModel}
              onChange={(e) => setEditTarget((t) => ({ ...t, selectedModel: e.target.value }))}
              required
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setEditTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Replace Key Modal */}
      <Modal
        open={Boolean(replaceTarget)}
        onClose={() => {
          setReplaceTarget(null);
          setReplacementKey('');
        }}
        title={`Replace Key — ${replaceTarget?.nickname || ''}`}
        description="Your previous API key is never displayed and will be securely overwritten."
      >
        <form onSubmit={handleReplaceSubmit} className="space-y-4">
          <Input
            label="New Secret API Key"
            type="password"
            required
            placeholder="Paste replacement key"
            value={replacementKey}
            onChange={(e) => setReplacementKey(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReplaceTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Overwrite Secret Key</Button>
          </div>
        </form>
      </Modal>

      {/* Per-Key Usage Modal */}
      <Modal
        open={Boolean(usageTarget)}
        onClose={() => setUsageTarget(null)}
        title={`Usage Summary — ${usageTarget?.nickname || ''}`}
      >
        {usageStats ? (
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
              <p className="text-xs text-txt-secondary">API Requests</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-txt-main">
                {usageStats.totalRequests || 0}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
              <p className="text-xs text-txt-secondary">Total Tokens</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-txt-main">
                {(usageStats.totalTokens || 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
              <p className="text-xs text-txt-secondary">Input Tokens</p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-txt-main">
                {(usageStats.inputTokens || 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-secondary p-4">
              <p className="text-xs text-txt-secondary">Output Tokens</p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-txt-main">
                {(usageStats.outputTokens || 0).toLocaleString()}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-txt-secondary">Loading key usage…</p>
        )}
      </Modal>
    </div>
  );
}
