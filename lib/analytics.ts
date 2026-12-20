import type { Fact } from './types';
import { diffDays, isoDay, shiftRange } from './format';

export type Filters = { workspaceId: string; from: string; to: string; sourceId?: string };

const inRange = (fact: Fact, from: string, to: string) => fact.day >= from && fact.day <= to;

export function factSlice(facts: Fact[], f: Filters) {
  return facts.filter(
    (x) =>
      (f.workspaceId === 'all' || x.workspaceId === f.workspaceId) &&
      (!f.sourceId || f.sourceId === 'all' || x.sourceId === f.sourceId) &&
      inRange(x, f.from, f.to),
  );
}

export function total(facts: Fact[], metric: string) {
  return facts.filter((x) => x.metric === metric).reduce((sum, x) => sum + Number(x.value), 0);
}

/** Conversion rate and ROAS are ratios, so they are recomputed from their parts, never summed. */
export function aggregate(facts: Fact[], metric: string): number {
  if (metric === 'conversion_rate') {
    const sessions = total(facts, 'sessions');
    const conversions = total(facts, 'conversions');
    return sessions ? (conversions / sessions) * 100 : 0;
  }
  if (metric === 'roas') {
    const spend = total(facts, 'ad_spend');
    return spend ? total(facts, 'revenue') / spend : 0;
  }
  return total(facts, metric);
}

export type Point = { day: string; value: number; previous?: number };

export function series(facts: Fact[], metric: string, from: string, to: string, compare = false): Point[] {
  const days = diffDays(from, to);
  const prev = shiftRange(from, to);
  const buckets = new Map<string, number>();
  const prevBuckets = new Map<string, number>();

  for (const fact of facts) {
    if (fact.metric !== metric) continue;
    if (fact.day >= from && fact.day <= to) {
      buckets.set(fact.day, (buckets.get(fact.day) ?? 0) + Number(fact.value));
    } else if (compare && fact.day >= prev.from && fact.day <= prev.to) {
      prevBuckets.set(fact.day, (prevBuckets.get(fact.day) ?? 0) + Number(fact.value));
    }
  }

  const out: Point[] = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(`${from}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const key = isoDay(d);
    const p = new Date(`${prev.from}T00:00:00Z`);
    p.setUTCDate(p.getUTCDate() + i);
    out.push({ day: key, value: buckets.get(key) ?? 0, previous: compare ? prevBuckets.get(isoDay(p)) ?? 0 : undefined });
  }
  return out;
}

export function grouped(facts: Fact[], metric: string, by: 'dim' | 'source' = 'dim') {
  const map = new Map<string, number>();
  for (const fact of facts) {
    if (fact.metric !== metric) continue;
    const key = by === 'dim' ? fact.dim || 'Unassigned' : fact.sourceId;
    map.set(key, (map.get(key) ?? 0) + Number(fact.value));
  }
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export function tableRows(facts: Fact[], metric: string, from: string, to: string) {
  const days = diffDays(from, to);
  const rows: { label: string; current: number; previous: number; change: number }[] = [];
  const prev = shiftRange(from, to);
  const chunk = days > 30 ? 7 : 1;
  const step = chunk * 86400000;
  let cursor = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  while (cursor <= end) {
    const chunkEnd = Math.min(cursor + step - 86400000, end);
    const label = new Date(cursor).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
    const cur = facts
      .filter((x) => x.metric === metric && Date.parse(`${x.day}T00:00:00Z`) >= cursor && Date.parse(`${x.day}T00:00:00Z`) <= chunkEnd)
      .reduce((s, x) => s + Number(x.value), 0);
    const prevStart = cursor - (days * 86400000);
    const prevEnd = chunkEnd - (days * 86400000);
    const prevVal = facts
      .filter((x) => x.metric === metric && Date.parse(`${x.day}T00:00:00Z`) >= prevStart && Date.parse(`${x.day}T00:00:00Z`) <= prevEnd)
      .reduce((s, x) => s + Number(x.value), 0);
    rows.push({ label, current: cur, previous: prevVal, change: prevVal ? ((cur - prevVal) / prevVal) * 100 : 0 });
    cursor += step;
  }
  return { rows, prev };
}

/** A day is abnormal when it sits more than 2 standard deviations from the window mean. */
export function anomalies(points: Point[]) {
  const values = points.map((p) => p.value).filter((v) => v > 0);
  if (values.length < 8) return [] as Point[];
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
  if (!sd) return [];
  return points.filter((p) => Math.abs(p.value - mean) > 2 * sd);
}

export function freshness(minutes: number) {
  if (minutes <= 30) return { label: 'Fresh', tone: 'positive' as const };
  if (minutes <= 240) return { label: 'Recent', tone: 'primary' as const };
  if (minutes <= 1440) return { label: 'Stale', tone: 'warning' as const };
  return { label: 'Out of date', tone: 'danger' as const };
}
