import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Sun, Moon, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { Button } from '../ui/Button';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  const navItems = [
    { label: 'Features', href: '/#features' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'FAQ', to: '/faq' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-bg-primary text-txt-main">
      <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-bg-primary/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
            <BrandLogo size="sm" />
          </Link>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            {navItems.map((item) =>
              item.to ? (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) =>
                    `text-sm font-medium transition-colors ${
                      isActive ? 'text-brand-secondary' : 'text-txt-secondary hover:text-txt-main'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  className="text-sm font-medium text-txt-secondary transition-colors hover:text-txt-main"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-border-subtle bg-bg-secondary p-2 text-txt-secondary transition-colors hover:text-txt-main"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <Link to="/app/dashboard">
                <Button size="sm">Open Studio</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-border-subtle bg-bg-secondary p-2 text-txt-secondary"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-xl border border-border-subtle bg-bg-secondary p-2 text-txt-main"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-border-subtle bg-bg-secondary px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {navItems.map((item) =>
                item.to ? (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2 text-sm font-medium text-txt-main hover:bg-bg-elevated"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2 text-sm font-medium text-txt-main hover:bg-bg-elevated"
                  >
                    {item.label}
                  </a>
                )
              )}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border-subtle pt-3">
                {isAuthenticated ? (
                  <Link to="/app/dashboard" onClick={() => setMobileOpen(false)} className="col-span-2">
                    <Button className="w-full">Open Studio</Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="secondary" className="w-full">
                        Sign In
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      <Button className="w-full">Get Started</Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border-subtle bg-bg-secondary/70">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2 space-y-4">
              <BrandLogo showSubBrand showTagline />
              <p className="max-w-md text-sm text-txt-secondary">
                Commercial-grade Bring-Your-Own-API-Key (BYOK) AI writing improvement platform.
                Connect OpenRouter, Google Gemini, or Anthropic Claude to polish clarity, tone, and
                flow while keeping full ownership of your API keys and billing.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-card px-3 py-1 text-xs text-txt-secondary">
                <ShieldCheck className="h-3.5 w-3.5 text-status-success" />
                <span>Multi-Provider AI • Multi API Keys • Smart Routing • BYOK</span>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-txt-main">Platform</h4>
              <ul className="mt-3 space-y-2.5 text-sm text-txt-secondary">
                <li><a href="/#features" className="hover:text-brand-secondary">Features</a></li>
                <li><a href="/#how-it-works" className="hover:text-brand-secondary">How It Works</a></li>
                <li><Link to="/pricing" className="hover:text-brand-secondary">Pricing</Link></li>
                <li><Link to="/faq" className="hover:text-brand-secondary">FAQ</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-txt-main">Legal & Access</h4>
              <ul className="mt-3 space-y-2.5 text-sm text-txt-secondary">
                <li><Link to="/privacy" className="hover:text-brand-secondary">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-brand-secondary">Terms of Service</Link></li>
                <li><Link to="/login" className="hover:text-brand-secondary">Sign In</Link></li>
                <li><Link to="/register" className="hover:text-brand-secondary">Create Account</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border-subtle pt-6 text-xs text-txt-secondary sm:flex-row">
            <p>© {new Date().getFullYear()} ZYNOR TECH. All rights reserved. ZYNOR HUMANIZE v1.0.0</p>
            <p>AI API usage is billed directly by your chosen AI provider. Build with purpose. Build with trust.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
