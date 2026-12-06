import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { ToastProvider } from '../contexts/ToastContext';
import { HumanizerStudioPage } from '../pages/app/HumanizerStudioPage';
import { ApiLearningPage } from '../pages/app/ApiLearningPage';
import { SettingsPage } from '../pages/app/SettingsPage';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { uid: 'u1', fullName: 'Alex Morgan', email: 'alex@example.com', role: 'user', emailVerified: true },
    securityState: { twoFactorEnabled: false, twoFactorVerified: true, adminTwoFactorVerified: false },
    refreshProfile: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('../services/apiClient', () => ({
  api: {
    get: vi.fn(async (url) => {
      if (url.includes('/api/v1/api-keys')) {
        return {
          connections: [
            {
              id: 'conn-1',
              provider: 'openrouter',
              nickname: 'OpenRouter Key 01',
              maskedKey: 'sk-or-••••••9999',
              selectedModel: 'meta-llama/llama-3.3-70b-instruct:free',
              modelIsFree: true,
              enabled: true,
              status: 'connected',
            },
          ],
        };
      }
      if (url.includes('/api/v1/preferences')) {
        return {
          providerPreferences: {
            freeOnlyMode: true,
            allowPaidFallback: false,
            autoFailover: true,
            notificationsEnabled: true,
          },
          modelPreferences: {
            defaultStyle: 'Professional',
            defaultLanguage: 'English',
            defaultLength: 'Similar',
            documentRetentionDays: 90,
          },
        };
      }
      return {};
    }),
    post: vi.fn(async (url) => {
      if (url === '/api/v1/humanize') {
        return {
          requestId: 'req-1',
          humanizedText: 'Clear, natural humanized prose delivered by Gemini.',
          provider: 'gemini',
          model: 'gemini-2.0-flash',
          connectionId: 'conn-2',
          connectionNickname: 'Gemini Key 01',
          usage: { inputTokens: 80, outputTokens: 65, totalTokens: 145 },
          estimatedCostUsd: 0,
          failover: {
            occurred: true,
            totalAttempts: 2,
          },
        };
      }
      return {};
    }),
    put: vi.fn(async () => ({})),
    delete: vi.fn(async () => ({})),
  },
}));

function wrap(ui) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Phase 11 — Frontend Studio, API Learning Centre & Settings QA', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Humanizer Studio loads sample text, runs humanization, and displays failover banner + telemetry', async () => {
    wrap(<HumanizerStudioPage />);

    // Load sample text
    fireEvent.click(screen.getByRole('button', { name: /Sample/i }));
    const textarea = screen.getByLabelText('Original Text');
    expect(textarea.value.length).toBeGreaterThan(50);

    // Trigger humanize
    const btn = screen.getByRole('button', { name: /Humanize Text/i });
    await waitFor(() => expect(btn).not.toBeDisabled());
    fireEvent.click(btn);

    expect(await screen.findByText(/Clear, natural humanized prose delivered by Gemini\./i)).toBeInTheDocument();
    expect(
      screen.getByText(/Your previous AI connection became temporarily unavailable\. ZYNOR HUMANIZE switched to your next eligible model\./i)
    ).toBeInTheDocument();
    expect(screen.getByText('145')).toBeInTheDocument();
  });

  it('API Learning Centre renders 12-step OpenRouter guide, spending warning, and provider tabs', () => {
    wrap(<ApiLearningPage />);
    expect(screen.getByText(/12-Step Guide: Create Your OpenRouter API Key/i)).toBeInTheDocument();
    expect(screen.getByText(/Always Set a Spending Limit/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Anthropic Claude' }));
    expect(screen.getByText(/Paid API Disclosure:/i)).toBeInTheDocument();
  });

  it('Settings page requires explicit confirmation modal before enabling Paid Model Fallback and switches Dark/Light theme', async () => {
    wrap(<SettingsPage />);

    const paidSwitch = await screen.findByRole('switch', { name: /ALLOW PAID MODEL FALLBACK/i });
    expect(paidSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(paidSwitch);
    expect(screen.getByText(/Confirm Paid Model Authorization/i)).toBeInTheDocument();

    // Switch theme to Light and verify data-theme updates
    fireEvent.click(screen.getByRole('button', { name: /^Light$/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: /^Dark$/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
