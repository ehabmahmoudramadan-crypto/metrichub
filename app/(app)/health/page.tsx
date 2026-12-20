'use client';

import * as React from 'react';
import { Activity, RefreshCw, TriangleAlert } from 'lucide-react';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { freshness } from '@/lib/analytics';
import { relative } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function HealthPage() {
  const { state, syncSource } = useHub();
  const now = Date.now();
  const rows = state.sources.map((s) => {
    const minutes = s.lastSyncAt ? Math.round((now - s.lastSyncAt) / 60000) : 9999;
    return { ...s, minutes, state: s.status === 'error' ? { label: 'Failed', tone: 'danger' as const } : freshness(minutes) };
  });
  const failing = rows.filter((r) => r.status === 'error');
  const stale = rows.filter((r) => r.state.tone === 'warning' || r.state.tone === 'danger');
  const totalRows = state.facts.length;
  const duplicateRisk = rows.filter((r) => r.status === 'error').length;

  return (
    <div>
      <PageHeader
        title="Data Health"
        description="Which sources are fresh, which are late and which stopped delivering. A source that fails keeps its last good rows, so dashboards never go blank."
        actions={
          <button
            onClick={() => rows.forEach((r) => void syncSource(r.id))}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-surface px-3 text-[12.5px] font-medium text-ink hover:bg-[#F5F8FC] dark:hover:bg-[#1B2B42]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Sync all
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Sources tracked', value: rows.length, hint: 'across every workspace' },
          { label: 'Failing now', value: failing.length, hint: 'connection or auth errors' },
          { label: 'Late or stale', value: stale.length, hint: 'no rows in the last 4 hours' },
          { label: 'Rows stored', value: totalRows.toLocaleString(), hint: 'daily metric rows' },
        ].map((k) => (
          <div key={k.label} className="mh-card p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">{k.label}</p>
            <p className="tnum mt-2 text-[24px] font-semibold leading-none text-ink">{k.value}</p>
            <p className="mt-1.5 text-[11px] text-muted">{k.hint}</p>
          </div>
        ))}
      </div>

      <section className="mh-card mt-4 overflow-hidden">
        <div className="border-b border-[var(--border)] px-4 py-3">
          <h2 className="text-[13.5px] font-semibold text-ink">Source status</h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-[10.5px] uppercase tracking-[0.05em] text-muted">
              <th className="px-4 py-2 font-medium">Source</th>
              <th className="px-4 py-2 font-medium">Workspace</th>
              <th className="px-4 py-2 font-medium">Last sync</th>
              <th className="px-4 py-2 font-medium">Freshness</th>
              <th className="px-4 py-2 font-medium">Rows</th>
              <th className="px-4 py-2 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="h-[56px] border-b border-[var(--border)] last:border-0">
                <td className="px-4">
                  <p className="text-[12.5px] font-medium text-ink">{r.name}</p>
                  {r.error && (
                    <p className="flex items-center gap-1 text-[11px] text-danger">
                      <TriangleAlert className="h-3 w-3" /> {r.error}
                    </p>
                  )}
                </td>
                <td className="px-4 text-[12px] text-muted">{state.workspaces.find((w) => w.id === r.workspaceId)?.name ?? '—'}</td>
                <td className="px-4 text-[12px] text-muted">{relative(r.lastSyncAt)}</td>
                <td className="px-4">
                  <span
                    className={cn(
                      'rounded-md px-1.5 py-0.5 text-[10.5px] font-medium',
                      r.state.tone === 'positive' && 'bg-positive-soft text-positive',
                      r.state.tone === 'primary' && 'bg-[var(--primary-soft)] text-primary',
                      r.state.tone === 'warning' && 'bg-warning-soft text-warning',
                      r.state.tone === 'danger' && 'bg-danger-soft text-danger',
                    )}
                  >
                    {r.state.label}
                  </span>
                </td>
                <td className="tnum px-4 text-[12px] text-muted">{r.rows.toLocaleString()}</td>
                <td className="px-4 text-right">
                  <button onClick={() => void syncSource(r.id)} className="text-[11.5px] font-medium text-primary hover:underline">
                    Retry now
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mh-card mt-4 p-4">
        <h2 className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
          <Activity className="h-4 w-4 text-primary" /> Checks on every import
        </h2>
        <ul className="mt-2 grid gap-2 text-[12px] leading-relaxed text-muted sm:grid-cols-2">
          <li>Date and value are parsed, and a row that fails either check is rejected with its line number.</li>
          <li>Field names are normalised, so “Total Revenue”, “revenue” and “Sales” land on one metric.</li>
          <li>Duplicate day + metric + channel rows are dropped, keeping the last value.</li>
          <li>A failed connection keeps the previous rows and flags the source instead of emptying the dashboard.</li>
          <li>{duplicateRisk} source{duplicateRisk === 1 ? '' : 's'} need attention before the next scheduled report.</li>
        </ul>
      </section>
    </div>
  );
}
