'use client';

import * as React from 'react';
import { Save, ShieldCheck, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { dateTime } from '@/lib/format';
import type { Role } from '@/lib/types';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const { state, org, profile, updateOrg, inviteMember, updateMemberRole, removeMember, updateDefinition, can, log } = useHub();
  const [form, setForm] = React.useState(org);
  const [invite, setInvite] = React.useState({ name: '', email: '', role: 'analyst' as Role });

  React.useEffect(() => setForm(org), [org]);

  const save = async () => {
    if (!form) return;
    await updateOrg(form);
    toast.success('Settings saved');
  };

  const addMember = async () => {
    if (!invite.email.trim()) return;
    await inviteMember({ ...invite, email: invite.email.trim() });
    setInvite({ name: '', email: '', role: 'analyst' });
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Organisation, team roles, metric definitions and the audit log. Roles are enforced in the database, not only in this screen."
        actions={
          can('admin') && (
            <Button size="sm" onClick={() => void save()}>
              <Save className="h-4 w-4" /> Save changes
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="mh-card p-4 xl:col-span-2">
          <h2 className="text-[13.5px] font-semibold text-ink">Organisation</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {form && (
              <>
                <label className="block text-[11.5px] font-medium text-ink">
                  Agency name
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 h-11" disabled={!can('admin')} />
                </label>
                <label className="block text-[11.5px] font-medium text-ink">
                  Plan
                  <select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value as typeof form.plan })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]" disabled={!can('admin')}>
                    <option>Free</option>
                    <option>Pro</option>
                    <option>Business</option>
                  </select>
                </label>
                <label className="block text-[11.5px] font-medium text-ink">
                  Currency
                  <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]" disabled={!can('admin')}>
                    {['EGP', 'USD', 'EUR', 'SAR', 'AED'].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-[11.5px] font-medium text-ink">
                  Timezone
                  <Input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="mt-1 h-11" disabled={!can('admin')} />
                </label>
                <label className="block text-[11.5px] font-medium text-ink">
                  White-label name
                  <Input value={form.logoText} onChange={(e) => setForm({ ...form, logoText: e.target.value })} className="mt-1 h-11" disabled={!can('admin')} />
                </label>
                <label className="block text-[11.5px] font-medium text-ink">
                  Alert email
                  <Input value={form.alertEmail} onChange={(e) => setForm({ ...form, alertEmail: e.target.value })} className="mt-1 h-11" disabled={!can('admin')} />
                </label>
              </>
            )}
          </div>

          <div className="mt-4 space-y-2.5 border-t border-[var(--border)] pt-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-medium text-ink">White-label reports</p>
                <p className="text-[11px] text-muted">Reports and read-only links carry your agency name and colour.</p>
              </div>
              <Switch checked={form?.whiteLabel ?? false} onCheckedChange={(v) => form && setForm({ ...form, whiteLabel: v })} disabled={!can('admin')} />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12.5px] font-medium text-ink">Anomaly detection</p>
                <p className="text-[11px] text-muted">Flag days that sit more than two standard deviations from the window.</p>
              </div>
              <Switch checked={form?.anomalyDetection ?? false} onCheckedChange={(v) => form && setForm({ ...form, anomalyDetection: v })} disabled={!can('admin')} />
            </div>
          </div>
        </section>

        <section className="mh-card p-4">
          <h2 className="text-[13.5px] font-semibold text-ink">Your role</h2>
          <p className="mt-1 text-[12px] text-muted">
            Signed in as <span className="font-medium text-ink">{profile?.email}</span> with the <span className="font-medium capitalize text-ink">{profile?.role}</span> role.
          </p>
          <ul className="mt-3 space-y-1.5 text-[11.5px] text-muted">
            <li>Owner and admin: everything, including billing and team.</li>
            <li>Analyst: build dashboards and reports, cannot change the team.</li>
            <li>Viewer: read dashboards and reports only.</li>
          </ul>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-positive">
            <ShieldCheck className="h-3.5 w-3.5" /> Enforced by row-level security
          </p>
        </section>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="mh-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-[13.5px] font-semibold text-ink">Team</h2>
            <span className="text-[11px] text-muted">{state.members.length} people</span>
          </div>
          {state.members.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5 last:border-0">
              <div className="min-w-0">
                <p className="truncate text-[12.5px] font-medium text-ink">{m.name}</p>
                <p className="truncate text-[11px] text-muted">{m.email} · {m.status}</p>
              </div>
              {can('admin') && m.id !== profile?.id ? (
                <select value={m.role} onChange={(e) => void updateMemberRole(m.id, e.target.value as Role)} className="h-8 rounded-lg border border-[var(--border)] bg-surface px-1.5 text-[11.5px] capitalize">
                  <option value="admin">admin</option>
                  <option value="analyst">analyst</option>
                  <option value="viewer">viewer</option>
                </select>
              ) : (
                <span className="rounded-md bg-[var(--primary-soft)] px-1.5 py-0.5 text-[10.5px] font-medium capitalize text-primary">{m.role}</span>
              )}
            </div>
          ))}
          {can('admin') && (
            <div className="grid grid-cols-[1fr_1fr_auto_auto] items-end gap-2 border-t border-[var(--border)] p-3">
              <Input placeholder="Name" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} className="h-9 text-[12px]" />
              <Input placeholder="Email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} className="h-9 text-[12px]" />
              <select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as Role })} className="h-9 rounded-lg border border-[var(--border)] bg-surface px-1.5 text-[11.5px]">
                <option value="admin">admin</option>
                <option value="analyst">analyst</option>
                <option value="viewer">viewer</option>
              </select>
              <Button size="sm" onClick={() => void addMember()}>
                <UserPlus className="h-3.5 w-3.5" /> Invite
              </Button>
            </div>
          )}
        </section>

        <section className="mh-card overflow-hidden">
          <div className="border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-[13.5px] font-semibold text-ink">Metric definitions</h2>
            <p className="text-[11px] text-muted">One definition per KPI, so two reports never disagree.</p>
          </div>
          <div className="max-h-[320px] overflow-y-auto">
            {state.definitions.map((d) => (
              <div key={d.id} className="border-b border-[var(--border)] px-4 py-2.5 last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-medium text-ink">{d.label}</p>
                  <span className="text-[10px] uppercase tracking-wide text-muted">{d.unit}</span>
                </div>
                <p className="text-[11px] text-muted">{d.formula}</p>
                {can('manage') && (
                  <Input
                    defaultValue={d.description}
                    onBlur={(e) => {
                      if (e.target.value !== d.description) {
                        void updateDefinition(d.id, { description: e.target.value });
                        log('Definition edited', d.label);
                      }
                    }}
                    className="mt-1 h-8 text-[11.5px]"
                    aria-label={`${d.label} description`}
                  />
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mh-card mt-4 overflow-hidden">
        <div className="border-b border-[var(--border)] px-4 py-3">
          <h2 className="text-[13.5px] font-semibold text-ink">Audit log</h2>
        </div>
        <div className="max-h-[280px] overflow-y-auto">
          {state.audit.map((entry) => (
            <div key={entry.id} className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-2 last:border-0">
              <div className="min-w-0">
                <p className="truncate text-[12px] text-ink">
                  <span className="font-medium">{entry.actor}</span> · {entry.action} · {entry.target}
                </p>
                {entry.detail && <p className="truncate text-[10.5px] text-muted">{entry.detail}</p>}
              </div>
              <span className="shrink-0 text-[10.5px] text-muted">{dateTime(entry.at)}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
