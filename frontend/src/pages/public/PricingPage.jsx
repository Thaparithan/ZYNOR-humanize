import React from 'react';
import { Link } from 'react-router-dom';
import { Check, Info, Sparkles } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

const PLANS = [
  {
    name: 'Free',
    price: '$0',
    period: '/month',
    badge: 'Available Now',
    badgeVariant: 'free',
    description: 'Complete BYOK writing platform for students and individual writers.',
    features: [
      'Core Humanizer Studio & meaning preservation',
      'Bring Your Own API Key (OpenRouter, Gemini, Claude)',
      'Up to 5 connected API keys with priority routing',
      'Free-Only Mode protection & automatic failover',
      'Basic writing styles & 30-day document history',
      'Built-in API Learning Centre & token monitor',
    ],
    cta: 'Start Free',
    to: '/register',
    highlight: false,
  },
  {
    name: 'Pro',
    price: '$9',
    period: '/month (Illustrative)',
    badge: 'Coming Soon',
    badgeVariant: 'purple',
    description: 'Enhanced productivity workflows and extended history for power writers.',
    features: [
      'Everything in Free',
      'Up to 20 API key connections across providers',
      'All writing styles & custom saved presets',
      'Extended 1-year searchable document history',
      'Advanced token & cost analytics exports',
      'Custom failover cooldown tuning',
    ],
    cta: 'Get Started on Free',
    to: '/register',
    highlight: true,
  },
  {
    name: 'Premium',
    price: '$19',
    period: '/month (Illustrative)',
    badge: 'Coming Soon',
    badgeVariant: 'default',
    description: 'Maximum organizational control and priority support for heavy creators.',
    features: [
      'Everything in Pro',
      'High-capacity API connection pools',
      'Unlimited document retention controls',
      'Batch productivity utilities & detailed reports',
      'Priority ZYNOR TECH platform support',
      'Early access to new provider adapters',
    ],
    cta: 'Get Started on Free',
    to: '/register',
    highlight: false,
  },
];

export function PricingPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="purple">
          <Sparkles className="h-3.5 w-3.5" />
          Transparent BYOK Pricing
        </Badge>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-txt-main sm:text-4xl">
          Pay Only for Platform Features—Never Marked-Up AI Credits
        </h1>
        <p className="mt-4 text-sm text-txt-secondary sm:text-base">
          ZYNOR HUMANIZE operates on a Bring-Your-Own-API-Key model. You connect directly to
          OpenRouter, Google Gemini, or Anthropic and pay your provider directly (or stay on eligible
          free models).
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-brand-primary/35 bg-brand-primary/10 p-4 text-sm text-txt-main">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary" />
          <p className="text-xs leading-relaxed text-txt-secondary sm:text-sm">
            <strong className="text-txt-main">Important BYOK Notice:</strong> Pro and Premium prices
            shown below are illustrative placeholders for future optional Stripe billing. AI API
            usage costs always remain the user&apos;s responsibility directly with their chosen AI
            provider. ZYNOR TECH never advertises unlimited company-supplied AI usage.
          </p>
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <Card
            key={plan.name}
            className={
              plan.highlight
                ? 'border-brand-primary/60 shadow-glow ring-1 ring-brand-primary/30'
                : ''
            }
          >
            <CardContent className="flex h-full flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-txt-main">{plan.name}</h2>
                  <Badge variant={plan.badgeVariant}>{plan.badge}</Badge>
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-txt-main">{plan.price}</span>
                  <span className="text-xs text-txt-secondary">{plan.period}</span>
                </div>
                <p className="mt-3 text-sm text-txt-secondary">{plan.description}</p>

                <ul className="mt-6 space-y-3">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm text-txt-secondary">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link to={plan.to} className="block">
                <Button variant={plan.highlight ? 'primary' : 'secondary'} className="w-full">
                  {plan.cta}
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
