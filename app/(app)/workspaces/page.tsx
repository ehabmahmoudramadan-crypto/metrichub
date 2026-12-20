'use client';

import * as React from 'react';
import Link from 'next/link';
import { Layers, Plus } from 'lucide-react';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { aggregate, factSlice } from '@/lib/analytics';
import { currency, rangeFor } from '@/lib/format';
import { cn } from '@/lib/utils';

const COLORS = ['#3B82F6', '#8B5CF6', '#16A085', '#D98B0B', '#2C4059', '#5B7CFA'];

export default function WorkspacesPage() {
  const { state, org, addWorkspace, can } = useHub();
  const { from, to } = rangeFor('28d');
  const code = org?.currency ?? 'EGP';
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [clientId, setClientId] = React.useState(state.clients[0]?.id ?? '');
  const [color, setColor] = React.useState(COLORS[0]);

  React.useEffect(() => {
    if (!clientId && state.clients[0]) setClientId(state.clients[0].id);
  }, [clientId, state.clients]);

  const submit = async () => {
    if (!name.trim() || !clientId) return;
    await addWorkspace({ clientId, name: name.trim(), color });
    setName('');
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Workspaces"
        description="Each client gets an independent workspace: its own sources, dashboards, reports and permissions. Data never mixes between them."
        actions={
          can('manage') && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4" /> New workspace
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New workspace</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <label className="block text-[12px] font-medium text-ink">
                    Client
                    <select value={clientId} onChange={(e) => setClientId(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-3 text-[13px]">
                      {state.clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-[12px] font-medium text-ink">
                    Workspace name
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Northwind — paid media" className="mt-1 h-11" />
                  </label>
                  <div>
                    <p className="mb-1 text-[12px] font-medium text-ink">Colour</p>
                    <div className="flex gap-2">
                      {COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() => setColor(c)}
                          className={cn('h-7 w-7 rounded-full border-2', color === c ? 'border-ink' : 'border-transparent')}
                          style={{ background: c }}
                          aria-label={`Colour ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                  <Button className="w-full" onClick={() => void submit()} disabled={!name.trim() || !clientId}>
                    Create workspace
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )
        }
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {state.workspaces.map((w) => {
          const facts = factSlice(state.facts, { workspaceId: w.id, from, to });
          const client = state.clients.find((c) => c.id === w.clientId);
          const sources = state.sources.filter((s) => s.workspaceId === w.id);
          const dashboards = state.dashboards.filter((d) => d.workspaceId === w.id);
          return (
            <Link key={w.id} href={`/builder/?d=${dashboards[0]?.id ?? ''}`} className="mh-card mh-hover block p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: w.color }} />
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">{w.name}</p>
                    <p className="text-[11.5px] text-muted">{client?.name ?? 'No client'}</p>
                  </div>
                </div>
                <Layers className="h-4 w-4 text-muted" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-[#F7F9FD] p-2.5 dark:bg-[#16233A]">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted">Revenue</p>
                  <p className="tnum text-[12.5px] font-semibold text-ink">{currency(aggregate(facts, 'revenue'), code)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted">Sources</p>
                  <p className="tnum text-[12.5px] font-semibold text-ink">{sources.length}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted">Dashboards</p>
                  <p className="tnum text-[12.5px] font-semibold text-ink">{dashboards.length}</p>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {sources.slice(0, 3).map((s) => (
                  <span key={s.id} className="rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[10.5px] text-muted">
                    {s.name}
                  </span>
                ))}
                {sources.length > 3 && <span className="text-[10.5px] text-muted">+{sources.length - 3}</span>}
              </div>
            </Link>
          );
        })}
      </div>

      <section className="mh-card mt-4 p-4">
        <h2 className="text-[13.5px] font-semibold text-ink">How isolation works</h2>
        <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-muted">
          Every row carries the workspace id and the organisation id. Row Level Security in Postgres checks the signed-in user’s organisation on every read and write,
          so a workspace from another agency cannot be returned even if the browser asks for it. Inside an organisation, a viewer can read dashboards but not change them.
        </p>
      </section>
    </div>
  );
}
