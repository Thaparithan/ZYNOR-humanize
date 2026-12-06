import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Sliders,
  ShieldCheck,
  KeyRound,
  GitBranch,
  Cpu,
  Activity,
  CheckCircle2,
  GraduationCap,
  Briefcase,
  PenTool,
  Layers,
  Lock,
  Search,
  BookOpen,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

const PREVIEW_SAMPLES = {
  Professional: {
    original:
      'In order to effectively facilitate the completion of the quarterly review process, it is imperative that all team members utilize the designated portal to submit their individual performance metrics prior to the end of the business day on Friday.',
    humanized:
      'To keep our quarterly review on schedule, please submit your performance metrics through the team portal by the end of the day Friday.',
    provider: 'OpenRouter',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
  },
  Academic: {
    original:
      'The results of the study demonstrate a thing where students who read regularly get much better grades and also understand complicated subjects more easily than those who do not read much.',
    humanized:
      'The findings indicate that students who maintain consistent reading habits achieve stronger academic performance and demonstrate deeper comprehension of complex material than less frequent readers.',
    provider: 'Google Gemini',
    model: 'gemini-2.0-flash',
  },
  Conversational: {
    original:
      'Users are hereby advised that the software update contains numerous enhancements to operational efficiency and mitigates previously identified defects within the notification subsystem.',
    humanized:
      'Good news—this update speeds things up across the app and fixes those pesky notification bugs you may have run into.',
    provider: 'OpenRouter',
    model: 'mistralai/mistral-small-3.1-24b-instruct:free',
  },
};

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Natural Writing Improvement',
    desc: 'Turn stiff, repetitive drafts into clear, fluid prose without losing your authentic voice.',
  },
  {
    icon: Sliders,
    title: 'Multiple Writing Styles',
    desc: 'Switch effortlessly between Professional, Academic, Conversational, Casual, Simple English, Creative, and Concise.',
  },
  {
    icon: CheckCircle2,
    title: 'Meaning Preservation',
    desc: 'Strict system instructions preserve core facts, technical terminology, and paragraph logic—never inventing citations or data.',
  },
  {
    icon: BookOpen,
    title: 'Grammar & Flow Enhancement',
    desc: 'Smooth awkward phrasing, eliminate redundancy, and improve readability across English, Tamil, Sinhala, and more.',
  },
  {
    icon: Cpu,
    title: 'Multiple AI Providers',
    desc: 'Connect OpenRouter (primary), Google Gemini, and Anthropic Claude inside one unified studio.',
  },
  {
    icon: KeyRound,
    title: 'Multiple API Keys',
    desc: 'Register multiple keys per provider, assign preferred models, nickname each connection, and toggle status anytime.',
  },
  {
    icon: GitBranch,
    title: 'Automatic AI Failover',
    desc: 'When a free model hits a rate limit or provider outage, the Smart AI Router safely switches to your next eligible connection.',
  },
  {
    icon: Search,
    title: 'Free Model Discovery',
    desc: 'Filter live provider catalogs by :free models with Free-Only Mode enabled by default so you never face surprise bills.',
  },
  {
    icon: Activity,
    title: 'Honest Token Monitoring',
    desc: 'Track provider-reported input/output tokens, daily request volume, per-key attribution, and failover history.',
  },
  {
    icon: Lock,
    title: 'Secure BYOK Architecture',
    desc: 'AES-256-GCM server-side key encryption, optional session-only key mode, and zero API credentials in browser storage.',
  },
];

