'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  Plug,
  LayoutTemplate,
  CalendarClock,
  ChevronDown,
  Database,
  FileText,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings as SettingsIcon,
  Sun,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react';
import { useHub } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { dateOnly, relative } from '@/lib/format';

const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/workspaces', label: 'Workspaces', icon: Layers },
  { href: '/sources', label: 'Data Sources', icon: Database },
  { href: '/connectors', label: 'Connectors', icon: Plug },
  { href: '/dashboards', label: 'Dashboards', icon: BarChart3 },
  { href: '/builder', label: 'Dashboard Builder', icon: LayoutTemplate },
  { href: '/reports', label: 'Reports', icon: FileText },
  { href: '/reports/scheduled', label: 'Scheduled Reports', icon: CalendarClock },
  { href: '/alerts', label: 'Alerts', icon: TriangleAlert },
  { href: '/health', label: 'Data Health', icon: Activity },
  { href: '/clients', label: 'Clients', icon: Users },
  { href: '/settings', label: 'Settings', icon: SettingsIcon },
];

function useTheme() {
  const [dark, setDark] = React.useState(false);
  React.useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);
  const toggle = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('metrichub.theme', next ? 'dark' : 'light');
    } catch {
      /* storage can be blocked */
    }
    setDark(next);
  };
  return { dark, toggle };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, profile, org, signOut, loading, session, needsWorkspace, reload } = useHub();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [bell, setBell] = React.useState(false);
  const { dark, toggle } = useTheme();

  React.useEffect(() => setOpen(false), [pathname]);
  React.useEffect(() => {
    if (!loading && !session) router.replace('/login/');
  }, [loading, session, router]);

  const openEvents = state.events.filter((e) => !e.acknowledged);
  const results = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [] as { label: string; hint: string; href: string }[];
    return [
      ...state.workspaces.filter((w) => w.name.toLowerCase().includes(q)).map((w) => ({ label: w.name, hint: 'Workspace', href: '/workspaces' })),
      ...state.dashboards.filter((d) => d.name.toLowerCase().includes(q)).map((d) => ({ label: d.name, hint: 'Dashboard', href: `/builder/?d=${d.id}` })),
      ...state.clients.filter((c) => c.name.toLowerCase().includes(q)).map((c) => ({ label: c.name, hint: 'Client', href: '/clients' })),
      ...state.sources.filter((s) => s.name.toLowerCase().includes(q)).map((s) => ({ label: s.name, hint: 'Source', href: '/sources' })),
      ...state.reports.filter((r) => r.name.toLowerCase().includes(q)).map((r) => ({ label: r.name, hint: 'Report', href: '/reports' })),
    ].slice(0, 8);
  }, [query, state]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex items-center gap-3 text-[13px] text-muted">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Loading your workspaces
        </div>
      </div>
    );
  }

  if (session && needsWorkspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="mh-card max-w-md p-7 text-center">
          <h1 className="text-[18px] font-semibold text-ink">This account has no MetricHub workspace</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            The signed-in account is not attached to a MetricHub organisation. Sign in with a MetricHub account, or ask the owner to invite this email.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button variant="outline" onClick={() => void reload()}>
              Check again
            </Button>
            <Button onClick={() => void signOut()}>Sign out</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return <div className="min-h-screen bg-canvas" />;
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-[rgba(18,32,51,0.42)] lg:hidden"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col border-r border-[var(--border)] bg-[var(--sidebar-bg)] transition-transform duration-220 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-[68px] items-center justify-between px-4">
          <Link href="/" aria-label="MetricHub overview">
            <Logo brand={org?.whiteLabel ? org.name : undefined} />
          </Link>
          <button className="rounded-lg p-1.5 text-muted hover:bg-[var(--primary-soft)] lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mh-scroll flex-1 overflow-y-auto px-2.5 pb-3">
          {NAV.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'mb-0.5 flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors duration-150',
                  active ? 'bg-[var(--primary-soft)] text-primary' : 'text-muted hover:bg-[#F2F5FA] hover:text-ink dark:hover:bg-[#1B2B42]',
                )}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.href === '/alerts' && openEvents.length > 0 && (
                  <span className="ml-auto rounded-full bg-danger-soft px-1.5 py-0.5 text-[10px] font-semibold text-danger">{openEvents.length}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border)] p-3">
          <div className="mb-2 flex items-center justify-between rounded-lg bg-[#F4F7FB] px-2.5 py-2 dark:bg-[#16233A]">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted">{org?.plan ?? 'Free'} plan</p>
              <p className="truncate text-[12px] font-semibold text-ink">{org?.name ?? 'MetricHub'}</p>
            </div>
            <Link href="/pricing/" className="text-[11px] font-medium text-primary hover:underline">
              Plans
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-[var(--primary-soft)] text-[11px] font-semibold text-primary">
                {(profile?.name ?? 'U').slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-ink">{profile?.name}</p>
              <p className="truncate text-[11px] capitalize text-muted">{profile?.role}</p>
            </div>
            <button
              onClick={() => void signOut()}
              className="rounded-lg p-1.5 text-muted hover:bg-[var(--danger-soft)] hover:text-danger"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-30 flex h-[68px] items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-muted hover:bg-[var(--primary-soft)] lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu className="h-4 w-4" />
          </button>

          <button
            onClick={() => setSearchOpen(true)}
            className="flex h-9 flex-1 max-w-[360px] items-center gap-2 rounded-lg border border-[var(--border)] bg-[#F8FAFD] px-3 text-[12px] text-muted hover:border-[#D5DFEC] dark:bg-[#16233A]"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search dashboards, clients, reports</span>
            <kbd className="ml-auto hidden rounded border border-[var(--border)] px-1.5 py-0.5 text-[10px] sm:block">⌘K</kbd>
          </button>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={toggle}
              className="rounded-lg p-2 text-muted hover:bg-[var(--primary-soft)] hover:text-ink"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={dark ? 'Light mode' : 'Dark mode'}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="relative">
              <button
                onClick={() => setBell((b) => !b)}
                className="relative rounded-lg p-2 text-muted hover:bg-[var(--primary-soft)] hover:text-ink"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {openEvents.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-danger" />
                )}
              </button>
              <AnimatePresence>
                {bell && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 top-11 w-[320px] rounded-xl border border-[var(--border)] bg-surface p-2 shadow-pop"
                  >
                    <div className="flex items-center justify-between px-2 py-1">
                      <p className="text-[12px] font-semibold text-ink">Alerts</p>
                      <Link href="/alerts" className="text-[11px] text-primary" onClick={() => setBell(false)}>
                        Open
                      </Link>
                    </div>
                    {openEvents.length === 0 && <p className="px-2 py-3 text-[12px] text-muted">Nothing has fired.</p>}
                    {openEvents.slice(0, 4).map((e) => (
                      <div key={e.id} className="rounded-lg px-2 py-2 hover:bg-[#F5F8FC] dark:hover:bg-[#1B2B42]">
                        <p className="text-[12px] leading-snug text-ink">{e.message}</p>
                        <p className="mt-0.5 text-[10.5px] text-muted">{relative(e.firedAt)}</p>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="ml-1 hidden items-center gap-2 rounded-lg border border-[var(--border)] px-2 py-1 sm:flex">
              <span className="text-[11px] text-muted">Today</span>
              <span className="text-[11px] font-medium text-ink">{dateOnly(Date.now())}</span>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-7 lg:py-7">{children}</main>
      </div>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-start justify-center bg-[rgba(18,32,51,0.42)] px-4 pt-24"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-surface p-3 shadow-pop"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3">
                <Search className="h-4 w-4 text-muted" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search workspaces, dashboards, clients, reports"
                  className="h-11 flex-1 bg-transparent text-[13px] outline-none"
                />
                <button onClick={() => setSearchOpen(false)} className="text-muted" aria-label="Close search">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 max-h-[300px] overflow-y-auto">
                {results.length === 0 && <p className="px-2 py-4 text-[12px] text-muted">{query ? 'Nothing matched.' : 'Type to search.'}</p>}
                {results.map((r) => (
                  <button
                    key={`${r.hint}-${r.label}`}
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery('');
                      router.push(r.href);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-[#F5F8FC] dark:hover:bg-[#1B2B42]"
                  >
                    <span className="text-[12.5px] text-ink">{r.label}</span>
                    <span className="text-[10.5px] uppercase tracking-wide text-muted">{r.hint}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
