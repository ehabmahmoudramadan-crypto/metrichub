'use client';

import * as React from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMetric, pctChange } from '@/lib/format';

/** Counts a KPI up to its value when it mounts or the filters change. */
export function AnimatedNumber({ value, metric, currency }: { value: number; metric: string; currency: string }) {
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 90, damping: 20, mass: 0.6 });
  const text = useTransform(spring, (v) => formatMetric(metric, v, currency));
  React.useEffect(() => {
    mv.set(value);
  }, [value, mv]);
  return <motion.span className="tnum">{text}</motion.span>;
}

export function Delta({ current, previous, invert = false }: { current: number; previous: number; invert?: boolean }) {
  const change = pctChange(current, previous);
  const good = invert ? change < 0 : change > 0;
  const flat = Math.abs(change) < 0.05;
  const Icon = flat ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
        flat && 'bg-[var(--primary-soft)] text-muted',
        !flat && good && 'bg-positive-soft text-positive',
        !flat && !good && 'bg-danger-soft text-danger',
      )}
    >
      <Icon className="h-3 w-3" />
      {flat ? 'no change' : `${Math.abs(change).toFixed(1)}%`}
    </span>
  );
}

export function KpiCard({
  label,
  metric,
  value,
  previous,
  currency,
  hint,
  highlighted,
  invert,
}: {
  label: string;
  metric: string;
  value: number;
  previous: number;
  currency: string;
  hint?: string;
  highlighted?: boolean;
  invert?: boolean;
}) {
  const change = Math.abs(pctChange(value, previous));
  const notable = highlighted ?? change >= 10;
  return (
    <div className="mh-card mh-hover relative overflow-hidden p-4">
      {notable && <span className="absolute inset-x-0 top-0 h-[2px] bg-primary/70" />}
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted">{label}</p>
        <Delta current={value} previous={previous} invert={invert} />
      </div>
      <p className="mt-2 text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink">
        <AnimatedNumber value={value} metric={metric} currency={currency} />
      </p>
      <p className="mt-1.5 text-[11px] text-muted">{hint ?? `vs previous period`}</p>
    </div>
  );
}
