import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ClipboardPaste,
  Trash2,
  FileText,
  Copy,
  Download,
  Edit3,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  KeyRound,
  Save,
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Input';
import { Toggle } from '../../components/ui/Toggle';
import { api } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

const WRITING_STYLES = [
  'Professional',
  'Academic',
  'Conversational',
  'Casual',
  'Simple English',
  'Creative',
  'Concise',
];

const LENGTH_OPTIONS = ['Shorter', 'Similar', 'Longer'];

const LANGUAGES = ['English', 'Tamil', 'Sinhala', 'Spanish', 'French', 'German', 'Hindi', 'Arabic', 'Other'];

const SAMPLE_TEXT =
  'In the current landscape of modern organizational workflows, it is exceedingly important for cross-functional teams to utilize effective communication methodologies in order to ensure that project milestones are achieved in a timely manner. When individuals fail to articulate updates clearly, misunderstandings frequently occur, which subsequently leads to avoidable delays and diminished overall productivity across the enterprise.';

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function HumanizerStudioPage() {
  const [originalText, setOriginalText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [style, setStyle] = useState('Professional');
  const [lengthPref, setLengthPref] = useState('Similar');
  const [language, setLanguage] = useState('English');
  const [preserveMeaning, setPreserveMeaning] = useState(true);
  const [editingOutput, setEditingOutput] = useState(false);

  const [connections, setConnections] = useState([]);
  const [selectedConnectionId, setSelectedConnectionId] = useState('auto');
  const [loading, setLoading] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);
  const [error, setError] = useState('');
  const [resultMeta, setResultMeta] = useState(null);

  const { pushToast } = useToast();

  useEffect(() => {
    Promise.all([
      api.get('/api/v1/api-keys').catch(() => ({ connections: [] })),
      api.get('/api/v1/preferences').catch(() => ({})),
    ]).then(([kRes, pRes]) => {
      setConnections(kRes.connections || []);
      if (pRes.modelPreferences) {
        if (pRes.modelPreferences.defaultStyle) setStyle(pRes.modelPreferences.defaultStyle);
        if (pRes.modelPreferences.defaultLanguage) setLanguage(pRes.modelPreferences.defaultLanguage);
        if (pRes.modelPreferences.defaultLength) setLengthPref(pRes.modelPreferences.defaultLength);
      }
    });
  }, []);

  const originalWords = useMemo(() => countWords(originalText), [originalText]);
  const outputWords = useMemo(() => countWords(outputText), [outputText]);
  const enabledConnections = useMemo(() => connections.filter((c) => c.enabled), [connections]);
  const activeConnectionPreview = useMemo(() => {
    if (selectedConnectionId !== 'auto') {
      return enabledConnections.find((c) => c.id === selectedConnectionId) || null;
    }
    return enabledConnections[0] || null;
  }, [enabledConnections, selectedConnectionId]);

  const runHumanize = async (isRegenerate = false) => {
    if (!originalText.trim()) {
      setError('Please enter or paste text to humanize.');
      return;
    }
    if (enabledConnections.length === 0) {
      setError('Connect at least one enabled AI API key before running live humanization.');
      return;
    }

    setError('');
    setLoading(true);
    setEditingOutput(false);

    const idempotencyKey = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    try {
      const res = await api.post(
        '/api/v1/humanize',
        {
          text: originalText,
          style,
          length: lengthPref,
          language,
          preserveMeaning,
          preferredConnectionId: selectedConnectionId === 'auto' ? undefined : selectedConnectionId,
          regenerate: isRegenerate,
        },
        { idempotencyKey }
      );

      setOutputText(res.humanizedText || '');
      setResultMeta(res);

      if (res.failover?.occurred) {
        pushToast({
          type: 'failover',
          title: 'Automatic AI Failover Activated',
          message: `Switched to ${res.provider} (${res.model}) via ${res.connectionNickname}.`,
          duration: 7000,
        });
      } else {
        pushToast({
          type: 'success',
          title: 'Writing Improved',
          message: `Processed via ${res.provider} • ${res.model}`,
        });
      }
    } catch (err) {
      setError(err.message || 'Humanization failed. Check your connected providers.');
      pushToast({ type: 'error', title: 'Humanization Failed', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setOriginalText(clip);
    } catch {
      pushToast({ type: 'warning', title: 'Clipboard blocked', message: 'Use Ctrl+V to paste directly.' });
    }
  };

  const handleCopy = async () => {
    if (!outputText) return;
    await navigator.clipboard.writeText(outputText);
    pushToast({ type: 'success', title: 'Copied to clipboard' });
  };

  const handleDownloadTxt = () => {
    if (!outputText) return;
    const blob = new Blob([outputText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zynor-humanize-${style.toLowerCase().replace(/\s+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveDocument = async () => {
    if (!outputText.trim()) return;
    setSavingDoc(true);
    try {
      const title = originalText.trim().split(/\s+/).slice(0, 7).join(' ') + '…';
      await api.post('/api/v1/documents', {
        title,
        originalText,
        humanizedText: outputText,
        style,
        length: lengthPref,
        language,
        preserveMeaning,
        provider: resultMeta?.provider || activeConnectionPreview?.provider || 'unknown',
        model: resultMeta?.model || activeConnectionPreview?.selectedModel || 'unknown',
        connectionId: resultMeta?.connectionId || activeConnectionPreview?.id || null,
      });
      pushToast({ type: 'success', title: 'Saved to Document History' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: err.message });
    } finally {
      setSavingDoc(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">Humanizer Studio</h1>
          <p className="text-sm text-txt-secondary">
            Refine awkward or repetitive writing into clear, natural language while preserving meaning.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeConnectionPreview ? (
            <Badge variant="purple">
              {activeConnectionPreview.provider} • {activeConnectionPreview.nickname}
            </Badge>
          ) : (
            <Link to="/app/api-keys?add=openrouter">
              <Button size="sm">
                <KeyRound className="h-4 w-4" />
                Connect API Key First
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* No Provider Connected Gate */}
      {enabledConnections.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-status-warning/40 bg-status-warning/10 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
            <span className="text-txt-secondary">
              <strong className="text-txt-main">Live AI processing is locked</strong> until you
              connect at least one enabled API key. Visit API Keys or the API Learning Centre to set
              up OpenRouter (:free), Google Gemini, or Anthropic Claude.
            </span>
          </div>
          <Link to="/app/api-keys">
            <Button size="xs">Connect Key</Button>
          </Link>
        </div>
      )}

      {/* Failover Notification Banner */}
      {resultMeta?.failover?.occurred && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-primary/50 bg-brand-primary/15 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <GitBranch className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
            <div>
              <p className="font-semibold text-txt-main">
                Your previous AI connection became temporarily unavailable. ZYNOR HUMANIZE switched
                to your next eligible model.
              </p>
              <p className="mt-0.5 text-txt-secondary">
                Active failover result: <strong className="text-txt-main">{resultMeta.provider}</strong>{' '}
                — <code className="text-brand-accent">{resultMeta.model}</code> ({resultMeta.connectionNickname})
              </p>
            </div>
          </div>
          <Link to="/app/routing-history" className="font-semibold text-brand-accent hover:underline">
            Inspect Failover Log →
          </Link>
        </div>
      )}

      {/* Studio Controls Toolbar */}
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <Select label="Writing Style" value={style} onChange={(e) => setStyle(e.target.value)}>
            {WRITING_STYLES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Select label="Length" value={lengthPref} onChange={(e) => setLengthPref(e.target.value)}>
            {LENGTH_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>

          <Select label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </Select>

          <Select
            label="Routing Connection"
            value={selectedConnectionId}
            onChange={(e) => setSelectedConnectionId(e.target.value)}
          >
            <option value="auto">Smart AI Router (Priority Auto)</option>
            {enabledConnections.map((c, idx) => (
              <option key={c.id} value={c.id}>
                P{idx + 1}: {c.nickname} ({c.provider})
              </option>
            ))}
          </Select>

          <div className="flex h-[42px] items-center rounded-xl border border-border-subtle bg-bg-secondary px-3">
            <Toggle
              checked={preserveMeaning}
              onChange={setPreserveMeaning}
              label="Preserve Meaning"
            />
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-status-error/40 bg-status-error/10 p-4 text-sm text-status-error">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Two-Column Responsive Editor (Stacked on mobile) */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* LEFT: Original Text */}
        <Card className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-txt-secondary">
              Original Text
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button size="xs" variant="ghost" onClick={handlePaste}>
                <ClipboardPaste className="h-3.5 w-3.5" />
                Paste
              </Button>
              <Button size="xs" variant="ghost" onClick={() => setOriginalText(SAMPLE_TEXT)}>
                <FileText className="h-3.5 w-3.5" />
                Sample
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setOriginalText('');
                  setError('');
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </Button>
            </div>
          </div>

          <textarea
            aria-label="Original Text"
            value={originalText}
            onChange={(e) => setOriginalText(e.target.value)}
            placeholder="Paste or type your awkward, stiff, or repetitive draft here…"
            className="min-h-[300px] w-full flex-1 resize-y bg-transparent p-4 text-sm leading-relaxed text-txt-main placeholder:text-txt-secondary/60 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-bg-secondary/50 px-4 py-3">
            <div className="flex items-center gap-3 text-xs text-txt-secondary tabular-nums">
              <span>{originalWords} words</span>
              <span>•</span>
              <span>{originalText.length} chars</span>
            </div>
            <Button
              loading={loading}
              disabled={!originalText.trim() || enabledConnections.length === 0}
              onClick={() => runHumanize(false)}
            >
              <Sparkles className="h-4 w-4" />
              Humanize Text
            </Button>
          </div>
        </Card>

        {/* RIGHT: Humanized Text */}
        <Card className="flex flex-col border-brand-primary/30">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-secondary">
                Humanized Text
              </span>
              {resultMeta && (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" />
                  Ready
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                size="xs"
                variant="ghost"
                disabled={!outputText}
                onClick={() => setEditingOutput((v) => !v)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                {editingOutput ? 'Done' : 'Edit'}
              </Button>
              <Button
                size="xs"
                variant="ghost"
                disabled={!outputText || loading}
                onClick={() => runHumanize(true)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </Button>
              <Button size="xs" variant="ghost" disabled={!outputText} onClick={handleCopy}>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
              <Button size="xs" variant="ghost" disabled={!outputText} onClick={handleDownloadTxt}>
                <Download className="h-3.5 w-3.5" />
                TXT
              </Button>
            </div>
          </div>

          <div className="relative min-h-[300px] flex-1 p-4">
            {loading ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-center">
                <div className="h-9 w-9 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
                <p className="text-sm font-medium text-txt-main">
                  Routing through Smart AI Router…
                </p>
                <p className="text-xs text-txt-secondary">
                  Polishing flow and clarity in {style} style ({language})
                </p>
              </div>
            ) : !outputText ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-sm text-txt-secondary">
                <Sparkles className="mb-3 h-8 w-8 text-brand-primary/50" />
                <p>Your clear, natural rewritten output will appear here.</p>
              </div>
            ) : editingOutput ? (
              <textarea
                aria-label="Edit Humanized Output"
                value={outputText}
                onChange={(e) => setOutputText(e.target.value)}
                className="min-h-[280px] w-full resize-y rounded-xl border border-brand-primary/40 bg-bg-secondary p-3 text-sm leading-relaxed text-txt-main focus:outline-none"
              />
            ) : (
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-txt-main">
                {outputText}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-bg-secondary/50 px-4 py-3">
            <div className="flex items-center gap-3 text-xs text-txt-secondary tabular-nums">
              <span>{outputWords} words</span>
              <span>•</span>
              <span>{outputText.length} chars</span>
            </div>
            <Button
              size="sm"
              variant="secondary"
              disabled={!outputText || savingDoc}
              loading={savingDoc}
              onClick={handleSaveDocument}
            >
              <Save className="h-3.5 w-3.5" />
              Save to History
            </Button>
          </div>
        </Card>
      </div>

      {/* Live Token, Provider & Cost Telemetry Strip */}
      <Card>
        <CardContent className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <p className="text-txt-secondary">Provider</p>
            <p className="mt-0.5 font-semibold text-txt-main">
              {resultMeta?.provider || activeConnectionPreview?.provider || '—'}
            </p>
          </div>
          <div className="lg:col-span-2">
            <p className="text-txt-secondary">Model & Connection</p>
            <p className="mt-0.5 truncate font-mono text-brand-accent">
              {resultMeta?.model || activeConnectionPreview?.selectedModel || '—'}
            </p>
            <p className="truncate text-[11px] text-txt-secondary">
              {resultMeta?.connectionNickname || activeConnectionPreview?.nickname || 'No active key'}
            </p>
          </div>
          <div>
            <p className="text-txt-secondary">Input / Output Tokens</p>
            <p className="mt-0.5 font-semibold tabular-nums text-txt-main">
              {resultMeta?.usage
                ? `${resultMeta.usage.inputTokens ?? 'N/A'} / ${resultMeta.usage.outputTokens ?? 'N/A'}`
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-txt-secondary">Total Tokens</p>
            <p className="mt-0.5 font-semibold tabular-nums text-txt-main">
              {resultMeta?.usage?.totalTokens != null
                ? resultMeta.usage.totalTokens.toLocaleString()
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-txt-secondary">Est. Request Cost</p>
            <p className="mt-0.5 font-semibold tabular-nums text-txt-main">
              {resultMeta?.estimatedCostUsd === 0
                ? '$0.00 (Free Model)'
                : resultMeta?.estimatedCostUsd != null
                  ? `$${Number(resultMeta.estimatedCostUsd).toFixed(6)}`
                  : 'Unavailable from provider'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
