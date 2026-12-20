export const currency = (value: number, code = 'EGP') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(value || 0);

export const compact = (value: number) =>
  new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value || 0);

export const number = (value: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value || 0);

export const percent = (value: number, digits = 1) => `${(value || 0).toFixed(digits)}%`;

export const formatMetric = (metric: string, value: number, code = 'EGP') => {
  if (metric === 'conversion_rate') return percent(value, 2);
  if (metric === 'roas') return `${number(value)}x`;
  if (metric === 'revenue' || metric === 'ad_spend') return currency(value, code);
  return number(value);
};

export const compactMetric = (metric: string, value: number, code = 'EGP') => {
  if (metric === 'conversion_rate') return percent(value, 2);
  if (metric === 'roas') return `${number(value)}x`;
  if (metric === 'revenue' || metric === 'ad_spend') return `${currency(0, code).replace(/[\d.,\s]/g, '')}${compact(value)}`;
  return compact(value);
};

export const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });

export const dateTime = (ms: number | null) =>
  ms ? new Date(ms).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export const dateOnly = (ms: number | null) =>
  ms ? new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const relative = (ms: number | null) => {
  if (!ms) return 'never';
  const diff = Date.now() - ms;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};

export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export const addDays = (d: Date, days: number) => {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
};

export type RangeKey = '7d' | '28d' | '90d' | 'mtd' | 'qtd';

export const RANGES: { key: RangeKey; label: string; days: number }[] = [
  { key: '7d', label: 'Last 7 days', days: 7 },
  { key: '28d', label: 'Last 28 days', days: 28 },
  { key: '90d', label: 'Last 90 days', days: 90 },
  { key: 'mtd', label: 'Month to date', days: 0 },
  { key: 'qtd', label: 'Quarter to date', days: 0 },
];

export function rangeFor(key: RangeKey, today = new Date()): { from: string; to: string; days: number } {
  const to = isoDay(today);
  if (key === 'mtd') {
    const from = isoDay(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)));
    return { from, to, days: diffDays(from, to) };
  }
  if (key === 'qtd') {
    const quarterStart = Math.floor(today.getUTCMonth() / 3) * 3;
    const from = isoDay(new Date(Date.UTC(today.getUTCFullYear(), quarterStart, 1)));
    return { from, to, days: diffDays(from, to) };
  }
  const days = RANGES.find((r) => r.key === key)?.days ?? 28;
  return { from: isoDay(addDays(today, -(days - 1))), to, days };
}

export const diffDays = (from: string, to: string) =>
  Math.max(1, Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000) + 1);

export const shiftRange = (from: string, to: string) => {
  const days = diffDays(from, to);
  return { from: isoDay(addDays(new Date(`${from}T00:00:00Z`), -days)), to: isoDay(addDays(new Date(`${from}T00:00:00Z`), -1)) };
};

export const pctChange = (current: number, previous: number) => {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
};
