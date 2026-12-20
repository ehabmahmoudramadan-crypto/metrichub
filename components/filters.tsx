'use client';

import * as React from 'react';
import { CalendarRange, Layers, SlidersHorizontal } from 'lucide-react';
import { RANGES, type RangeKey } from '@/lib/format';
import { useHub } from '@/lib/store';
import { cn } from '@/lib/utils';

export function FilterBar({
  range,
  onRange,
  workspaceId,
  onWorkspace,
  sourceId,
  onSource,
  compare,
  onCompare,
  right,
}: {
  range: RangeKey;
  onRange: (key: RangeKey) => void;
  workspaceId?: string;
  onWorkspace?: (id: string) => void;
  sourceId?: string;
  onSource?: (id: string) => void;
  compare?: boolean;
  onCompare?: (value: boolean) => void;
  right?: React.ReactNode;
}) {
  const { state } = useHub();
  return (
    <div className="mb-5 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-surface p-1">
          <CalendarRange className="ml-1.5 h-3.5 w-3.5 text-muted" />
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => onRange(r.key)}
              className={cn(
                'h-8 rounded-lg px-2.5 text-[12px] font-medium transition-colors duration-150',
                range === r.key ? 'bg-primary text-white' : 'text-muted hover:bg-[var(--primary-soft)] hover:text-ink',
              )}
            >
              {r.label.replace('Last ', '').replace('Month to date', 'MTD').replace('Quarter to date', 'QTD')}
            </button>
          ))}
        </div>

        {onWorkspace && (
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-surface px-3">
            <Layers className="h-3.5 w-3.5 text-muted" />
            <select
              value={workspaceId}
              onChange={(e) => onWorkspace(e.target.value)}
              className="h-9 max-w-[190px] bg-transparent text-[12px] font-medium text-ink outline-none"
              aria-label="Workspace"
            >
              <option value="all">All workspaces</option>
              {state.workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {onSource && (
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-surface px-3">
            <SlidersHorizontal className="h-3.5 w-3.5 text-muted" />
            <select
              value={sourceId}
              onChange={(e) => onSource(e.target.value)}
              className="h-9 max-w-[180px] bg-transparent text-[12px] font-medium text-ink outline-none"
              aria-label="Data source"
            >
              <option value="all">All sources</option>
              {state.sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {onCompare && (
          <button
            onClick={() => onCompare(!compare)}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-[12px] font-medium transition-colors',
              compare ? 'border-primary bg-[var(--primary-soft)] text-primary' : 'border-[var(--border)] bg-surface text-muted hover:text-ink',
            )}
            aria-pressed={compare}
          >
            Compare previous
          </button>
        )}
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
    </div>
  );
}
