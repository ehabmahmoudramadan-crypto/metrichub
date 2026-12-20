import { aggregate, factSlice, grouped, series, tableRows } from './analytics';
import { buildReportPdf } from './pdf';
import { currency, formatMetric, percent, rangeFor, shiftRange, type RangeKey } from './format';
import type { Fact, Report, Workspace } from './types';

const PERIOD_RANGE: Record<Report['period'], RangeKey> = { daily: '7d', weekly: '28d', monthly: '90d' };

export function buildReportData(report: Report, facts: Fact[], workspaces: Workspace[], currencyCode: string, brand: string) {
  const range = PERIOD_RANGE[report.period];
  const { from, to } = rangeFor(range);
  const workspace = workspaces.find((w) => w.id === report.workspaceId);
  const scoped = factSlice(facts, { workspaceId: report.workspaceId, from, to });
  const prev = shiftRange(from, to);
  const prevScoped = factSlice(facts, { workspaceId: report.workspaceId, from: prev.from, to: prev.to });

  const kpis = ['revenue', 'ad_spend', 'sessions', 'conversion_rate'].map((metric) => {
    const now = aggregate(scoped, metric);
    const before = aggregate(prevScoped, metric);
    const change = before ? ((now - before) / before) * 100 : 0;
    return { metric, label: metric.replace('_', ' '), value: formatMetric(metric, now, currencyCode), change: `${change >= 0 ? '+' : ''}${change.toFixed(1)}% vs previous` };
  });

  const { rows } = tableRows(scoped, 'revenue', from, to);
  const notes: string[] = [];
  const topChannel = grouped(scoped, 'revenue')[0];
  if (topChannel) notes.push(`${topChannel.name} is the strongest channel at ${currency(topChannel.value, currencyCode)} (${percent((topChannel.value / Math.max(aggregate(scoped, 'revenue'), 1)) * 100)} of revenue).`);
  const spend = aggregate(scoped, 'ad_spend');
  const revenue = aggregate(scoped, 'revenue');
  if (spend) notes.push(`ROAS is ${(revenue / spend).toFixed(2)}x on ${currency(spend, currencyCode)} of spend.`);
  const trend = series(facts, 'revenue', from, to);
  const half = Math.floor(trend.length / 2);
  const first = trend.slice(0, half).reduce((s, p) => s + p.value, 0);
  const second = trend.slice(half).reduce((s, p) => s + p.value, 0);
  if (first && second) notes.push(`The second half of the period is ${(((second - first) / first) * 100).toFixed(1)}% ${second >= first ? 'ahead of' : 'behind'} the first half.`);

  if (report.compare === 'campaign') {
    const channels = grouped(scoped, 'revenue').slice(0, 5);
    const total = channels.reduce((s, c) => s + c.value, 0) || 1;
    channels.forEach((c) => notes.push(`Campaign ${c.name}: ${currency(c.value, currencyCode)} (${((c.value / total) * 100).toFixed(1)}% of the top five).`));
  }
  if (report.compare === 'client') {
    workspaces.forEach((w) => {
      const value = aggregate(factSlice(facts, { workspaceId: w.id, from, to }), 'revenue');
      notes.push(`${w.name}: ${currency(value, currencyCode)} revenue this period.`);
    });
  }

  return {
    payload: {
      title: report.name,
      client: workspace?.name ?? 'All workspaces',
      brand,
      period: `${from} → ${to}`,
      generatedAt: new Date().toLocaleString('en-GB'),
      kpis,
      rows: rows.slice(-14).map((r) => ({
        label: r.label,
        current: formatMetric('revenue', r.current, currencyCode),
        previous: formatMetric('revenue', r.previous, currencyCode),
        change: `${r.change >= 0 ? '+' : ''}${r.change.toFixed(1)}%`,
      })),
      notes,
    },
    from,
    to,
  };
}

export function downloadReport(report: Report, facts: Fact[], workspaces: Workspace[], currencyCode: string, brand: string) {
  const { payload } = buildReportData(report, facts, workspaces, currencyCode, brand);
  const doc = buildReportPdf(payload);
  doc.save(`${report.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${payload.period.replace(/[^0-9]+/g, '')}.pdf`);
  return payload;
}
