'use client';

import * as React from 'react';
import { ArrowDownRight, ArrowUpRight, GripVertical, MoreHorizontal, Trash2 } from 'lucide-react';
import { ChartSkeleton, SplitPie, TrendChart } from '@/components/charts';
import { aggregate, grouped, series, tableRows } from '@/lib/analytics';
import { formatMetric, pctChange, shiftRange } from '@/lib/format';
import type { Fact, Widget } from '@/lib/types';
import { cn } from '@/lib/utils';
import { METRICS } from '@/lib/types';

export function WidgetBody({
  widget,
  facts,
  from,
  to,
  currency,
  compare,
  loading,
}: {
  widget: Widget;
  facts: Fact[];
  from: string;
  to: string;
  currency: string;
  compare: boolean;
  loading?: boolean;
}) {
  const prev = shiftRange(from, to);
  const current = aggregate(facts, widget.metric);
  const previous = aggregate(
    facts.filter((f) => f.day >= prev.from && f.day <= prev.to),
    widget.metric,
  );

  if (loading) return <ChartSkeleton height={widget.kind === 'kpi' ? 64 : 180} />;

  if (widget.kind === 'kpi') {
    const change = pctChange(current, previous);
    const good = widget.metric === 'ad_spend' ? change < 0 : change > 0;
    return (
      <div>
        <p className="tnum text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink">{formatMetric(widget.metric, current, currency)}</p>
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-muted">
          <span className={cn('inline-flex items-center gap-0.5 font-medium', Math.abs(change) < 0.05 ? 'text-muted' : good ? 'text-positive' : 'text-danger')}>
            {change >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(change).toFixed(1)}%
          </span>
          vs previous period
        </p>
      </div>
    );
  }

  if (widget.kind === 'table') {
    const { rows } = tableRows(facts, widget.metric, from, to);
    return (
      <div className="max-h-[240px] overflow-y-auto">
        <table className="w-full text-[11.5px]">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-[10px] uppercase tracking-wide text-muted">
              <th className="py-1.5 font-medium">Period</th>
              <th className="py-1.5 text-right font-medium">Value</th>
              <th className="py-1.5 text-right font-medium">Previous</th>
              <th className="py-1.5 text-right font-medium">Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(-12).map((r) => (
              <tr key={r.label} className="border-b border-[var(--border)] last:border-0">
                <td className="py-1.5 text-ink">{r.label}</td>
                <td className="tnum py-1.5 text-right text-ink">{formatMetric(widget.metric, r.current, currency)}</td>
                <td className="tnum py-1.5 text-right text-muted">{formatMetric(widget.metric, r.previous, currency)}</td>
                <td className={cn('tnum py-1.5 text-right', r.change >= 0 ? 'text-positive' : 'text-danger')}>{r.change.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (widget.kind === 'pie') {
    const data = grouped(facts.filter((f) => f.day >= from && f.day <= to), widget.metric);
    if (!data.length) return <p className="py-10 text-center text-[12px] text-muted">No rows in this period.</p>;
    return <SplitPie data={data} metric={widget.metric} currency={currency} />;
  }

  const points = series(facts, widget.metric, from, to, compare && widget.compare);
  return <TrendChart points={points} metric={widget.metric} currency={currency} kind={widget.kind === 'bar' ? 'bar' : 'line'} compare={compare && widget.compare} height={196} />;
}

export function WidgetFrame({
  widget,
  children,
  onRemove,
  onSpan,
  dragHandle,
  editable,
}: {
  widget: Widget;
  children: React.ReactNode;
  onRemove?: () => void;
  onSpan?: (span: number) => void;
  dragHandle?: React.ReactNode;
  editable?: boolean;
}) {
  return (
    <div className="mh-card flex h-full flex-col p-3.5">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-semibold text-ink">{widget.title}</p>
          <p className="text-[10.5px] uppercase tracking-wide text-muted">{METRICS[widget.metric]?.label ?? widget.metric}</p>
        </div>
        {editable && (
          <div className="flex items-center gap-0.5">
            {onSpan && (
              <select
                value={widget.span}
                onChange={(e) => onSpan(Number(e.target.value))}
                className="h-6 rounded border border-[var(--border)] bg-surface px-1 text-[10px] text-muted"
                aria-label="Widget width"
              >
                <option value={3}>1/4</option>
                <option value={4}>1/3</option>
                <option value={6}>1/2</option>
                <option value={8}>2/3</option>
                <option value={12}>full</option>
              </select>
            )}
            {onRemove && (
              <button onClick={onRemove} className="rounded p-1 text-muted hover:bg-danger-soft hover:text-danger" aria-label={`Remove ${widget.title}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="cursor-grab rounded p-1 text-muted" title="Drag to reorder">
              {dragHandle ?? <GripVertical className="h-3.5 w-3.5" />}
            </span>
          </div>
        )}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

export function WidgetMenuIcon() {
  return <MoreHorizontal className="h-3.5 w-3.5" />;
}
