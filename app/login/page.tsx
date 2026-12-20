'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BarChart3, CalendarClock, ShieldCheck } from 'lucide-react';
import { useHub } from '@/lib/store';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const DEMO = { email: 'demo@metrichub.app', password: 'MetricHub2026!' };

export default function LoginPage() {
  const { signIn, signUp, resetPassword, session } = useHub();
  const router = useRouter();
  const [mode, setMode] = React.useState<'signin' | 'signup' | 'reset'>('signin');
  const [form, setForm] = React.useState({ name: '', company: '', email: '', password: '' });
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (session) router.replace('/');
  }, [session, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    if (mode === 'signin') {
      const res = await signIn(form.email, form.password);
      if (res.error) toast.error(res.error);
      else router.replace('/');
    } else if (mode === 'signup') {
      const res = await signUp(form);
      if (res.error) toast.error(res.error);
      else if (res.needsConfirm) setMessage('Check your inbox to confirm the address, then sign in.');
      else router.replace('/');
    } else {
      const res = await resetPassword(form.email);
      setMessage(res.error ?? 'If that address has an account, a reset link is on its way.');
    }
    setBusy(false);
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <Link href="/pricing/" className="mb-8">
          <Logo />
        </Link>
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          {mode === 'signup' ? 'Start a MetricHub workspace' : mode === 'reset' ? 'Reset your password' : 'Sign in to MetricHub'}
        </h1>
        <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-muted">
          One workspace per client, every source in one place, and reports that go out on schedule.
        </p>

        <form onSubmit={submit} className="mt-6 max-w-md space-y-3">
          {mode === 'signup' && (
            <>
              <Input placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-12" required />
              <Input placeholder="Agency name" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="h-12" />
            </>
          )}
          <Input type="email" placeholder="Work email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-12" required />
          {mode !== 'reset' && (
            <Input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="h-12" required />
          )}
          <Button className="h-12 w-full" disabled={busy}>
            {busy ? 'Working…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : 'Sign in'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        {message && <p className="mt-3 max-w-md rounded-lg bg-positive-soft px-3 py-2 text-[12px] text-positive">{message}</p>}

        <div className="mt-4 flex max-w-md flex-wrap items-center gap-x-4 gap-y-2 text-[12px]">
          {mode !== 'signin' && (
            <button onClick={() => setMode('signin')} className="text-primary hover:underline">
              Back to sign in
            </button>
          )}
          {mode === 'signin' && (
            <>
              <button onClick={() => setMode('signup')} className="text-primary hover:underline">
                Create an account
              </button>
              <button onClick={() => setMode('reset')} className="text-muted hover:text-ink">
                Forgot password
              </button>
            </>
          )}
        </div>

        {mode === 'signin' && (
          <div className="mt-8 max-w-md rounded-xl border border-[var(--border)] bg-surface p-3.5">
            <p className="text-[11.5px] font-semibold text-ink">Demo workspace</p>
            <p className="mt-0.5 text-[11px] text-muted">Seeded with four client workspaces, 90 days of rows, dashboards, reports and alerts.</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <code className="text-[11px] text-muted">{DEMO.email} · {DEMO.password}</code>
              <Button size="sm" variant="outline" onClick={() => setForm({ ...form, email: DEMO.email, password: DEMO.password })}>
                Use demo
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="hidden flex-col justify-center border-l border-[var(--border)] bg-surface px-12 lg:flex">
        <div className="max-w-md">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-primary">
            <BarChart3 className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold leading-snug text-ink">Twenty clients, one screen, numbers you can defend.</h2>
          <ul className="mt-5 space-y-3">
            {[
              { icon: BarChart3, title: 'Dashboards per client', body: 'KPIs, trends, channels and tables, built without code and reordered by dragging.' },
              { icon: CalendarClock, title: 'Reports that leave on time', body: 'Daily, weekly or monthly, as a PDF or CSV, with the comparison the client asked for.' },
              { icon: ShieldCheck, title: 'Isolated by the database', body: 'Every row is scoped to your organisation, and roles are checked in Postgres.' },
            ].map((item) => (
              <li key={item.title} className="flex gap-3">
                <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-[12.5px] font-medium text-ink">{item.title}</p>
                  <p className="text-[11.5px] leading-relaxed text-muted">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
