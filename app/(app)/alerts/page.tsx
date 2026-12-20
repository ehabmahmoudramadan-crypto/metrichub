'use client';

import * as React from 'react';
import { BellRing, Check, Plus, Play, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { aggregate, factSlice } from '@/lib/analytics';
import { dateTime, formatMetric, rangeFor, relative } from '@/lib/format';
import { RULES, type AlertRule } from '@/lib/types';
import { cn } from '@/lib/utils';

export default function AlertsPage() {
  const { state, org, addAlert, updateAlert, removeAlert, acknowledgeEvent, raiseAlert, can } = useHub();
  const code = org?.currency ?? 'EGP';
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState<{ name: string; workspaceId: string; rule: AlertRule; threshold: string; windowDays: number; channel: string }>({
    name: '',
    workspaceId: '',
    rule: 'sales_drop',
    threshold: '',
    windowDays: 7,
    channel: 'Email',
  });

  React.useEffect(() => {
    if (!form.workspaceId && state.workspaces[0]) setForm((f) => ({ ...f, workspaceId: state.workspaces[0].id }));
  }, [form.workspaceId, state.workspaces]);

  const create = async () => {
    if (!form.name.trim() || !form.workspaceId) return;
    const meta = RULES[form.rule];
    await addAlert({
      name: form.name.trim(),
      workspaceId: form.workspaceId,
      rule: form.rule,
      metric: meta.metric,
      comparison: meta.comparison,
      threshold: Number(form.threshold) || 0,
      windowDays: form.windowDays,
      channel: form.channel,
      active: true,
    });
    setForm({ ...form, name: '', threshold: '' });
    setOpen(false);
    toast.success('Alert created');
  };

  /** Evaluates every active alert against the stored rows and records a breach once per day. */
  const check = async () => {
    let fired = 0;
    for (const alert of state.alerts.filter((a) => a.active)) {
      if (alert.rule === 'source_outage') {
        const broken = state.sources.filter((s) => s.workspaceId === alert.workspaceId && s.status === 'error');
        if (broken.length && !state.events.some((e) => e.alertId === alert.id && Date.now() - e.firedAt < 86400000)) {
          await raiseAlert(alert, broken.length, 0, `${broken.length} source${broken.length > 1 ? 's' : ''} failing in ${state.workspaces.find((w) => w.id === alert.workspaceId)?.name}: ${broken.map((b) => b.name).join(', ')}`);
          fired += 1;
        }
        continue;
      }
      const { from, to } = rangeFor('7d');
      const facts = factSlice(state.facts, { workspaceId: alert.workspaceId, from, to });
      const value = aggregate(facts, alert.metric);
      const breach = alert.comparison === 'above' ? value > alert.threshold : value < alert.threshold;
      const already = state.events.some((e) => e.alertId === alert.id && Date.now() - e.firedAt < 86400000);
      if (breach && !already) {
        await raiseAlert(alert, value, alert.threshold, `${alert.name}: ${formatMetric(alert.metric, value, code)} is ${alert.comparison} the ${formatMetric(alert.metric, alert.threshold, code)} threshold over ${alert.windowDays} days.`);
        fired += 1;
      }
    }
    toast[fired ? 'warning' : 'success'](fired ? `${fired} alert${fired > 1 ? 's' : ''} fired` : 'All alerts are inside their thresholds');
  };

  return (
    <div>
      <PageHeader
        title="Alerts"
        description="Rules that watch the numbers: sales drop, ad cost rise, conversion drop, budget exceeded, a source outage and abnormal changes."
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => void check()}>
              <Play className="h-3.5 w-3.5" /> Run checks
            </Button>
            {can('write') && (
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4" /> New alert
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>New alert</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <Input placeholder="Alert name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11" />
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
                    <label className="block text-[11.5px] font-medium text-ink">
                      Rule
                      <select value={form.rule} onChange={(e) => setForm({ ...form, rule: e.target.value as AlertRule })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                        {Object.entries(RULES).map(([key, r]) => (
                          <option key={key} value={key}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                      <span className="mt-1 block text-[10.5px] font-normal text-muted">{RULES[form.rule].help}</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block text-[11.5px] font-medium text-ink">
                        Threshold
                        <Input type="number" value={form.threshold} onChange={(e) => setForm({ ...form, threshold: e.target.value })} className="mt-1 h-11" />
                      </label>
                      <label className="block text-[11.5px] font-medium text-ink">
                        Window (days)
                        <Input type="number" value={form.windowDays} onChange={(e) => setForm({ ...form, windowDays: Number(e.target.value) })} className="mt-1 h-11" />
                      </label>
                    </div>
                    <label className="block text-[11.5px] font-medium text-ink">
                      Notify by
                      <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                        <option>Email</option>
                        <option>In-app</option>
                        <option>Slack</option>
                      </select>
                    </label>
                    <Button className="w-full" onClick={() => void create()} disabled={!form.name.trim()}>
                      Create alert
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className="mh-card overflow-hidden">
          <div className="border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-[13.5px] font-semibold text-ink">Rules</h2>
          </div>
          {state.alerts.map((a) => (
            <div key={a.id} className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium text-ink">{a.name}</p>
                <p className="text-[11px] text-muted">
                  {RULES[a.rule].label} · {a.metric ? formatMetric(a.metric, a.threshold, code) : `${a.threshold}`} {a.comparison} · {a.windowDays}d · {a.channel}
                </p>
                <p className="text-[10.5px] text-muted">{a.lastFiredAt ? `last fired ${relative(a.lastFiredAt)}` : 'never fired'}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  onClick={() => void updateAlert(a.id, { active: !a.active })}
                  className={cn('rounded-md px-1.5 py-0.5 text-[10.5px] font-medium', a.active ? 'bg-positive-soft text-positive' : 'bg-[var(--primary-soft)] text-muted')}
                >
                  {a.active ? 'On' : 'Off'}
                </button>
                {can('manage') && (
                  <button onClick={() => void removeAlert(a.id)} className="rounded-md p-1.5 text-muted hover:bg-danger-soft hover:text-danger" aria-label="Delete alert">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
          {state.alerts.length === 0 && <p className="px-4 py-8 text-center text-[12px] text-muted">No rules yet.</p>}
        </section>

        <section className="mh-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-[13.5px] font-semibold text-ink">Fired</h2>
            <span className="text-[11px] text-muted">{state.events.filter((e) => !e.acknowledged).length} open</span>
          </div>
          {state.events.map((e) => (
            <div key={e.id} className="flex items-start gap-2 border-b border-[var(--border)] px-4 py-2.5 last:border-0">
              <BellRing className={cn('mt-0.5 h-3.5 w-3.5 shrink-0', e.acknowledged ? 'text-muted' : 'text-warning')} />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] leading-snug text-ink">{e.message}</p>
                <p className="text-[10.5px] text-muted">{dateTime(e.firedAt)}</p>
              </div>
              {!e.acknowledged && (
                <button onClick={() => void acknowledgeEvent(e.id)} className="rounded-md p-1 text-muted hover:bg-positive-soft hover:text-positive" aria-label="Acknowledge">
                  <Check className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          {state.events.length === 0 && <p className="px-4 py-8 text-center text-[12px] text-muted">Nothing has fired.</p>}
        </section>
      </div>

      <section className="mh-card mt-4 p-4">
        <h2 className="text-[13.5px] font-semibold text-ink">How a check runs</h2>
        <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-muted">
          A check reads the stored rows for the alert’s workspace over its window, compares the total with the threshold and records one event per day per rule, so a breach does not
          flood the feed. Source outage checks read the connection status instead of the numbers. Every event keeps the value that triggered it and the threshold it crossed.
        </p>
      </section>
    </div>
  );
}
