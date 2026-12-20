import * as XLSX from 'xlsx';

export type ParsedSheet = {
  headers: string[];
  rows: Record<string, string>[];
  sheetName: string;
  fileRows: number;
};

export type FieldMapping = {
  day: string;
  metric: string;
  value: string;
  dim: string;
};

export type ImportIssue = { row: number; problem: string };

export type ImportResult = {
  accepted: { day: string; metric: string; value: number; dim: string }[];
  issues: ImportIssue[];
  duplicates: number;
  normalised: { from: string; to: string }[];
};

const CANONICAL: Record<string, string> = {
  date: 'day',
  day: 'day',
  'reporting date': 'day',
  'day date': 'day',
  metric: 'metric',
  'metric name': 'metric',
  kpi: 'metric',
  value: 'value',
  amount: 'value',
  total: 'value',
  channel: 'dim',
  campaign: 'dim',
  source: 'dim',
  segment: 'dim',
};

/** Normalises a header to a canonical field name: "Reporting Date" -> day. */
export function suggestMapping(headers: string[]): FieldMapping {
  const find = (target: string) => headers.find((h) => CANONICAL[h.trim().toLowerCase()] === target) ?? '';
  return { day: find('day'), metric: find('metric'), value: find('value'), dim: find('dim') };
}

export async function readSheet(file: File): Promise<ParsedSheet> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { raw: false, defval: '' });
  const headers = json.length ? Object.keys(json[0]) : [];
  return {
    headers,
    rows: json.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v ?? '')]))),
    sheetName,
    fileRows: json.length,
  };
}

export function normaliseMetric(raw: string) {
  const key = raw.trim().toLowerCase().replace(/\s+/g, '_');
  const alias: Record<string, string> = {
    sales: 'revenue',
    revenue: 'revenue',
    'total revenue': 'revenue',
    spend: 'ad_spend',
    ad_spend: 'ad_spend',
    cost: 'ad_spend',
    sessions: 'sessions',
    visits: 'sessions',
    orders: 'orders',
    purchases: 'orders',
    conversions: 'conversions',
    clicks: 'clicks',
  };
  return alias[key] ?? key.replace(/[^a-z_]/g, '');
}

export function parseDay(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
  if (iso) return value;
  const slash = value.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})$/);
  if (slash) {
    const [, d, m, y] = slash;
    const year = y.length === 2 ? `20${y}` : y;
    return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10);
}

export function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}\b)/g, '');
  if (!cleaned) return null;
  const value = Number(cleaned.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/**
 * Validates a sheet against its mapping, normalises field names and drops
 * duplicate day+metric+dimension rows (the last one wins).
 */
export function validateSheet(sheet: ParsedSheet, mapping: FieldMapping): ImportResult {
  const issues: ImportIssue[] = [];
  const accepted: ImportResult['accepted'] = [];
  const seen = new Map<string, number>();
  let duplicates = 0;
  const normalised: { from: string; to: string }[] = [];

  const checkField = (label: string, header: string) => {
    if (!header) issues.push({ row: 0, problem: `${label} column is not mapped` });
  };
  checkField('Date', mapping.day);
  checkField('Metric', mapping.metric);
  checkField('Value', mapping.value);
  if (!mapping.day || !mapping.metric || !mapping.value) {
    return { accepted, issues, duplicates, normalised };
  }

  sheet.rows.forEach((row, index) => {
    const line = index + 2;
    const day = parseDay(row[mapping.day] ?? '');
    const metricRaw = (row[mapping.metric] ?? '').trim();
    const value = parseNumber(row[mapping.value] ?? '');
    if (!day) {
      issues.push({ row: line, problem: `date "${row[mapping.day] ?? ''}" is not a date` });
      return;
    }
    if (!metricRaw) {
      issues.push({ row: line, problem: 'metric name is empty' });
      return;
    }
    if (value === null) {
      issues.push({ row: line, problem: `value "${row[mapping.value] ?? ''}" is not a number` });
      return;
    }
    const metric = normaliseMetric(metricRaw);
    if (metric !== metricRaw.trim().toLowerCase().replace(/\s+/g, '_')) {
      normalised.push({ from: metricRaw, to: metric });
    }
    const dim = mapping.dim ? (row[mapping.dim] ?? '').trim() : '';
    const key = `${day}|${metric}|${dim}`;
    if (seen.has(key)) {
      duplicates += 1;
      accepted[seen.get(key)!] = { day, metric, value, dim };
      return;
    }
    seen.set(key, accepted.length);
    accepted.push({ day, metric, value, dim });
  });

  const uniq = new Map(normalised.map((n) => [`${n.from}->${n.to}`, n]));
  return { accepted, issues, duplicates, normalised: [...uniq.values()] };
}

export function toCsv(rows: Record<string, string | number>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
}
