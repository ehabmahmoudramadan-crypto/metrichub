'use client';

import * as React from 'react';
import Link from 'next/link';
import { Database, RefreshCw, Trash2 } from 'lucide-react';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { SOURCE_META } from '@/lib/types';
import { relative } from '@/lib/format';
import { cn } from '@/lib/utils';

const STATUS: Record<string, { label: string; className: string }> = {
  connected: { label: 'Connected', className: 'bg-positive-soft text-positive' },
  syncing: { label: 'Syncing', className: 'bg-[var(--primary-soft)] text-primary' },
  error: { label: 'Failed', className: 'bg-danger-soft text-danger' },
  paused: { label: 'Paused', className: 'bg-[var(--primary-soft)] text-muted' },
};

export default function SourcesPage() {
  const { state, syncSource, removeSource, can } = useHub();

  return (
    <div>
      <PageHeader
        title="Data Sources"
        description="Every connected account, its auth method, how often it refreshes and when it last delivered rows."
        actions={
          <Link href="/connectors/" className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-[12.5px] font-medium text-white hover:bg-primary-hover">
            <Database className="h-3.5 w-3.5" /> Connect a source
          </Link>
        }
      />

      <div className="space-y-4">
        {state.workspaces.map((w) => {
          const sources = state.sources.filter((s) => s.workspaceId === w.id);
          if (!sources.length) return null;
          return (
            <section key={w.id} className="mh-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: w.color }} />
                  <h2 className="text-[13.5px] font-semibold text-ink">{w.name}</h2>
                  <span className="text-[11.5px] text-muted">{sources.length} sources</span>
                </div>
                <span className="text-[11px] text-muted">{sources.reduce((s, x) => s + x.rows, 0).toLocaleString()} rows</span>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--border)] text-left text-[10.5px] uppercase tracking-[0.05em] text-muted">
                    <th className="px-4 py-2 font-medium">Source</th>
                    <th className="px-4 py-2 font-medium">Auth</th>
                    <th className="px-4 py-2 font-medium">Refresh</th>
                    <th className="px-4 py-2 font-medium">Last sync</th>
                    <th className="px-4 py-2 text-right font-medium">Status</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {sources.map((s) => (
                    <tr key={s.id} className="h-[56px] border-b border-[var(--border)] last:border-0 hover:bg-[#F8FAFD] dark:hover:bg-[#1B2B42]">
                      <td className="px-4">
                        <p className="text-[12.5px] font-medium text-ink">{s.name}</p>
                        <p className="text-[11px] text-muted">{SOURCE_META[s.kind].label}</p>
                      </td>
                      <td className="px-4">
                        <p className="text-[12px] text-ink">{s.authMethod}</p>
                        <p className="text-[11px] text-muted">{s.tokenHint || 'no credential on file'}</p>
                      </td>
                      <td className="px-4 text-[12px] text-muted">{s.schedule}</td>
                      <td className="px-4 text-[12px] text-muted">{relative(s.lastSyncAt)}</td>
                      <td className="px-4 text-right">
                        <span className={cn('rounded-md px-1.5 py-0.5 text-[10.5px] font-medium', STATUS[s.status].className)}>{STATUS[s.status].label}</span>
                      </td>
                      <td className="px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => void syncSource(s.id)}
                            className="rounded-md p-1.5 text-muted hover:bg-[var(--primary-soft)] hover:text-primary"
                            aria-label={`Sync ${s.name}`}
                            title="Sync now"
                          >
                            <RefreshCw className={cn('h-3.5 w-3.5', s.status === 'syncing' && 'animate-spin')} />
                          </button>
                          {can('manage') && (
                            <button
                              onClick={() => void removeSource(s.id)}
                              className="rounded-md p-1.5 text-muted hover:bg-danger-soft hover:text-danger"
                              aria-label={`Remove ${s.name}`}
                              title="Remove"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>

      <section className="mh-card mt-4 p-4">
        <h2 className="text-[13.5px] font-semibold text-ink">Where tokens live</h2>
        <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-muted">
          A connection keeps the auth method and the last four characters of its credential, never the full secret, so a browser session cannot leak it. Google and Meta
          connections use OAuth, so access can be revoked from the provider without deleting the source; a revoked token shows up on Data Health as a failed sync.
        </p>
      </section>
    </div>
  );
}
