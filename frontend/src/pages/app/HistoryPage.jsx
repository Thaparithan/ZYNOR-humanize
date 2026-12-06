import React, { useCallback, useEffect, useState } from 'react';
import { Search, FileClock, Eye, Trash2, Edit3, Save } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import { api } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

export function HistoryPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [styleFilter, setStyleFilter] = useState('all');
  const [providerFilter, setProviderFilter] = useState('all');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [editDoc, setEditDoc] = useState(null);
  const { pushToast } = useToast();

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/v1/documents');
      setDocuments(res.documents || []);
    } catch (err) {
      pushToast({ type: 'error', title: 'Could not load documents', message: err.message });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const filtered = documents.filter((d) => {
    if (styleFilter !== 'all' && d.style !== styleFilter) return false;
    if (providerFilter !== 'all' && d.provider !== providerFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (d.title || '').toLowerCase().includes(q) ||
        (d.originalText || '').toLowerCase().includes(q) ||
        (d.humanizedText || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.title}" permanently?`)) return;
    try {
      await api.delete(`/api/v1/documents/${doc.id}`);
      pushToast({ type: 'success', title: 'Document deleted' });
      loadDocs();
    } catch (err) {
      pushToast({ type: 'error', title: 'Delete failed', message: err.message });
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editDoc) return;
    try {
      await api.patch(`/api/v1/documents/${editDoc.id}`, {
        title: editDoc.title,
        humanizedText: editDoc.humanizedText,
      });
      pushToast({ type: 'success', title: 'Document updated' });
      setEditDoc(null);
      loadDocs();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">Document History</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Search, review, edit, or permanently delete your private humanized documents.
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <Input
              icon={Search}
              placeholder="Search titles or text content…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={styleFilter} onChange={(e) => setStyleFilter(e.target.value)}>
            <option value="all">All Writing Styles</option>
            {['Professional', 'Academic', 'Conversational', 'Casual', 'Simple English', 'Creative', 'Concise'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          </Select>
          <Select value={providerFilter} onChange={(e) => setProviderFilter(e.target.value)}>
            <option value="all">All Providers</option>
            <option value="openrouter">OpenRouter</option>
            <option value="gemini">Google Gemini</option>
            <option value="anthropic">Anthropic Claude</option>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-bg-card" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileClock}
          title="No Matching Documents"
          description="Save outputs from Humanizer Studio to build your searchable private archive."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((doc) => (
            <Card key={doc.id} hover>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-txt-main">{doc.title}</h3>
                    <Badge variant="purple">{doc.style}</Badge>
                    <Badge>{doc.provider}</Badge>
                  </div>
                  <p className="line-clamp-1 text-xs text-txt-secondary">{doc.humanizedText}</p>
                  <p className="text-[11px] text-txt-secondary">
                    Model: <span className="font-mono">{doc.model}</span> •{' '}
                    {doc.wordCountOutput || 0} words •{' '}
                    {doc.createdAt ? new Date(doc.createdAt).toLocaleString() : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button size="xs" variant="secondary" onClick={() => setPreviewDoc(doc)}>
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <Button size="xs" variant="secondary" onClick={() => setEditDoc({ ...doc })}>
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button size="xs" variant="danger" onClick={() => handleDelete(doc)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || 'Document Preview'}
        maxWidth="max-w-3xl"
      >
        {previewDoc && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-txt-secondary">Original Text</p>
              <div className="max-h-80 overflow-y-auto rounded-xl border border-border-subtle bg-bg-secondary p-3 text-xs leading-relaxed text-txt-secondary whitespace-pre-wrap">
                {previewDoc.originalText}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-brand-secondary">Humanized Output</p>
              <div className="max-h-80 overflow-y-auto rounded-xl border border-brand-primary/30 bg-bg-secondary p-3 text-xs leading-relaxed text-txt-main whitespace-pre-wrap">
                {previewDoc.humanizedText}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal open={Boolean(editDoc)} onClose={() => setEditDoc(null)} title="Edit Saved Document" maxWidth="max-w-2xl">
        {editDoc && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <Input
              label="Document Title"
              value={editDoc.title}
              onChange={(e) => setEditDoc((d) => ({ ...d, title: e.target.value }))}
              required
            />
            <Textarea
              label="Humanized Output"
              rows={8}
              value={editDoc.humanizedText}
              onChange={(e) => setEditDoc((d) => ({ ...d, humanizedText: e.target.value }))}
              required
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditDoc(null)}>
                Cancel
              </Button>
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
