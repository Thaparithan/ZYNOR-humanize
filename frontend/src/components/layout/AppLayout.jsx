import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  FileClock,
  Cpu,
  KeyRound,
  Boxes,
  GraduationCap,
  Activity,
  GitBranch,
  User,
  Settings,
  HelpCircle,
  Bell,
  Menu,
  X,
  LogOut,
  Sun,
  Moon,
  Shield,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { Badge } from '../ui/Badge';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { api } from '../../services/apiClient';

const NAV_GROUPS = [
  {
    title: 'Workspace',
    items: [
      { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/app/humanizer', label: 'Humanizer Studio', icon: Sparkles },
      { to: '/app/history', label: 'History', icon: FileClock },
    ],
  },
  {
    title: 'BYOK & Routing',
    items: [
      { to: '/app/providers', label: 'AI Providers', icon: Cpu },
      { to: '/app/api-keys', label: 'API Keys', icon: KeyRound },
      { to: '/app/models', label: 'AI Models', icon: Boxes },
      { to: '/app/api-learning', label: 'API Learning Centre', icon: GraduationCap },
    ],
  },
  {
    title: 'Monitoring',
    items: [
      { to: '/app/usage', label: 'Usage Monitor', icon: Activity },
      { to: '/app/routing-history', label: 'Routing History', icon: GitBranch },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/app/profile', label: 'Profile', icon: User },
      { to: '/app/settings', label: 'Settings', icon: Settings },
      { to: '/app/help', label: 'Help & Support', icon: HelpCircle },
    ],
  },
];

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [freeOnlyMode, setFreeOnlyMode] = useState(true);
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadMeta() {
      try {
        const [notifRes, prefsRes] = await Promise.all([
          api.get('/api/v1/notifications?unreadOnly=true').catch(() => null),
          api.get('/api/v1/preferences').catch(() => null),
        ]);
        if (!active) return;
        if (notifRes?.unreadCount !== undefined) setUnreadCount(notifRes.unreadCount);
        if (prefsRes?.providerPreferences?.freeOnlyMode !== undefined) {
          setFreeOnlyMode(Boolean(prefsRes.providerPreferences.freeOnlyMode));
        }
      } catch {
        // Ignore transient topbar fetch errors
      }
    }
    loadMeta();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderNav = (onSelect) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Application navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-txt-secondary/80">
            {group.title}
          </p>
          <div className="space-y-0.5">
            {group.items.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onSelect}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-brand-primary/15 text-brand-accent ring-1 ring-brand-primary/35 shadow-glow-sm'
                      : 'text-txt-secondary hover:bg-bg-elevated hover:text-txt-main'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-bg-primary text-txt-main">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border-subtle bg-bg-secondary lg:flex">
        <div className="flex h-16 items-center border-b border-border-subtle px-4">
          <Link to="/app/dashboard">
            <BrandLogo size="sm" />
          </Link>
        </div>
        {renderNav()}
        <div className="border-t border-border-subtle p-3">
          {isAdmin && (
            <Link
              to="/admin/dashboard"
              className="mb-2 flex items-center gap-2 rounded-xl border border-brand-primary/30 bg-brand-primary/10 px-3 py-2 text-xs font-semibold text-brand-accent hover:bg-brand-primary/20"
            >
              <Shield className="h-4 w-4" />
              <span>Admin Console</span>
            </Link>
          )}
          <div className="flex items-center justify-between gap-2 rounded-xl bg-bg-card p-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-txt-main">{user?.fullName || 'Account'}</p>
              <p className="truncate text-[11px] text-txt-secondary">{user?.email || ''}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="rounded-lg p-1.5 text-txt-secondary hover:bg-bg-elevated hover:text-status-error"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border-subtle bg-bg-secondary">
            <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="rounded-lg p-1.5 text-txt-secondary hover:bg-bg-elevated hover:text-txt-main"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(() => setSidebarOpen(false))}
            <div className="border-t border-border-subtle p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-status-error/30 bg-status-error/10 px-3 py-2 text-sm font-medium text-status-error"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-bg-primary/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-border-subtle bg-bg-secondary p-2 text-txt-main lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <Badge variant={freeOnlyMode ? 'free' : 'warning'}>
                {freeOnlyMode ? 'FREE-ONLY MODE ON' : 'PAID FALLBACK ENABLED'}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-xl border border-border-subtle bg-bg-secondary p-2 text-txt-secondary hover:text-txt-main"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/app/notifications"
              aria-label="Notifications"
              className="relative rounded-xl border border-border-subtle bg-bg-secondary p-2 text-txt-secondary hover:text-txt-main"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/app/profile"
              className="flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-secondary px-2.5 py-1.5 hover:border-brand-primary/50"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-primary/20 text-xs font-bold text-brand-accent">
                {(user?.fullName || user?.email || 'Z').charAt(0).toUpperCase()}
              </div>
              <span className="hidden max-w-[120px] truncate text-xs font-medium text-txt-main md:inline">
                {user?.fullName || 'Account'}
              </span>
            </Link>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
