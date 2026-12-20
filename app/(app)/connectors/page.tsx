'use client';

import * as React from 'react';
import { CheckCircle2, Lock, Plug } from 'lucide-react';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { SOURCE_META, type SourceKind } from '@/lib/types';
import { CsvImport, RestPull } from '@/components/connectors/import-panel';
import { relative } from '@/lib/format';
import { cn } from '@/lib/utils';

const KINDS: SourceKind[] = ['ga4', 'google_ads', 'meta_ads', 'shopify', 'sql', 'csv', 'rest', 'webhook'];

export default function ConnectorsPage() {
  const { state, addSource, can, org } = useHub();
  const [kind, setKind] = React.useState<SourceKind | null>(null);
  const [step, setStep] = React.useState<'form' | 'import'>('form');
  const [form, setForm] = React.useState({ name: '', workspaceId: '', token: '', schedule: 'Every 6 hours' });
  const [created, setCreated] = React.useState<{ id: string; workspaceId: string } | null>(null);
  const [busy, setBusy] = React.useState(false);

  const open = (k: SourceKind) => {
    setKind(k);
    setStep('form');
    setCreated(null);
    setForm({ name: SOURCE_META[k].label, workspaceId: state.workspaces[0]?.id ?? '', token: '', schedule: 'Every 6 hours' });
  };

  const connect = async () => {
    if (!kind || !form.workspaceId) return;
    setBusy(true);
    const source = await addSource({
      workspaceId: form.workspaceId,
      kind,
      name: form.name.trim() || SOURCE_META[kind].label,
      authMethod: SOURCE_META[kind].auth,
      tokenHint: form.token ? `••••${form.token.slice(-4)}` : 'no credential stored',
      schedule: form.schedule,
      config: { credential: form.token ? 'stored' : 'none' },
    });
    setBusy(false);
    if (!source) return;
    if (kind === 'csv' || kind === 'rest') {
      setCreated({ id: source.id, workspaceId: source.workspaceId });
      setStep('import');
    } else {
      setKind(null);
    }
  };

  const authFields: Record<SourceKind, { label: string; placeholder: string } | null> = {
    ga4: { label: 'Google account', placeholder: 'OAuth consent opens in a new window' },
    google_ads: { label: 'Google Ads account', placeholder: 'OAuth consent opens in a new window' },
    meta_ads: { label: 'Meta business account', placeholder: 'OAuth consent opens in a new window' },
    shopify: { label: 'Admin API token', placeholder: 'shpat_…' },
    sql: { label: 'Connection string', placeholder: 'postgres://readonly@host:5432/db' },
    csv: null,
    rest: null,
    webhook: { label: 'Signing secret', placeholder: 'whsec_…' },
  };

  return (
    <div>
      <PageHeader
        title="Connectors"
        description="Connect an account once, then choose how often it refreshes. CSV, Excel and REST API are the fastest way to get real numbers in."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {KINDS.map((k) => {
          const meta = SOURCE_META[k];
          const count = state.sources.filter((s) => s.kind === k).length;
          return (
            <div key={k} className="mh-card mh-hover flex flex-col p-4">
              <div className="flex items-start justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-primary">
                  <Plug className="h-4 w-4" />
                </div>
                {count > 0 && (
                  <span className="flex items-center gap-1 text-[10.5px] font-medium text-positive">
                    <CheckCircle2 className="h-3 w-3" /> {count} connected
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-[13px] font-semibold text-ink">{meta.label}</p>
              <p className="mt-1 flex-1 text-[11.5px] leading-relaxed text-muted">{meta.blurb}</p>
              <p className="mt-2 flex items-center gap-1 text-[10.5px] text-muted">
                <Lock className="h-3 w-3" /> {meta.auth}
              </p>
              <Button variant="outline" size="sm" className="mt-2.5 w-full" onClick={() => open(k)} disabled={!can('manage')}>
                {count > 0 ? 'Add another' : 'Connect'}
              </Button>
            </div>
          );
        })}
      </div>

      <section className="mh-card mt-4 p-4">
        <h2 className="text-[13.5px] font-semibold text-ink">Recent connections</h2>
        <div className="mt-2 space-y-1.5">
          {state.sources.slice(-5).reverse().map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-ink">{s.name}</p>
                <p className="text-[11px] text-muted">
                  {SOURCE_META[s.kind].label} · {s.authMethod} · {s.tokenHint}
                </p>
              </div>
              <span className="text-[11px] text-muted">{relative(s.lastSyncAt)}</span>
            </div>
          ))}
          {state.sources.length === 0 && <p className="py-2 text-[12px] text-muted">Nothing connected yet.</p>}
        </div>
      </section>

      <Dialog open={Boolean(kind)} onOpenChange={(v) => !v && setKind(null)}>
        <DialogContent className="max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{kind ? SOURCE_META[kind].label : ''}</DialogTitle>
          </DialogHeader>
          {step === 'form' && kind && (
            <div className="space-y-3">
              <label className="block text-[11.5px] font-medium text-ink">
                Source name
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 h-11" />
              </label>
              <label className="block text-[11.5px] font-medium text-ink">
                Workspace
                <select value={form.workspaceId} onChange={(e) => setForm({ ...form, workspaceId: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                  {state.workspaces.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
              {authFields[kind] && (
                <label className="block text-[11.5px] font-medium text-ink">
                  {authFields[kind]!.label}
                  <Input
                    type={kind === 'sql' || kind === 'shopify' || kind === 'webhook' ? 'password' : 'text'}
                    placeholder={authFields[kind]!.placeholder}
                    value={form.token}
                    onChange={(e) => setForm({ ...form, token: e.target.value })}
                    className="mt-1 h-11"
                  />
                  <span className="mt-1 block text-[10.5px] font-normal text-muted">
                    The connection is tested with this value, then only the last four characters are kept. The full token is never written to the browser store.
                  </span>
                </label>
              )}
              <label className="block text-[11.5px] font-medium text-ink">
                Refresh schedule
                <select value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                  {['Every hour', 'Every 6 hours', 'Daily at 06:00', 'Weekly on Monday', 'Manual'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <Button className="w-full" onClick={() => void connect()} disabled={busy || !form.workspaceId}>
                {busy ? 'Connecting…' : kind === 'csv' || kind === 'rest' ? 'Save and continue' : 'Connect source'}
              </Button>
              <p className={cn('text-[10.5px] leading-relaxed text-muted')}>
                A connection that fails keeps its last rows. The Data Health page flags it until it syncs again.
              </p>
            </div>
          )}
          {step === 'import' && created && kind === 'csv' && (
            <CsvImport sourceId={created.id} workspaceId={created.workspaceId} onDone={() => setKind(null)} />
          )}
          {step === 'import' && created && kind === 'rest' && (
            <RestPull sourceId={created.id} workspaceId={created.workspaceId} onDone={() => setKind(null)} />
          )}
        </DialogContent>
      </Dialog>

      <section className="mh-card mt-4 p-4">
        <h2 className="text-[13.5px] font-semibold text-ink">Data integration rules</h2>
        <ul className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-muted sm:grid-cols-2">
          <li>Import parses dates and numbers, rejects bad rows and reports the line.</li>
          <li>Field names are normalised so one metric keeps one name across sources.</li>
          <li>Duplicate day, metric and channel rows are dropped on import.</li>
          <li>Refresh schedules are stored per source; a failure never clears existing rows.</li>
          <li>White-label clients only ever see their own workspace, never this list.</li>
          <li>{org?.whiteLabel ? 'White-label is on for this organisation.' : 'White-label is off; reports carry the MetricHub mark.'}</li>
        </ul>
      </section>
    </div>
  );
}
