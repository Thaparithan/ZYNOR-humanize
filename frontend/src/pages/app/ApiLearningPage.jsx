import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  BookOpen,
  ShieldAlert,
  PlayCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  OPENROUTER_STEPS,
  OPENROUTER_FIELD_GLOSSARY,
  PROVIDER_GUIDES,
  TUTORIAL_RESOURCES,
} from '../../config/learningGuides';

export function ApiLearningPage() {
  const [activeTab, setActiveTab] = useState('openrouter');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge variant="purple">
            <GraduationCap className="h-3.5 w-3.5" />
            Beginner-Friendly BYOK Education
          </Badge>
          <h1 className="mt-2 text-2xl font-bold text-txt-main sm:text-3xl">API Learning Centre</h1>
          <p className="mt-1 max-w-2xl text-sm text-txt-secondary">
            Learn how to create, limit, and safely connect your own AI API keys from OpenRouter,
            Google Gemini, and Anthropic Claude.
          </p>
        </div>
        <Link to="/app/api-keys">
          <Button>
            <KeyRound className="h-4 w-4" />
            Add Your API Key
          </Button>
        </Link>
      </div>

      {/* Spending Safety Warning Banner */}
      <div className="rounded-2xl border border-status-warning/40 bg-status-warning/10 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-status-warning" />
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="font-semibold text-txt-main">
              Essential Safety Rule: Always Set a Spending Limit & Never Assume Subscriptions = API Credits
            </p>
            <p className="text-txt-secondary">
              Consumer subscriptions (ChatGPT Plus, Claude Pro, Gemini Advanced) do{' '}
              <strong className="text-txt-main">not</strong> provide developer API credits. When
              creating keys, never leave unlimited spending permissions enabled. In ZYNOR HUMANIZE,{' '}
              <strong className="text-txt-main">Free Mode Only</strong> is ON by default so paid
              models are never used silently.
            </p>
          </div>
        </div>
      </div>

      {/* Provider Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'openrouter', label: 'OpenRouter (12-Step Guide)' },
          { id: 'gemini', label: 'Google Gemini' },
          { id: 'anthropic', label: 'Anthropic Claude' },
          { id: 'tutorials', label: 'Guides & Tutorials' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-brand-primary text-white shadow-glow-sm'
                : 'border border-border-subtle bg-bg-card text-txt-secondary hover:text-txt-main'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'openrouter' && (
        <div className="space-y-6">
          {/* Quick Official Links */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>OpenRouter Official Resources</CardTitle>
                  <CardDescription>
                    Primary recommended provider with official :free models and per-key spending limits.
                  </CardDescription>
                </div>
                <Badge variant="free">:free Models Available</Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PROVIDER_GUIDES[0].links.map((item) => (
                <a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-secondary px-4 py-3 text-sm font-medium text-txt-main transition-colors hover:border-brand-primary/60 hover:text-brand-secondary"
                >
                  <span>{item.label}</span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-txt-secondary" />
                </a>
              ))}
            </CardContent>
          </Card>

          {/* 12 Step Walkthrough */}
          <Card>
            <CardHeader>
              <CardTitle>12-Step Guide: Create Your OpenRouter API Key</CardTitle>
              <CardDescription>
                Follow each step carefully to generate a restricted key named ZYNOR-HUMANIZE.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {OPENROUTER_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex items-start gap-3 rounded-xl border border-border-subtle bg-bg-secondary/60 p-4"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-primary/20 font-mono text-xs font-bold text-brand-accent">
                    {item.step}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-txt-main">{item.title}</h3>
                    <p className="text-xs leading-relaxed text-txt-secondary">{item.detail}</p>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-brand-secondary hover:underline"
                      >
                        {item.linkLabel}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Field Explanations + Free Usage Rules */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>API Key Creation Fields Explained</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {OPENROUTER_FIELD_GLOSSARY.map((g) => (
                  <div key={g.field} className="rounded-xl border border-border-subtle bg-bg-secondary/50 p-3">
                    <p className="text-xs font-bold text-brand-accent">{g.field}</p>
                    <p className="mt-1 text-xs text-txt-secondary">{g.explanation}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Free-Only Usage & Quota Expectations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {PROVIDER_GUIDES[0].freeNotes.map((note) => (
                  <div key={note} className="flex items-start gap-2.5 text-sm text-txt-secondary">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                    <span>{note}</span>
                  </div>
                ))}
                <div className="mt-4 rounded-xl border border-status-error/30 bg-status-error/10 p-3 text-xs text-txt-secondary">
                  <div className="flex items-center gap-1.5 font-semibold text-status-error">
                    <ShieldAlert className="h-4 w-4" />
                    Warning Against Unlimited Spending
                  </div>
                  <p className="mt-1">
                    Always configure a credit limit on OpenRouter keys. Even with ZYNOR&apos;s
                    Free-Only Mode, provider-level caps provide essential defense-in-depth.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {(activeTab === 'gemini' || activeTab === 'anthropic') && (
        <div className="space-y-6">
          {PROVIDER_GUIDES.filter((p) => p.id === activeTab).map((guide) => (
            <Card key={guide.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>{guide.name}</CardTitle>
                    <CardDescription>{guide.summary}</CardDescription>
                  </div>
                  <Badge variant={guide.badgeVariant}>{guide.badge}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {guide.id === 'anthropic' && (
                  <div className="rounded-xl border border-status-warning/40 bg-status-warning/10 p-4 text-xs text-txt-secondary">
                    <strong className="text-status-warning">Paid API Disclosure:</strong> Anthropic
                    Claude developer API access is generally paid via prepaid credits and should not
                    be treated as guaranteed free usage. ZYNOR requires explicit user consent before
                    routing to paid models.
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  {guide.links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-secondary px-4 py-2.5 text-sm font-medium text-txt-main hover:border-brand-primary/60 hover:text-brand-secondary"
                    >
                      <span>{link.label}</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ))}
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-txt-main">Step-by-Step Setup</h3>
                  {guide.steps.map((s, idx) => (
                    <div
                      key={s}
                      className="flex items-start gap-3 rounded-xl border border-border-subtle bg-bg-secondary/50 p-3.5 text-sm text-txt-secondary"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-primary/20 font-mono text-xs font-bold text-brand-accent">
                        {idx + 1}
                      </span>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'tutorials' && (
        <Card>
          <CardHeader>
            <CardTitle>Verified Documentation & Walkthrough Resources</CardTitle>
            <CardDescription>
              Direct links to official provider guides covering API key creation, :free model
              discovery, rate limits, and pricing transparency.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {TUTORIAL_RESOURCES.map((res) => (
              <a
                key={res.url}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-bg-secondary/60 p-4 transition-all hover:border-brand-primary/60 hover:shadow-glow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="purple">{res.provider}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-txt-secondary">
                      {res.type === 'Official Guide' ? (
                        <BookOpen className="h-3.5 w-3.5" />
                      ) : (
                        <PlayCircle className="h-3.5 w-3.5" />
                      )}
                      {res.type}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-txt-main group-hover:text-brand-secondary">
                    {res.title}
                  </h3>
                  <p className="mt-1 text-xs text-txt-secondary">{res.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-secondary">
                  Open Official Resource
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </a>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
