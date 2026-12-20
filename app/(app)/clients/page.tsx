'use client';

import * as React from 'react';
import { Plus, Users } from 'lucide-react';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { aggregate, factSlice } from '@/lib/analytics';
import { currency, rangeFor, relative } from '@/lib/format';

export default function ClientsPage() {
  const { state, org, addClient, can } = useHub();
  const code = org?.currency ?? 'EGP';
  const { from, to } = rangeFor('28d');
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ name: '', industry: '', contactName: '', contactEmail: '' });

  const submit = async () => {
    if (!form.name.trim()) return;
    await addClient({ ...form, name: form.name.trim(), status: 'active' });
    setForm({ name: '', industry: '', contactName: '', contactEmail: '' });
    setOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Clients"
        description="The accounts your agency reports on. A client can own more than one workspace, for example paid media and e-commerce."
        actions={
          can('manage') && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4" /> Add client
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add client</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Input placeholder="Client name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11" />
                  <Input placeholder="Industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="h-11" />
                  <Input placeholder="Contact name" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} className="h-11" />
                  <Input placeholder="Contact email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="h-11" />
                  <Button className="w-full" onClick={() => void submit()} disabled={!form.name.trim()}>
                    Save client
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )
        }
      />

      <div className="mh-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-[10.5px] uppercase tracking-[0.05em] text-muted">
              <th className="px-4 py-2.5 font-medium">Client</th>
              <th className="px-4 py-2.5 font-medium">Workspaces</th>
              <th className="px-4 py-2.5 font-medium">Contact</th>
              <th className="px-4 py-2.5 text-right font-medium">Revenue (28d)</th>
              <th className="px-4 py-2.5 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {state.clients.map((c) => {
              const workspaces = state.workspaces.filter((w) => w.clientId === c.id);
              const revenue = workspaces.reduce((sum, w) => sum + aggregate(factSlice(state.facts, { workspaceId: w.id, from, to }), 'revenue'), 0);
              return (
                <tr key={c.id} className="h-[58px] border-b border-[var(--border)] last:border-0 hover:bg-[#F8FAFD] dark:hover:bg-[#1B2B42]">
                  <td className="px-4">
                    <p className="text-[12.5px] font-medium text-ink">{c.name}</p>
                    <p className="text-[11px] text-muted">{c.industry || 'No industry set'}</p>
                  </td>
                  <td className="px-4 text-[12px] text-muted">{workspaces.map((w) => w.name).join(', ') || '—'}</td>
                  <td className="px-4">
                    <p className="text-[12px] text-ink">{c.contactName || '—'}</p>
                    <p className="text-[11px] text-muted">{c.contactEmail || '—'}</p>
                  </td>
                  <td className="tnum px-4 text-right text-[12.5px] text-ink">{currency(revenue, code)}</td>
                  <td className="px-4 text-right">
                    <span className={c.status === 'active' ? 'rounded-md bg-positive-soft px-1.5 py-0.5 text-[10.5px] font-medium text-positive' : 'rounded-md bg-[var(--primary-soft)] px-1.5 py-0.5 text-[10.5px] font-medium text-muted'}>
                      {c.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {state.clients.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <Users className="h-5 w-5 text-muted" />
            <p className="text-[13px] font-medium text-ink">No clients yet</p>
            <p className="text-[12px] text-muted">Add the first client, then give it a workspace.</p>
          </div>
        )}
      </div>

      <section className="mh-card mt-4 p-4">
        <h2 className="text-[13.5px] font-semibold text-ink">Read-only client links</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-muted">
          A dashboard can be shared with a client as a read-only link that needs no account. The link shows that dashboard only, with your logo and colours when white-label is on.
          Open a dashboard in the builder and use “Share link”.
        </p>
        <p className="mt-2 text-[11px] text-muted">Last report delivered: {relative(state.schedules.find((s) => s.lastRunAt)?.lastRunAt ?? null)}</p>
      </section>
    </div>
  );
}
