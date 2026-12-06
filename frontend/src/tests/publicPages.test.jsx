import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AuthProvider } from '../contexts/AuthContext';
import { AppRoutes } from '../App';

function renderAt(path) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('ZYNOR HUMANIZE Public Routes & Route Protection', () => {
  it('renders Landing Page with official headline and interactive Studio preview', () => {
    renderAt('/');
    expect(screen.getByText(/Your Ideas\. Your Voice\./i)).toBeInTheDocument();
    expect(screen.getByText(/Humanizer Studio Preview/i)).toBeInTheDocument();

    // Switch preview style
    fireEvent.click(screen.getByRole('button', { name: 'Academic' }));
    expect(screen.getByText(/Humanized Output \(Academic\)/i)).toBeInTheDocument();

    // Ensure no detector-bypass promises exist
    expect(document.body.textContent).not.toMatch(/bypass ai detector|100% undetectable/i);
  });

  it('renders Pricing page with BYOK billing notice and tiers', () => {
    renderAt('/pricing');
    expect(screen.getByText(/Important BYOK Notice/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Free' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pro' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Premium' })).toBeInTheDocument();
  });

  it('renders FAQ page and toggles accordion questions', () => {
    renderAt('/faq');
    const q = screen.getByText(/Does ZYNOR HUMANIZE guarantee bypassing AI detectors/i);
    fireEvent.click(q);
    expect(screen.getByText(/We do not promise AI detector bypass/i)).toBeInTheDocument();
  });

  it('renders Privacy Policy and discloses third-party AI provider processing', () => {
    renderAt('/privacy');
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByText(/Third-Party AI Provider Processing/i)).toBeInTheDocument();
  });

  it('renders Terms of Service and clarifies consumer subscriptions vs API credits', () => {
    renderAt('/terms');
    expect(screen.getByRole('heading', { name: 'Terms of Service' })).toBeInTheDocument();
    expect(screen.getByText(/not equivalent to developer API credits/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors away from /app/dashboard to /login', async () => {
    renderAt('/app/dashboard');
    expect(await screen.findByText(/Welcome back/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors away from /admin/dashboard to /admin/login', async () => {
    renderAt('/admin/dashboard');
    expect(await screen.findByText(/Administrator Sign In/i)).toBeInTheDocument();
  });
});
