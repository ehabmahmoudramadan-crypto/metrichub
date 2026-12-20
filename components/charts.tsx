'use client';

import * as React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dayLabel, formatMetric } from '@/lib/format';
import type { Point } from '@/lib/analytics';

const PALETTE = ['#3B82F6', '#8B5CF6', '#16A085', '#D98B0B', '#5B7CFA', '#2C4059', '#8FA6C4'];

function ChartTooltip({ active, payload, label, metric, currency }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--tooltip-bg)] px-3 py-2 shadow-pop">
      <p className="text-[11px] font-medium text-muted">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.dataKey} className="mt-1 flex items-center gap-2 text-[12px] text-ink">
          <span className="h-2 w-2 rounded-full" style={{ background: entry.color ?? entry.fill }} />
          <span className="text-muted">{entry.name}</span>
          <span className="tnum font-semibold">{formatMetric(metric, Number(entry.value), currency)}</span>
        </p>
      ))}
    </div>
  );
}

export function ChartSkeleton({ height = 220 }: { height?: number }) {
  return (
    <div className="flex items-end gap-2 px-1" style={{ height }} aria-hidden>
      {[46, 68, 40, 82, 58, 74, 52, 88, 62, 70].map((h, i) => (
        <div key={i} className="mh-skeleton flex-1" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

const axis = {
  stroke: 'var(--muted)',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

export function TrendChart({
  points,
  metric,
  currency,
  kind,
  compare,
  height = 232,
}: {
  points: Point[];
  metric: string;
  currency: string;
  kind: 'line' | 'bar';
  compare?: boolean;
  height?: number;
}) {
  const data = points.map((p) => ({ ...p, label: dayLabel(p.day) }));
  const grid = { stroke: 'var(--chart-grid)', strokeDasharray: '3 4' };
  return (
    <ResponsiveContainer width="100%" height={height}>
      {kind === 'bar' ? (
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} {...grid} />
          <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={24} />
          <YAxis {...axis} width={52} tickFormatter={(v) => formatMetric(metric, Number(v), currency).replace(/(EGP|USD)\s?/, '')} />
          <Tooltip content={<ChartTooltip metric={metric} currency={currency} />} cursor={{ fill: 'var(--primary-soft)' }} />
          <Bar dataKey="value" name="This period" fill="#3B82F6" radius={[4, 4, 0, 0]} animationDuration={620} />
          {compare && <Bar dataKey="previous" name="Previous" fill="#C9D6E8" radius={[4, 4, 0, 0]} animationDuration={620} />}
        </BarChart>
      ) : (
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} {...grid} />
          <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={24} />
          <YAxis {...axis} width={52} tickFormatter={(v) => formatMetric(metric, Number(v), currency).replace(/(EGP|USD)\s?/, '')} />
          <Tooltip content={<ChartTooltip metric={metric} currency={currency} />} />
          <Line
            type="monotone"
            dataKey="value"
            name="This period"
            stroke="#3B82F6"
            strokeWidth={2.2}
            dot={false}
            animationDuration={720}
          />
          {compare && (
            <Line type="monotone" dataKey="previous" name="Previous" stroke="#B9C7DA" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
          )}
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}

export function AreaTrend({ points, metric, currency, height = 200 }: { points: Point[]; metric: string; currency: string; height?: number }) {
  const data = points.map((p) => ({ ...p, label: dayLabel(p.day) }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="mh-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 4" />
        <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={28} />
        <YAxis {...axis} width={52} tickFormatter={(v) => formatMetric(metric, Number(v), currency).replace(/(EGP|USD)\s?/, '')} />
        <Tooltip content={<ChartTooltip metric={metric} currency={currency} />} />
        <Area type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2} fill="url(#mh-area)" animationDuration={700} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SplitPie({ data, metric, currency }: { data: { name: string; value: number }[]; metric: string; currency: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <ResponsiveContainer width="100%" height={190}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={2} animationDuration={650}>
            {data.map((entry, i) => (
              <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} stroke="var(--surface)" strokeWidth={2} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip metric={metric} currency={currency} />} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="w-full space-y-1.5 sm:w-1/2">
        {data.slice(0, 6).map((entry, i) => (
          <li key={entry.name} className="flex items-center justify-between gap-2 text-[12px]">
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
              <span className="truncate text-ink">{entry.name}</span>
            </span>
            <span className="tnum shrink-0 text-muted">
              {total ? `${Math.round((entry.value / total) * 100)}%` : '0%'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
