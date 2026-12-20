'use client';

import * as React from 'react';
import Link from 'next/link';
import { BarChart3, Copy, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { relative } from '@/lib/format';

export default function DashboardsPage() {
  const { state, addDashboard, removeDashboard, updateDashboard, can } = useHub();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ name: '', description: '', workspaceId: '' });

  React.useEffect(() => {
    if (!form.workspaceId && state.workspaces[0]) setForm((f) => ({ ...f, workspaceId: state.workspaces[0].id }));
  }, [form.workspaceId, state.workspaces]);

  const create = async () => {
    if (!form.name.trim() || !form.workspaceId) return;
    await addDashboard({ name: form.name.trim(), description: form.description, workspaceId: form.workspaceId });
    setForm({ name: '', description: '', workspaceId: form.workspaceId });
    setOpen(false);
  };

  const shareUrl = (token: string) => `${typeof window !== 'undefined' ? window.location.origin : ''}${typeof window !== 'undefined' ? window.location.pathname.replace(/dashboards\/?$/, '') : ''}share/?t=${token}`;

  return (
    <div>
      <PageHeader
        title="Dashboards"
        description="Saved views per client workspace. Open one in the builder to add widgets, reorder them and keep more than one layout."
        actions={
          can('manage') && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4" /> New dashboard
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New dashboard</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Input placeholder="Dashboard name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11" />
                  <Input placeholder="What it answers" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="h-11" />
                  <select value={form.workspaceId} onChange={(e) => setForm({ ...form, workspaceId: e.target.value })} className="h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                    {state.workspaces.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                  <Button className="w-full" onClick={() => void create()} disabled={!form.name.trim()}>
                    Create
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )
        }
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {state.dashboards.map((d) => {
          const widgets = state.widgets.filter((w) => w.dashboardId === d.id);
          const workspace = state.workspaces.find((w) => w.id === d.workspaceId);
          return (
            <div key={d.id} className="mh-card mh-hover p-4">
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <Link href={`/builder/?d=${d.id}`} className="truncate text-[13.5px] font-semibold text-ink hover:text-primary">
                    {d.name}
                  </Link>
                  <p className="truncate text-[11.5px] text-muted">{workspace?.name ?? 'No workspace'} · {widgets.length} widgets</p>
                </div>
                <BarChart3 className="h-4 w-4 shrink-0 text-muted" />
              </div>
              <p className="mt-2 line-clamp-2 min-h-[32px] text-[11.5px] leading-relaxed text-muted">{d.description || 'No description'}</p>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                <span className="text-[10.5px] text-muted">Updated {relative(d.updatedAt)}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      void updateDashboard(d.id, { shareEnabled: !d.shareEnabled });
                    }}
                    className="rounded-md px-1.5 py-1 text-[10.5px] font-medium text-primary hover:bg-[var(--primary-soft)]"
                    title="Toggle read-only link"
                  >
                    {d.shareEnabled ? 'Sharing on' : 'Share'}
                  </button>
                  <Link href={`/builder/?d=${d.id}`} className="rounded-md p-1.5 text-muted hover:bg-[var(--primary-soft)] hover:text-primary" title="Open builder">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  {can('manage') && (
                    <button onClick={() => void removeDashboard(d.id)} className="rounded-md p-1.5 text-muted hover:bg-danger-soft hover:text-danger" title="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {d.shareEnabled && (
                <button
                  onClick={() => {
                    void navigator.clipboard?.writeText(shareUrl(d.shareToken));
                  }}
                  className="mt-2 flex w-full items-center gap-1.5 rounded-lg bg-[#F7F9FD] px-2 py-1.5 text-left text-[10.5px] text-muted hover:text-ink dark:bg-[#16233A]"
                >
                  <Copy className="h-3 w-3" /> Copy read-only link
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