const HOW_IT_WORKS = [
  {
    num: '01',
    title: 'Create Your Account',
    desc: 'Sign up with email or Google, verify your email, and optionally enable TOTP two-factor authentication.',
  },
  {
    num: '02',
    title: 'Connect Your Own API Keys',
    desc: 'Follow our beginner-friendly 12-step OpenRouter guide (or connect Gemini / Claude). Add one or many keys.',
  },
  {
    num: '03',
    title: 'Set Priority & Free-Only Safety',
    desc: 'Drag-and-drop your preferred routing order. Free-Only Mode stays ON by default unless you explicitly authorize paid models.',
  },
  {
    num: '04',
    title: 'Humanize & Monitor Effortlessly',
    desc: 'Polish drafts in the two-column Humanizer Studio with real-time token metrics, failover logs, and document history.',
  },
];

export function LandingPage() {
  const [previewStyle, setPreviewStyle] = useState('Professional');
  const activePreview = PREVIEW_SAMPLES[previewStyle];

  return (
    <div className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="zynor-hero-glow relative border-b border-border-subtle/70 pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="purple" className="mb-5 px-3.5 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by ZYNOR TECH • Bring Your Own API Key (BYOK)
            </Badge>
            <h1 className="text-4xl font-extrabold tracking-tight text-txt-main sm:text-5xl lg:text-6xl">
              Your Ideas. Your Voice.{' '}
              <span className="bg-gradient-to-r from-brand-primary via-brand-secondary to-brand-accent bg-clip-text text-transparent">
                Better Writing.
              </span>
            </h1>
            <p className="mt-6 text-base leading-relaxed text-txt-secondary sm:text-lg">
              Transform awkward, repetitive writing into clear, natural and engaging language with{' '}
              <strong className="font-semibold text-txt-main">ZYNOR HUMANIZE</strong>. Connect your
              own OpenRouter, Google Gemini, or Anthropic API keys with priority routing and automatic
              free-model failover.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto">
                  Start Writing
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#features" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  Explore Features
                </Button>
              </a>
            </div>

            <p className="mt-4 text-xs text-txt-secondary">
              Your Platform. Your API. Your Intelligence. • Free-Only Mode enabled by default.
            </p>
          </div>

          {/* Interactive Live-Looking Humanizer Studio Preview */}
          <div className="mt-14">
            <Card className="overflow-hidden border-brand-primary/35 shadow-glow">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-bg-secondary/90 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-status-error/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-status-warning/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-status-success/80" />
                  <span className="ml-2 text-xs font-semibold text-txt-main">
                    Humanizer Studio Preview
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {Object.keys(PREVIEW_SAMPLES).map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setPreviewStyle(style)}
                      className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                        previewStyle === style
                          ? 'bg-brand-primary text-white shadow-glow-sm'
                          : 'bg-bg-elevated text-txt-secondary hover:text-txt-main'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid divide-y divide-border-subtle md:grid-cols-2 md:divide-x md:divide-y-0">
                <div className="p-5 sm:p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-txt-secondary">
                      Original Draft
                    </span>
                    <Badge>{activePreview.original.split(/\s+/).length} words</Badge>
                  </div>
                  <p className="min-h-[110px] text-sm leading-relaxed text-txt-secondary">
                    {activePreview.original}
                  </p>
                </div>

                <div className="bg-bg-elevated/35 p-5 sm:p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-brand-secondary">
                      Humanized Output ({previewStyle})
                    </span>
                    <Badge variant="free">Meaning Preserved</Badge>
                  </div>
                  <p className="min-h-[110px] text-sm leading-relaxed text-txt-main">
                    {activePreview.humanized}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-bg-secondary/70 px-4 py-2.5 text-xs text-txt-secondary sm:px-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    Provider: <strong className="text-txt-main">{activePreview.provider}</strong>
                  </span>
                  <span className="hidden sm:inline">•</span>
                  <span className="font-mono text-[11px] text-brand-accent">{activePreview.model}</span>
                </div>
                <Badge variant="success">Smart Router Ready • Free-Only Guard</Badge>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="purple">Platform Capabilities</Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-txt-main sm:text-4xl">
              Built for Precision Writing and Resilient BYOK Routing
            </h2>
            <p className="mt-3 text-sm text-txt-secondary sm:text-base">
              Every module is engineered for transparency, multi-key reliability, and complete user control.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <Card key={title} hover className="h-full">
                <CardContent className="flex h-full flex-col space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary ring-1 ring-brand-primary/30">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-txt-main">{title}</h3>
                  <p className="text-xs leading-relaxed text-txt-secondary">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-border-subtle bg-bg-secondary/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="purple">How It Works</Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-txt-main sm:text-4xl">
              From Zero to Multi-Provider Writing Studio in Minutes
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((step) => (
              <Card key={step.num} className="relative overflow-hidden">
                <CardContent className="space-y-3">
                  <span className="font-mono text-2xl font-extrabold text-brand-primary/70">
                    {step.num}
                  </span>
                  <h3 className="text-base font-semibold text-txt-main">{step.title}</h3>
                  <p className="text-sm text-txt-secondary">{step.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Students, Professionals & Creators */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-3">
            {[
              {
                icon: GraduationCap,
                title: 'Students & Researchers',
                desc: 'Clarify complex paragraphs, polish academic structure, and improve English, Tamil, or Sinhala readability while preserving citations and authentic reasoning.',
              },
              {
                icon: Briefcase,
                title: 'Professionals & Teams',
                desc: 'Turn dense notes into crisp executive emails, proposals, and reports while keeping full ownership of your API provider keys and privacy.',
              },
              {
                icon: PenTool,
                title: 'Content Creators & Writers',
                desc: 'Adapt tone across articles, scripts, and newsletters with multi-provider failover so rate limits never interrupt creative momentum.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <Card key={title} hover>
                <CardContent className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-primary/15 text-brand-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-txt-main">{title}</h3>
                  <p className="text-sm leading-relaxed text-txt-secondary">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Provider Integrations */}
      <section className="border-t border-border-subtle bg-bg-secondary/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="purple">Provider Integrations</Badge>
            <h2 className="mt-3 text-3xl font-bold text-txt-main">
              Connect Multiple Providers & Multiple Keys
            </h2>
            <p className="mt-3 text-sm text-txt-secondary">
              You pay your AI providers directly—or run exclusively on eligible free models with Free-Only Mode.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                name: 'OpenRouter',
                role: 'Primary Provider',
                badge: 'FREE :free MODELS',
                variant: 'free',
                desc: 'Access free community models and leading commercial models through one unified API with full spending-limit controls.',
              },
              {
                name: 'Google Gemini',
                role: 'Additional Provider',
                badge: 'FREE TIER ELIGIBLE',
                variant: 'purple',
                desc: 'High-speed Gemini models via Google AI Studio for multilingual fluency and snappy document refinement.',
              },
              {
                name: 'Anthropic Claude',
                role: 'Additional Provider',
                badge: 'PAID API CREDITS',
                variant: 'paid',
                desc: 'Nuanced editorial polish via Anthropic Console (requires explicit paid-model permission in ZYNOR settings).',
              },
            ].map((p) => (
              <Card key={p.name}>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-txt-main">{p.name}</h3>
                      <p className="text-xs text-txt-secondary">{p.role}</p>
                    </div>
                    <Badge variant={p.variant}>{p.badge}</Badge>
                  </div>
                  <p className="text-sm text-txt-secondary">{p.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-brand-primary/40 bg-gradient-to-br from-bg-card via-bg-elevated to-brand-primary/20 p-8 text-center shadow-glow sm:p-12">
            <Layers className="mx-auto mb-4 h-10 w-10 text-brand-secondary" />
            <h2 className="text-2xl font-bold text-txt-main sm:text-3xl">
              Ready to Own Your Writing Stack?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-txt-secondary sm:text-base">
              New to API keys? Our built-in API Learning Centre walks you through creating a free
              OpenRouter key in 5 minutes.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register">
                <Button size="lg">
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button variant="secondary" size="lg">
                  View Platform Plans
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
