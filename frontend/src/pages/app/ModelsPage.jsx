import React, { useCallback, useEffect, useState } from 'react';
import { Search, RefreshCw, Boxes, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { api } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

export function ModelsPage() {
  const [models, setModels] = useState([]);
  const [connections, setConnections] = useState([]);
  const [prefs, setPrefs] = useState({ freeOnlyMode: true, allowPaidFallback: false });
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [assignModel, setAssignModel] = useState(null);
  const [targetConnectionId, setTargetConnectionId] = useState('');
  const [paidConsentModal, setPaidConsentModal] = useState(null);

  const { pushToast } = useToast();

  const loadData = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [mRes, kRes, pRes] = await Promise.all([
        api.get(`/api/v1/models${forceRefresh ? '?refresh=true' : ''}`),
        api.get('/api/v1/api-keys').catch(() => ({ connections: [] })),
        api.get('/api/v1/preferences').catch(() => ({})),
      ]);
      setModels(mRes.models || []);
      setConnections(kRes.connections || []);
      if (pRes.providerPreferences) setPrefs(pRes.providerPreferences);
      if (forceRefresh) {
        pushToast({ type: 'success', title: 'Model catalogue refreshed' });
      }
    } catch (err) {
      pushToast({ type: 'error', title: 'Failed to load models', message: err.message });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const filtered = models.filter((m) => {
    if (providerFilter !== 'all' && m.provider !== providerFilter) return false;
    if (tierFilter === 'free' && !m.isFree) return false;
    if (tierFilter === 'paid' && m.isFree) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSelectClick = (model) => {
    if (!model.isFree && (prefs.freeOnlyMode || !prefs.allowPaidFallback)) {
      setPaidConsentModal(model);
      return;
    }
    openAssign(model);
  };

  const openAssign = (model) => {
    const matchingConns = connections.filter((c) => c.provider === model.provider);
    setAssignModel(model);
    setTargetConnectionId(matchingConns[0]?.id || '');
  };

  const confirmAssign = async () => {
    if (!assignModel || !targetConnectionId) return;
    try {
      await api.patch(`/api/v1/api-keys/${targetConnectionId}`, {
        selectedModel: assignModel.id,
        modelIsFree: assignModel.isFree,
      });
      pushToast({
        type: 'success',
        title: 'Model assigned',
        message: `${assignModel.name} is now active on your selected connection.`,
      });
      setAssignModel(null);
      loadData(false);
    } catch (err) {
      pushToast({ type: 'error', title: 'Assignment failed', message: err.message });
    }
  };

  const matchingConnections = assignModel
    ? connections.filter((c) => c.provider === assignModel.provider)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">AI Model Discovery & Selection</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Explore dynamically retrieved OpenRouter, Google Gemini, and Anthropic Claude models.
            Free models are clearly badged; paid models never activate silently.
          </p>
        </div>
        <Button variant="secondary" loading={refreshing} onClick={() => loadData(true)}>
          <RefreshCw className="h-4 w-4" />
          Refresh Catalogue
        </Button>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <Input
              icon={Search}
              placeholder="Search models by name, ID, or capability…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={providerFilter} onChange={(e) => setProviderFilter(e.target.value)}>
            <option value="all">All Providers</option>
            <option value="openrouter">OpenRouter</option>
            <option value="gemini">Google Gemini</option>
            <option value="anthropic">Anthropic Claude</option>
          </Select>
          <Select value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}>
            <option value="all">Free & Paid Models</option>
            <option value="free">FREE Only</option>
            <option value="paid">PAID Only</option>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-2xl bg-bg-card" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((model) => {
            const isAssigned = connections.some(
              (c) => c.provider === model.provider && c.selectedModel === model.id
            );
            return (
              <Card key={`${model.provider}-${model.id}`} hover>
                <CardContent className="flex h-full flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="purple">{model.provider}</Badge>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={model.isFree ? 'free' : 'paid'}>
                          {model.isFree ? 'FREE' : 'PAID'}
                        </Badge>
                        {isAssigned && (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" />
                            Active
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-txt-main">{model.name}</h3>
                      <p className="truncate font-mono text-[11px] text-brand-accent">{model.id}</p>
                    </div>

                    <p className="line-clamp-3 text-xs leading-relaxed text-txt-secondary">
                      {model.description || 'General-purpose writing and text refinement model.'}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-border-subtle/70 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-txt-secondary">
                      <span>
                        Context:{' '}
                        <strong className="text-txt-main">
                          {model.contextLength ? `${Math.round(model.contextLength / 1000)}K` : 'Provider-defined'}
                        </strong>
                      </span>
                      <span>
                        {model.isFree
                          ? '$0 / 1M tokens (Quota limited)'
                          : model.pricing?.promptPer1M != null
                            ? `$${model.pricing.promptPer1M}/1M in • $${model.pricing.completionPer1M}/1M out`
                            : 'See provider pricing'}
                      </span>
                    </div>

                    <Button
                      size="sm"
                      variant={isAssigned ? 'secondary' : 'primary'}
                      className="w-full"
                      onClick={() => handleSelectClick(model)}
                    >
                      <Boxes className="h-3.5 w-3.5" />
                      {isAssigned ? 'Assign to Another Key' : 'Select Model'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Assign Model to Connection Modal */}
      <Modal
        open={Boolean(assignModel)}
        onClose={() => setAssignModel(null)}
        title={`Assign ${assignModel?.name || 'Model'}`}
      >
        {matchingConnections.length === 0 ? (
          <div className="space-y-4 text-sm text-txt-secondary">
            <p>
              You do not have a connected <strong>{assignModel?.provider}</strong> API key yet. Add
              one in API Keys to use this model.
            </p>
            <Button onClick={() => setAssignModel(null)} variant="secondary" className="w-full">
              Close
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Select
              label="Choose Connected API Key"
              value={targetConnectionId}
              onChange={(e) => setTargetConnectionId(e.target.value)}
            >
              {matchingConnections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nickname} ({c.maskedKey})
                </option>
              ))}
            </Select>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setAssignModel(null)}>
                Cancel
              </Button>
              <Button onClick={confirmAssign}>Apply Model</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Paid Model Protection Notice */}
      <Modal
        open={Boolean(paidConsentModal)}
        onClose={() => setPaidConsentModal(null)}
        title="Paid Model Restricted by Free-Only Protection"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-status-warning/40 bg-status-warning/10 p-3 text-xs text-status-warning">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              <strong>{paidConsentModal?.name}</strong> requires paid API credits billed directly by{' '}
              <strong>{paidConsentModal?.provider}</strong>. Your account currently has Free Mode
              Only enabled or Paid Model Fallback disabled.
            </p>
          </div>
          <p className="text-xs text-txt-secondary">
            ZYNOR HUMANIZE never silently activates paid models. To authorize paid usage, enable
            Paid Model Fallback explicitly in Settings—or assign it now and authorize paid usage in
            Settings before sending requests.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPaidConsentModal(null)}>
              Keep Free-Only
            </Button>
            <Button
              onClick={() => {
                const m = paidConsentModal;
                setPaidConsentModal(null);
                openAssign(m);
              }}
            >
              Assign Model Anyway (Still Blocked Until Authorized)
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
