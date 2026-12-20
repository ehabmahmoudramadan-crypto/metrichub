'use client';

import * as React from 'react';
import { FileSpreadsheet, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useHub } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { parseNumber, parseDay, readSheet, suggestMapping, validateSheet, type FieldMapping, type ParsedSheet } from '@/lib/csv';
import { cn } from '@/lib/utils';

type Props = { sourceId: string; workspaceId: string; onDone?: () => void };

export function CsvImport({ sourceId, workspaceId, onDone }: Props) {
  const { importFacts } = useHub();
  const [sheet, setSheet] = React.useState<ParsedSheet | null>(null);
  const [mapping, setMapping] = React.useState<FieldMapping>({ day: '', metric: '', value: '', dim: '' });
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<{ inserted: number; skipped: number } | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const check = sheet ? validateSheet(sheet, mapping) : null;

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setResult(null);
    try {
      const parsed = await readSheet(file);
      setSheet(parsed);
      setMapping(suggestMapping(parsed.headers));
    } catch {
      toast.error('That file could not be read as a sheet.');
    }
  };

  const run = async () => {
    if (!check || !check.accepted.length) return;
    setBusy(true);
    const res = await importFacts({ sourceId, workspaceId, rows: check.accepted });
    setBusy(false);
    setResult(res);
    toast.success(`${res.inserted} rows imported`, { description: `${res.skipped} duplicates skipped` });
    onDone?.();
  };

  const field = (label: string, key: keyof FieldMapping, optional = false) => (
    <label className="block text-[11.5px] font-medium text-ink">
      {label} {optional && <span className="text-muted">(optional)</span>}
      <select
        value={mapping[key]}
        onChange={(e) => setMapping({ ...mapping, [key]: e.target.value })}
        className="mt-1 h-10 w-full rounded-lg border border-[var(--border)] bg-surface px-2 text-[12px]"
      >
        <option value="">Not mapped</option>
        {sheet?.headers.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="space-y-3">
      <button
        onClick={() => inputRef.current?.click()}
        className="flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed border-[#C9D6E8] bg-[#F8FAFD] px-4 py-6 text-center hover:border-primary dark:bg-[#16233A]"
      >
        <Upload className="h-4 w-4 text-primary" />
        <span className="text-[12.5px] font-medium text-ink">{sheet ? sheet.sheetName : 'Choose a CSV or Excel file'}</span>
        <span className="text-[11px] text-muted">{sheet ? `${sheet.fileRows} rows read` : '.csv, .xlsx or .xls'}</span>
      </button>
      <input ref={inputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />

      {sheet && (
        <>
          <div className="grid grid-cols-2 gap-2">
            {field('Date column', 'day')}
            {field('Metric column', 'metric')}
            {field('Value column', 'value')}
            {field('Channel column', 'dim', true)}
          </div>

          {sheet.rows[0] && (
            <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-[#F7F9FD] text-left text-muted dark:bg-[#16233A]">
                    {sheet.headers.slice(0, 5).map((h) => (
                      <th key={h} className="px-2 py-1.5 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sheet.rows.slice(0, 3).map((row, i) => (
                    <tr key={i} className="border-t border-[var(--border)]">
                      {sheet.headers.slice(0, 5).map((h) => (
                        <td key={h} className="px-2 py-1.5 text-ink">
                          {row[h]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {check && (
            <div className="rounded-lg border border-[var(--border)] p-2.5">
              <div className="flex flex-wrap gap-3 text-[11.5px]">
                <span className="text-positive">{check.accepted.length} rows ready</span>
                <span className="text-muted">{check.duplicates} duplicates dropped</span>
                <span className={check.issues.length ? 'text-danger' : 'text-muted'}>{check.issues.length} rejected</span>
                {check.normalised.length > 0 && <span className="text-muted">{check.normalised.length} field names normalised</span>}
              </div>
              {check.issues.length > 0 && (
                <ul className="mt-1.5 max-h-24 space-y-0.5 overflow-y-auto text-[11px] text-danger">
                  {check.issues.slice(0, 6).map((issue, i) => (
                    <li key={i}>{issue.row ? `line ${issue.row}: ` : ''}{issue.problem}</li>
                  ))}
                </ul>
              )}
              {check.normalised.length > 0 && (
                <p className="mt-1 text-[11px] text-muted">
                  {check.normalised.slice(0, 4).map((n) => `${n.from} → ${n.to}`).join(', ')}
                </p>
              )}
            </div>
          )}

          <Button className="w-full" onClick={() => void run()} disabled={busy || !check?.accepted.length}>
            {busy ? 'Importing…' : `Import ${check?.accepted.length ?? 0} rows`}
          </Button>
          {result && <p className="text-[11.5px] text-muted">{result.inserted} inserted, {result.skipped} duplicates skipped.</p>}
        </>
      )}
    </div>
  );
}

export function RestPull({ sourceId, workspaceId, onDone }: Props) {
  const { importFacts } = useHub();
  const [url, setUrl] = React.useState('');
  const [header, setHeader] = React.useState('');
  const [auth, setAuth] = React.useState('');
  const [rows, setRows] = React.useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [mapping, setMapping] = React.useState<FieldMapping>({ day: '', metric: '', value: '', dim: '' });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const pull = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, { headers: header && auth ? { [header]: auth } : undefined });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list: Record<string, unknown>[] = Array.isArray(json) ? json : Array.isArray(json.data) ? json.data : [];
      if (!list.length) throw new Error('The response has no array of rows');
      const flat = list.slice(0, 500).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, String(v ?? '')])));
      setRows(flat);
      setHeaders(Object.keys(flat[0]));
      setMapping(suggestMapping(Object.keys(flat[0])));
      toast.success(`${flat.length} rows read from the endpoint`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The request failed');
    } finally {
      setBusy(false);
    }
  };

  const run = async () => {
    const accepted = rows
      .map((r) => {
        const day = parseDay(r[mapping.day] ?? '');
        const value = parseNumber(r[mapping.value] ?? '');
        const metric = (r[mapping.metric] ?? '').trim().toLowerCase().replace(/\s+/g, '_');
        if (!day || value === null || !metric) return null;
        return { day, metric, value, dim: mapping.dim ? (r[mapping.dim] ?? '').trim() : '' };
      })
      .filter(Boolean) as { day: string; metric: string; value: number; dim: string }[];
    if (!accepted.length) {
      setError('No row has a date, metric and numeric value in the mapped columns.');
      return;
    }
    setBusy(true);
    const res = await importFacts({ sourceId, workspaceId, rows: accepted });
    setBusy(false);
    toast.success(`${res.inserted} rows imported`, { description: `${res.skipped} duplicates skipped` });
    onDone?.();
  };

  return (
    <div className="space-y-2.5">
      <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.example.com/metrics" className="h-10 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12px]" />
      <div className="grid grid-cols-2 gap-2">
        <input value={header} onChange={(e) => setHeader(e.target.value)} placeholder="Header name (Authorization)" className="h-10 rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12px]" />
        <input value={auth} onChange={(e) => setAuth(e.target.value)} placeholder="Bearer …" type="password" className="h-10 rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12px]" />
      </div>
      <Button variant="outline" className="w-full" onClick={() => void pull()} disabled={busy || !url}>
        {busy ? 'Calling…' : 'Call the endpoint'}
      </Button>
      {error && <p className="text-[11.5px] text-danger">{error}</p>}
      {rows.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2">
            {(['day', 'metric', 'value', 'dim'] as (keyof FieldMapping)[]).map((key) => (
              <label key={key} className="block text-[11.5px] font-medium capitalize text-ink">
                {key === 'dim' ? 'Channel (optional)' : key}
                <select value={mapping[key]} onChange={(e) => setMapping({ ...mapping, [key]: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-[var(--border)] bg-surface px-2 text-[12px]">
                  <option value="">Not mapped</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className={cn('rounded-lg border border-[var(--border)] p-2 text-[11.5px] text-muted')}>{rows.length} rows pulled, first row: {JSON.stringify(rows[0]).slice(0, 120)}</div>
          <Button className="w-full" onClick={() => void run()} disabled={busy}>
            Import pulled rows
          </Button>
        </>
      )}
    </div>
  );
}
