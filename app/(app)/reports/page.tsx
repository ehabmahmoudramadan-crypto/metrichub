'use client';

import * as React from 'react';
import { CalendarClock, Download, FileText, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { downloadReport, buildReportData } from '@/lib/report';
import { toCsv } from '@/lib/csv';
import { dateOnly, rangeFor } from '@/lib/format';
import { aggregate, factSlice, grouped } from '@/lib/analytics';
import type { Report } from '@/lib/types';

export default function ReportsPage() {
  const { state, org, addReport, removeReport, addSchedule, can } = useHub();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState<{ name: string; workspaceId: string; period: Report['period']; format: Report['format']; compare: Report['compare'] }>({
    name: '',
    workspaceId: '',
    period: 'weekly',
    format: 'pdf',
    compare: 'period',
  });
  const [scheduleFor, setScheduleFor] = React.useState<Report | null>(null);
  const [scheduleForm, setScheduleForm] = React.useState({ recipients: '', cadence: 'weekly' as Report['period'], sendAt: '08:00' });

  React.useEffect(() => {
    if (!form.workspaceId && state.workspaces[0]) setForm((f) => ({ ...f, workspaceId: state.workspaces[0].id }));
  }, [form.workspaceId, state.workspaces]);

  const create = async () => {
    if (!form.name.trim() || !form.workspaceId) return;
    const report = await addReport({ ...form, name: form.name.trim(), sections: ['kpis', 'trend', 'channels', 'alerts'] });
    if (report) {
      setForm({ ...form, name: '' });
      setOpen(false);
      toast.success('Report saved');
    }
  };

  const generate = (report: Report) => {
    downloadReport(report, state.facts, state.workspaces, org?.currency ?? 'EGP', org?.whiteLabel ? org.name : 'MetricHub');
    toast.success('PDF generated', { description: 'Saved to your downloads' });
  };

  const exportCsv = (report: Report) => {
    const { from, to } = rangeFor(report.period === 'daily' ? '7d' : report.period === 'weekly' ? '28d' : '90d');
    const scoped = factSlice(state.facts, { workspaceId: report.workspaceId, from, to });
    const rows = grouped(scoped, 'revenue').map((c) => ({
      period: `${from} to ${to}`,
      channel: c.name,
      revenue: Math.round(c.value),
      sessions: Math.round(aggregate(scoped.filter((f) => f.dim === c.name), 'sessions')),
      ad_spend: Math.round(aggregate(scoped.filter((f) => f.dim === c.name), 'ad_spend')),
    }));
    const csv = toCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported');
  };

  const schedule = async () => {
    if (!scheduleFor) return;
    const recipients = scheduleForm.recipients.split(',').map((r) => r.trim()).filter(Boolean);
    if (!recipients.length) return;
    await addSchedule({ reportId: scheduleFor.id, recipients, cadence: scheduleForm.cadence, sendAt: scheduleForm.sendAt });
    setScheduleFor(null);
    setScheduleForm({ recipients: '', cadence: 'weekly', sendAt: '08:00' });
    toast.success('Report scheduled');
  };

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Daily, weekly and monthly reports with a real PDF or CSV export, period comparison and campaign or client comparison."
        actions={
          can('write') && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4" /> New report
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New report</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <Input placeholder="Report name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11" />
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
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block text-[11.5px] font-medium text-ink">
                      Period
                      <select value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value as Report['period'] })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </label>
                    <label className="block text-[11.5px] font-medium text-ink">
                      Format
                      <select value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value as Report['format'] })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                        <option value="pdf">PDF</option>
                        <option value="csv">CSV</option>
                      </select>
                    </label>
                  </div>
                  <label className="block text-[11.5px] font-medium text-ink">
                    Comparison
                    <select value={form.compare} onChange={(e) => setForm({ ...form, compare: e.target.value as Report['compare'] })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                      <option value="period">Previous period</option>
                      <option value="campaign">Campaign</option>
                      <option value="client">Client or branch</option>
                      <option value="none">None</option>
                    </select>
                  </label>
                  <Button className="w-full" onClick={() => void create()} disabled={!form.name.trim()}>
                    Save report
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )
        }
      />

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {state.reports.map((report) => {
          const workspace = state.workspaces.find((w) => w.id === report.workspaceId);
          const { payload } = buildReportData(report, state.facts, state.workspaces, org?.currency ?? 'EGP', org?.whiteLabel ? org.name : 'MetricHub');
          const scheduled = state.schedules.filter((s) => s.reportId === report.id);
          return (
            <div key={report.id} className="mh-card p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[13.5px] font-semibold text-ink">{report.name}</p>
                  <p className="text-[11.5px] text-muted">
                    {workspace?.name} · {report.period} · {report.format.toUpperCase()} · compare {report.compare}
                  </p>
                </div>
                <FileText className="h-4 w-4 text-muted" />
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg bg-[#F7F9FD] p-2.5 dark:bg-[#16233A]">
                {payload.kpis.map((k) => (
                  <div key={k.label}>
                    <p className="truncate text-[9.5px] uppercase tracking-wide text-muted">{k.label}</p>
                    <p className="tnum text-[11.5px] font-semibold text-ink">{k.value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-muted">{payload.period} · created {dateOnly(report.createdAt)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Button size="sm" variant="outline" onClick={() => generate(report)}>
                  <Download className="h-3.5 w-3.5" /> PDF
                </Button>
                <Button size="sm" variant="outline" onClick={() => exportCsv(report)}>
                  <Download className="h-3.5 w-3.5" /> CSV
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setScheduleFor(report)}>
                  <CalendarClock className="h-3.5 w-3.5" /> Schedule
                </Button>
                {scheduled.length > 0 && <span className="text-[10.5px] text-muted">{scheduled.length} schedule{scheduled.length > 1 ? 's' : ''}</span>}
                {can('manage') && (
                  <button onClick={() => void removeReport(report.id)} className="ml-auto rounded-md p-1.5 text-muted hover:bg-danger-soft hover:text-danger" aria-label="Delete report">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={Boolean(scheduleFor)} onOpenChange={(v) => !v && setScheduleFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule “{scheduleFor?.name}”</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-[11.5px] font-medium text-ink">
              Recipients
              <Input placeholder="client@example.com, me@agency.com" value={scheduleForm.recipients} onChange={(e) => setScheduleForm({ ...scheduleForm, recipients: e.target.value })} className="mt-1 h-11" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-[11.5px] font-medium text-ink">
                Cadence
                <select value={scheduleForm.cadence} onChange={(e) => setScheduleForm({ ...scheduleForm, cadence: e.target.value as Report['period'] })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
              <label className="block text-[11.5px] font-medium text-ink">
                Send at
                <Input type="time" value={scheduleForm.sendAt} onChange={(e) => setScheduleForm({ ...scheduleForm, sendAt: e.target.value })} className="mt-1 h-11" />
              </label>
            </div>
            <Button className="w-full" onClick={() => void schedule()}>
              Schedule report
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
