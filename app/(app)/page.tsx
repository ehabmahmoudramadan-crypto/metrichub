'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Database, TriangleAlert } from 'lucide-react';
import { useHub } from '@/lib/store';
import { FilterBar } from '@/components/filters';
import { KpiCard } from '@/components/kpi';
import { AreaTrend, ChartSkeleton, SplitPie } from '@/components/charts';
import { PageHeader } from '@/components/page-header';
import { aggregate, anomalies, factSlice, series, total } from '@/lib/analytics';
import { currency, formatMetric, rangeFor, relative, shiftRange, type RangeKey } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function OverviewPage() {
  const { state, org, loading } = useHub();
  const [range, setRange] = React.useState<RangeKey>('28d');
  const [workspaceId, setWorkspaceId] = React.useState('all');
  const [compare, setCompare] = React.useState(true);
  const code = org?.currency ?? 'EGP';

  const { from, to } = rangeFor(range);
  const prev = shiftRange(from, to);
  const slice = factSlice(state.facts, { workspaceId, from, to });
  const prevSlice = factSlice(state.facts, { workspaceId, from: prev.from, to: prev.to });

  const kpis = [
    { key: 'revenue', label: 'Revenue' },
    { key: 'ad_spend', label: 'Ad spend', invert: true },
    { key: 'sessions', label: 'Sessions' },
    { key: 'conversion_rate', label: 'Conversion rate' },
  ];

  const revenuePoints = series(state.facts.filter((f) => workspaceId === 'all' || f.workspaceId === workspaceId), 'revenue', from, to, compare);
  const spendPoints = series(state.facts.filter((f) => workspaceId === 'all' || f.workspaceId === workspaceId), 'ad_spend', from, to, false);
  const odd = anomalies(revenuePoints);
  const channels = React.useMemo(() => {
    const map = new Map<string, number>();
    slice.filter((f) => f.metric === 'revenue').forEach((f) => map.set(f.dim || 'Direct', (map.get(f.dim || 'Direct') ?? 0) + f.value));
    return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [slice]);

  const worstSources = [...state.sources].sort((a, b) => (a.lastSyncAt ?? 0) - (b.lastSyncAt ?? 0)).slice(0, 4);
  const openEvents = state.events.filter((e) => !e.acknowledged).slice(0, 3);

  const perWorkspace = state.workspaces.map((w) => {
    const facts = factSlice(state.facts, { workspaceId: w.id, from, to });
    const prevFacts = factSlice(state.facts, { workspaceId: w.id, from: prev.from, to: prev.to });
    const revenue = aggregate(facts, 'revenue');
    const before = aggregate(prevFacts, 'revenue');
    return { ...w, revenue, before, change: before ? ((revenue - before) / before) * 100 : 0 };
  }).sort((a, b) => b.revenue - a.revenue);

  return (
    <div>
      <PageHeader
        title="Overview"
        description={`Every client workspace in one view. ${currency(total(slice, 'revenue'), code)} revenue across ${state.workspaces.length} workspaces in this period.`}
        actions={
          <Link href="/builder/" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-3.5 text-[12.5px] font-medium text-white hover:bg-primary-hover">
            Open dashboard builder
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <FilterBar
        range={range}
        onRange={setRange}
        workspaceId={workspaceId}
        onWorkspace={setWorkspaceId}
        compare={compare}
        onCompare={setCompare}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, i) => (
          <div key={kpi.key} className="animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
            <KpiCard
              label={kpi.label}
              metric={kpi.key}
              value={aggregate(slice, kpi.key)}
              previous={aggregate(prevSlice, kpi.key)}
              currency={code}
              invert={kpi.invert}
            />
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="mh-card p-4 xl:col-span-2">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-ink">Revenue trend</h2>
              <p className="text-[11.5px] text-muted">
                {from} to {to}
                {odd.length > 0 && <span className="ml-2 rounded bg-warning-soft px-1.5 py-0.5 text-[10.5px] font-medium text-warning">{odd.length} unusual days</span>}
              </p>
            </div>
            <div className="text-right">
              <p className="tnum text-[18px] font-semibold text-ink">{currency(total(slice, 'revenue'), code)}</p>
              <p className="text-[11px] text-muted">ad spend {currency(total(slice, 'ad_spend'), code)}</p>
            </div>
          </div>
          {loading ? <ChartSkeleton /> : <AreaTrend points={revenuePoints} metric="revenue" currency={code} height={236} />}
        </section>

        <section className="mh-card p-4">
          <h2 className="text-[14px] font-semibold text-ink">Revenue by channel</h2>
          <p className="mb-2 text-[11.5px] text-muted">Grouped from the channel field of every synced row</p>
          {channels.length ? <SplitPie data={channels} metric="revenue" currency={code} /> : <p className="py-8 text-center text-[12px] text-muted">No channel values in this period.</p>}
        </section>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="mh-card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-[14px] font-semibold text-ink">Workspace performance</h2>
            <Link href="/workspaces" className="text-[11.5px] font-medium text-primary hover:underline">
              All workspaces
            </Link>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-[10.5px] uppercase tracking-[0.05em] text-muted">
                <th className="px-4 py-2 font-medium">Workspace</th>
                <th className="px-4 py-2 text-right font-medium">Revenue</th>
                <th className="px-4 py-2 text-right font-medium">Sessions</th>
                <th className="px-4 py-2 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              {perWorkspace.map((w) => {
                const facts = factSlice(state.facts, { workspaceId: w.id, from, to });
                return (
                  <tr key={w.id} className="h-[54px] border-b border-[var(--border)] last:border-0 hover:bg-[#F8FAFD] dark:hover:bg-[#1B2B42]">
                    <td className="px-4">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: w.color }} />
                        <span className="text-[12.5px] font-medium text-ink">{w.name}</span>
                      </div>
                    </td>
                    <td className="tnum px-4 text-right text-[12.5px] text-ink">{currency(w.revenue, code)}</td>
                    <td className="tnum px-4 text-right text-[12.5px] text-muted">{formatMetric('sessions', total(facts, 'sessions'), code)}</td>
                    <td className="px-4 text-right">
                      <span className={cn('tnum text-[12px] font-medium', w.change >= 0 ? 'text-positive' : 'text-danger')}>
                        {w.change >= 0 ? '+' : ''}
                        {w.change.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <div className="space-y-4">
          <section className="mh-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-ink">Data freshness</h2>
              <Link href="/health" className="text-[11.5px] font-medium text-primary hover:underline">
                Health
              </Link>
            </div>
            {worstSources.map((s) => (
              <div key={s.id} className="flex items-center justify-between border-b border-[var(--border)] py-2 last:border-0">
                <div className="flex min-w-0 items-center gap-2">
                  <Database className="h-3.5 w-3.5 shrink-0 text-muted" />
                  <span className="truncate text-[12px] text-ink">{s.name}</span>
                </div>
                <span className={cn('text-[11px]', s.status === 'error' ? 'text-danger' : 'text-muted')}>{s.status === 'error' ? 'failed' : relative(s.lastSyncAt)}</span>
              </div>
            ))}
          </section>

          <section className="mh-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-ink">Open alerts</h2>
              <Link href="/alerts" className="text-[11.5px] font-medium text-primary hover:underline">
                All
              </Link>
            </div>
            {openEvents.length === 0 && <p className="py-3 text-[12px] text-muted">No alert has fired in this period.</p>}
            {openEvents.map((e) => (
              <div key={e.id} className="flex gap-2 border-b border-[var(--border)] py-2 last:border-0">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                <div>
                  <p className="text-[12px] leading-snug text-ink">{e.message}</p>
                  <p className="text-[10.5px] text-muted">{relative(e.firedAt)}</p>
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="mh-card p-4">
          <h2 className="mb-1 text-[14px] font-semibold text-ink">Ad spend trend</h2>
          <p className="mb-2 text-[11.5px] text-muted">Spend is a cost, so a rise is not good news</p>
          <AreaTrend points={spendPoints} metric="ad_spend" currency={code} height={190} />
        </section>
        <section className="mh-card p-4">
          <h2 className="text-[14px] font-semibold text-ink">What changed</h2>
          <p className="mb-2 text-[11.5px] text-muted">Read from the same rows as the charts</p>
          <ul className="space-y-2">
            {kpis.slice(0, 4).map((kpi) => {
              const now = aggregate(slice, kpi.key);
              const before = aggregate(prevSlice, kpi.key);
              const change = before ? ((now - before) / before) * 100 : 0;
              return (
                <li key={kpi.key} className="flex items-start gap-2 text-[12px] leading-relaxed">
                  <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', Math.abs(change) >= 10 ? 'bg-primary' : 'bg-[#C9D6E8]')} />
                  <span className="text-ink">
                    {kpi.label} {change >= 0 ? 'rose' : 'fell'} {Math.abs(change).toFixed(1)}% to {formatMetric(kpi.key, now, code)} against {formatMetric(kpi.key, before, code)} in the previous {range === 'mtd' || range === 'qtd' ? 'period' : range.replace('d', ' days')}.
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
