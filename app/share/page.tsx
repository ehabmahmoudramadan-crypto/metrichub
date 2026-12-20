'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { getSupabase } from '@/lib/supabase/client';
import { WidgetBody, WidgetFrame } from '@/components/widget';
import { Logo } from '@/components/logo';
import { rangeFor } from '@/lib/format';
import type { Fact, Widget } from '@/lib/types';

type Payload = {
  dashboard: { name: string; description: string; workspace: string; brand: string; currency: string };
  widgets: Widget[];
  facts: Fact[];
};

function ShareInner() {
  const params = useSearchParams();
  const token = params.get('t') ?? '';
  const [data, setData] = React.useState<Payload | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const { from, to } = rangeFor('28d');

  React.useEffect(() => {
    if (!token) {
      setError('This link has no token.');
      return;
    }
    void (async () => {
      const { data: result, error: err } = await getSupabase().rpc('mh_public_dashboard', { p_token: token });
      if (err) setError(err.message);
      else if (!result) setError('This link is not active. Ask the agency to share it again.');
      else setData(result as Payload);
    })();
  }, [token]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="mh-card max-w-sm p-6 text-center">
          <p className="text-[14px] font-semibold text-ink">This dashboard is not available</p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-[var(--border)] bg-surface">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5">
          <Logo brand={data.dashboard.brand} />
          <span className="text-[11px] text-muted">Read-only dashboard · {data.dashboard.workspace}</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-6">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">{data.dashboard.name}</h1>
        <p className="mt-1 text-[12.5px] text-muted">{data.dashboard.description}</p>
        <p className="mt-1 text-[11px] text-muted">{from} → {to}</p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12">
          {data.widgets.map((w) => (
            <div key={w.id} style={{ gridColumn: `span ${w.span}` }} className="min-w-0">
              <WidgetFrame widget={w}>
                <WidgetBody widget={w} facts={data.facts} from={from} to={to} currency={data.dashboard.currency} compare={w.compare} />
              </WidgetFrame>
            </div>
          ))}
        </div>
        <p className="mt-6 text-[10.5px] text-muted">Shared by the agency. Numbers are read directly from the workspace; this link cannot change anything.</p>
      </main>
    </div>
  );
}

export default function SharePage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <ShareInner />
    </React.Suspense>
  );
}
