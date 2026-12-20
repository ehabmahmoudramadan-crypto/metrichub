'use client';

import * as React from 'react';
import Link from 'next/link';
import { CalendarClock, Pause, Play, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { downloadReport } from '@/lib/report';
import { dateTime, relative } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function ScheduledReportsPage() {
  const { state, org, updateSchedule, runSchedule, removeSchedule, can } = useHub();
  const now = Date.now();

  const run = async (id: string, reportId: string) => {
    const report = state.reports.find((r) => r.id === reportId);
    if (!report) return;
    downloadReport(report, state.facts, state.workspaces, org?.currency ?? 'EGP', org?.whiteLabel ? org.name : 'MetricHub');
    await runSchedule(id);
    toast.success('Report generated and marked delivered');
  };

  const due = state.schedules.filter((s) => s.enabled && s.nextRunAt <= now);

  return (
    <div>
      <PageHeader
        title="Scheduled Reports"
        description="When a schedule comes due the app builds the PDF, records the delivery and moves the next run forward. Nothing is sent to a recipient address without a delivery step."
        actions={
          <Link href="/reports/" className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-surface px-3 text-[12.5px] font-medium text-ink hover:bg-[#F5F8FC] dark:hover:bg-[#1B2B42]">
            <CalendarClock className="h-3.5 w-3.5" /> Create from Reports
          </Link>
        }
      />

      {due.length > 0 && (
        <div className="mb-4 rounded-xl border border-[var(--warning)]/40 bg-warning-soft px-4 py-3">
          <p className="text-[12.5px] font-semibold text-ink">{due.length} schedule{due.length > 1 ? 's are' : ' is'} due now</p>
          <p className="text-[11.5px] text-muted">Generate the report to record the delivery and set the next run.</p>
        </div>
      )}

      <div className="mh-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-[10.5px] uppercase tracking-[0.05em] text-muted">
              <th className="px-4 py-2.5 font-medium">Report</th>
              <th className="px-4 py-2.5 font-medium">Recipients</th>
              <th className="px-4 py-2.5 font-medium">Cadence</th>
              <th className="px-4 py-2.5 font-medium">Next run</th>
              <th className="px-4 py-2.5 font-medium">Last delivery</th>
              <th className="px-4 py-2.5 text-right font-medium">Status</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {state.schedules.map((s) => {
              const report = state.reports.find((r) => r.id === s.reportId);
              const isDue = s.enabled && s.nextRunAt <= now;
              return (
                <tr key={s.id} className="h-[58px] border-b border-[var(--border)] last:border-0 hover:bg-[#F8FAFD] dark:hover:bg-[#1B2B42]">
                  <td className="px-4">
                    <p className="text-[12.5px] font-medium text-ink">{report?.name ?? 'Deleted report'}</p>
                    <p className="text-[11px] text-muted">{state.workspaces.find((w) => w.id === report?.workspaceId)?.name}</p>
                  </td>
                  <td className="px-4 text-[11.5px] text-muted">{s.recipients.join(', ') || '—'}</td>
                  <td className="px-4 text-[12px] capitalize text-ink">
                    {s.cadence} · {s.sendAt}
                  </td>
                  <td className="px-4 text-[12px] text-muted">{isDue ? 'Due now' : dateTime(s.nextRunAt)}</td>
                  <td className="px-4 text-[12px] text-muted">
                    {s.lastRunAt ? `${relative(s.lastRunAt)} · ${s.deliveries} total` : 'never'}
                  </td>
                  <td className="px-4 text-right">
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[10.5px] font-medium',
                        !s.enabled && 'bg-[var(--primary-soft)] text-muted',
                        s.enabled && isDue && 'bg-warning-soft text-warning',
                        s.enabled && !isDue && 'bg-positive-soft text-positive',
                      )}
                    >
                      {!s.enabled ? 'Paused' : isDue ? 'Due' : 'Scheduled'}
                    </span>
                  </td>
                  <td className="px-4">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="sm" variant="outline" onClick={() => void run(s.id, s.reportId)} disabled={!report}>
                        <Send className="h-3.5 w-3.5" /> Generate
                      </Button>
                      {can('manage') && (
                        <>
                          <button
                            onClick={() => void updateSchedule(s.id, { enabled: !s.enabled })}
                            className="rounded-md p-1.5 text-muted hover:bg-[var(--primary-soft)] hover:text-primary"
                            aria-label={s.enabled ? 'Pause' : 'Resume'}
                            title={s.enabled ? 'Pause' : 'Resume'}
                          >
                            {s.enabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          </button>
                          <button onClick={() => void removeSchedule(s.id)} className="rounded-md p-1.5 text-muted hover:bg-danger-soft hover:text-danger" aria-label="Delete schedule">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {state.schedules.length === 0 && (
          <div className="px-4 py-10 text-center">
            <p className="text-[13px] font-medium text-ink">No scheduled reports</p>
            <p className="mt-1 text-[12px] text-muted">Open Reports and choose Schedule on any report.</p>
          </div>
        )}
      </div>

      <section className="mh-card mt-4 p-4">
        <h2 className="text-[13.5px] font-semibold text-ink">Delivery record</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-muted">
          Every generated report is written to the delivery log with its recipients, cadence and timestamp, so a client asking “did I get last week’s report?” has an answer.
          Delivery is triggered when the schedule is due; a report is never marked sent unless the PDF was actually built.
        </p>
      </section>
    </div>
  );
}
