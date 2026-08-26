import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext.jsx';
import { PlanBadge } from '../ui/Badge.jsx';
import { cn } from '../../lib/cn';
import { initialsOf } from '../../lib/format';
import { Logo } from './Logo.jsx';

const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/invoices', label: 'Invoices', icon: FileText },
  { to: '/app/clients', label: 'Clients', icon: Users },
  { to: '/app/billing', label: 'Plan & billing', icon: CreditCard },
];

function NavItems({ onNavigate }) {
  return (
    <nav className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
              isActive
                ? 'bg-ink-900 text-white'
                : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
            )
          }
        >
          <Icon className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function UsageMeter() {
  const { usage, isPro } = useAuth();
  if (!usage || isPro) return null;

  const { activeInvoices, activeInvoiceLimit } = usage;
  const percentage = Math.min(100, (activeInvoices / activeInvoiceLimit) * 100);
  const atLimit = activeInvoices >= activeInvoiceLimit;

  return (
    <div className="rounded-card border border-ink-100 bg-white p-4">
      <div className="flex items-center justify-between text-xs font-medium text-ink-600">
        <span>Open invoices</span>
        <span className={cn('tabular-nums', atLimit && 'text-coral-600')}>
          {activeInvoices} / {activeInvoiceLimit}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-500',
            atLimit ? 'bg-coral-500' : 'bg-teal-500',
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <Link
        to="/app/billing"
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-coral-600 hover:text-coral-700"
      >
        <Sparkles className="h-3.5 w-3.5" />
        Upgrade to Pro
      </Link>
    </div>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button className="flex w-full cursor-pointer items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-ink-100">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-900 text-xs font-semibold text-white">
            {initialsOf(user?.name || user?.email)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink-900">
              {user?.name || 'Your account'}
            </span>
            <span className="block truncate text-xs text-ink-500">{user?.email}</span>
          </span>
          <PlanBadge plan={user?.plan} />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className="z-50 w-56 rounded-lg border border-ink-100 bg-white p-1 shadow-lift"
        >
          <DropdownMenu.Item
            onSelect={() => navigate('/app/billing')}
            className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-ink-700 outline-none data-highlighted:bg-ink-50"
          >
            <CreditCard className="h-4 w-4" />
            Plan &amp; billing
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />
          <DropdownMenu.Item
            onSelect={() => {
              logout();
              navigate('/');
            }}
            className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-coral-600 outline-none data-highlighted:bg-coral-50"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-ink-50">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-100 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/app">
          <Logo />
        </Link>
        <button
          onClick={() => setMobileOpen((open) => !open)}
          className="rounded-lg p-2 text-ink-600 hover:bg-ink-100"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {mobileOpen && (
        <div className="space-y-4 border-b border-ink-100 bg-white p-4 lg:hidden">
          <NavItems onNavigate={() => setMobileOpen(false)} />
          <AccountMenu />
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[1400px]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-ink-100 bg-white px-4 py-6 lg:flex">
          <div className="space-y-8">
            <Link to="/app" className="block px-2">
              <Logo />
            </Link>
            <NavItems />
          </div>
          <div className="space-y-3">
            <UsageMeter />
            <AccountMenu />
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
