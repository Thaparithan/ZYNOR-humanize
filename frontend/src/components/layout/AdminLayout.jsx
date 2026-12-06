import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Server,
  FileBarChart,
  Megaphone,
  ShieldAlert,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';
import { Badge } from '../ui/Badge';
import { useAuth } from '../../contexts/AuthContext';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/usage', label: 'API Usage & Providers', icon: BarChart3 },
  { to: '/admin/system', label: 'System Monitoring', icon: Server },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/admin/security', label: 'Security & Audit Logs', icon: ShieldAlert },
  { to: '/admin/settings', label: 'Admin Settings', icon: Settings },
];

export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navContent = (onClick) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
      {ADMIN_NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onClick}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              isActive
                ? 'bg-brand-primary/20 text-brand-accent ring-1 ring-brand-primary/40'
                : 'text-txt-secondary hover:bg-bg-elevated hover:text-txt-main'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-bg-primary text-txt-main">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border-subtle bg-bg-secondary lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
          <Link to="/admin/dashboard">
            <BrandLogo size="sm" />
          </Link>
        </div>
        <div className="border-b border-border-subtle/70 px-4 py-2.5">
          <Badge variant="purple" className="w-full justify-center">
            <ShieldCheck className="h-3.5 w-3.5" />
            OWNER ADMIN • 2FA VERIFIED
          </Badge>
        </div>
        {navContent()}
        <div className="space-y-2 border-t border-border-subtle p-3">
          <Link
            to="/app/dashboard"
            className="flex items-center gap-2 rounded-xl border border-border-subtle px-3 py-2 text-xs font-medium text-txt-secondary hover:bg-bg-elevated hover:text-txt-main"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to User App</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-status-error/30 bg-status-error/10 px-3 py-2 text-xs font-semibold text-status-error hover:bg-status-error/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>End Admin Session</span>
          </button>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border-subtle bg-bg-secondary">
            <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
              <BrandLogo size="sm" />
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 text-txt-secondary">
                <X className="h-5 w-5" />
              </button>
            </div>
            {navContent(() => setOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border-subtle bg-bg-primary/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open admin menu"
              className="rounded-xl border border-border-subtle bg-bg-secondary p-2 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-txt-main">ZYNOR TECH — Owner Control Plane</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-txt-secondary sm:inline">{user?.email}</span>
            <Badge variant="success">Protected Session</Badge>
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
