import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

const FAQ_ITEMS = [
  {
    q: 'What does Bring Your Own API Key (BYOK) mean?',
    a: 'Instead of charging marked-up word bundles through a shared company key, ZYNOR HUMANIZE lets you connect your own API keys from OpenRouter, Google Gemini, or Anthropic Claude. You retain full visibility and direct billing control with your provider.',
  },
  {
    q: 'Can I use ZYNOR HUMANIZE for free?',
    a: 'Yes. New accounts start with Free Mode Only enabled by default. You can connect free models marked :free on OpenRouter or eligible Google Gemini free-tier models. Free models are subject to provider rate limits and quotas.',
  },
  {
    q: 'Will ZYNOR HUMANIZE ever silently charge my paid API balance?',
    a: 'No. Free Mode Only is ON by default and Allow Paid Model Fallback is OFF by default. ZYNOR skips paid models unless you explicitly turn on Paid Model Fallback and grant consent. We never treat an API key spending limit as permission to spend paid credits.',
  },
  {
    q: 'Does ZYNOR HUMANIZE guarantee bypassing AI detectors?',
    a: 'No. ZYNOR HUMANIZE is an ethical AI writing improvement studio focused on clarity, grammar, tone, and natural readability while preserving original meaning. We do not promise AI detector bypass or academic misconduct assistance.',
  },
  {
    q: 'How are my API keys protected?',
    a: 'Remembered API keys are encrypted on our secure backend using AES-256-GCM authenticated encryption with versioned key management and stored separately from profile data. Keys are never exposed in browser storage, never returned in full, never logged, and never visible to admins. You can also use Session-Only mode.',
  },
  {
    q: 'What happens if my first free model hits a rate limit?',
    a: 'Our Smart AI Router classifies the error, applies a safe cooldown to the rate-limited connection, and automatically switches to your next priority-ordered eligible connection—recording every attempt cleanly in Routing History.',
  },
  {
    q: 'Does a ChatGPT Plus, Claude Pro, or Gemini Advanced subscription give me API credits?',
    a: 'No. Consumer chat subscriptions are separate from developer API accounts. You generate developer API keys at openrouter.ai, aistudio.google.com, or console.anthropic.com.',
  },
  {
    q: 'Can I add multiple keys from the same provider?',
    a: 'Yes, ZYNOR HUMANIZE supports multiple OpenRouter, Gemini, and Anthropic keys with custom nicknames and drag-and-drop priorities. Please note that multiple keys from the same provider account may still share the same underlying provider quota.',
  },
];

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="text-center">
        <Badge variant="purple">
          <HelpCircle className="h-3.5 w-3.5" />
          Frequently Asked Questions
        </Badge>
        <h1 className="mt-4 text-3xl font-extrabold text-txt-main sm:text-4xl">
          Everything You Need to Know About ZYNOR HUMANIZE
        </h1>
        <p className="mt-3 text-sm text-txt-secondary sm:text-base">
          Clear answers about BYOK security, free models, routing failover, and ethical writing enhancement.
        </p>
      </div>

      <div className="mt-10 space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <Card key={item.q} className="overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                aria-expanded={isOpen}
              >
                <span className="text-sm font-semibold text-txt-main sm:text-base">{item.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-txt-secondary transition-transform ${
                    isOpen ? 'rotate-180 text-brand-secondary' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-border-subtle/70 bg-bg-secondary/40 px-5 py-4 text-sm leading-relaxed text-txt-secondary">
                  {item.a}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
