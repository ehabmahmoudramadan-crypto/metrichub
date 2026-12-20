'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Copy, LayoutGrid, Plus, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useHub } from '@/lib/store';
import { PageHeader } from '@/components/page-header';
import { FilterBar } from '@/components/filters';
import { WidgetBody, WidgetFrame } from '@/components/widget';
import { EmptyState } from '@/components/empty';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { METRICS, type Widget, type WidgetKind } from '@/lib/types';
import { rangeFor, type RangeKey } from '@/lib/format';
import { cn } from '@/lib/utils';

function SortableWidget({ widget, children, editable, onRemove, onSpan }: { widget: Widget; children: React.ReactNode; editable: boolean; onRemove: () => void; onSpan: (span: number) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: widget.id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, gridColumn: `span ${widget.span}`, opacity: isDragging ? 0.7 : 1, zIndex: isDragging ? 20 : undefined }}
      className="min-w-0"
    >
      <WidgetFrame widget={widget} editable={editable} onRemove={onRemove} onSpan={onSpan} dragHandle={<span {...attributes} {...listeners} className="inline-flex cursor-grab"><span className="h-3.5 w-3.5 rounded-sm border border-current" /></span>}>
        {children}
      </WidgetFrame>
    </div>
  );
}

function BuilderInner() {
  const params = useSearchParams();
  const { state, org, loading, addWidget, updateWidget, removeWidget, reorderWidgets, saveLayout, applyLayout, updateDashboard, can } = useHub();
  const [range, setRange] = React.useState<RangeKey>('28d');
  const [compare, setCompare] = React.useState(true);
  const [addOpen, setAddOpen] = React.useState(false);
  const [layoutName, setLayoutName] = React.useState('');
  const [newWidget, setNewWidget] = React.useState<{ kind: WidgetKind; metric: string; title: string; span: number }>({ kind: 'line', metric: 'revenue', title: '', span: 6 });

  const dashboardId = params.get('d') ?? state.dashboards[0]?.id ?? '';
  const dashboard = state.dashboards.find((d) => d.id === dashboardId);
  const widgets = state.widgets.filter((w) => w.dashboardId === dashboardId).sort((a, b) => a.position - b.position);
  const facts = state.facts.filter((f) => !dashboard || f.workspaceId === dashboard.workspaceId);
  const { from, to } = rangeFor(range);
  const code = org?.currency ?? 'EGP';
  const editable = can('write');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = widgets.map((w) => w.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const next = [...ids];
    next.splice(newIndex, 0, next.splice(oldIndex, 1)[0]);
    void reorderWidgets(dashboardId, next);
  };

  const add = async () => {
    if (!dashboardId) return;
    const metricLabel = METRICS[newWidget.metric]?.label ?? newWidget.metric;
    await addWidget({
      dashboardId,
      kind: newWidget.kind,
      metric: newWidget.metric,
      title: newWidget.title.trim() || metricLabel,
      span: newWidget.span,
      compare: newWidget.kind !== 'kpi',
    });
    setNewWidget({ ...newWidget, title: '' });
    setAddOpen(false);
  };

  const save = async () => {
    if (!dashboardId || !layoutName.trim()) return;
    await saveLayout(dashboardId, layoutName.trim(), widgets.map((w) => ({ widgetId: w.id, span: w.span })));
    setLayoutName('');
    toast.success('Layout saved');
  };

  const shareLink = () => {
    if (!dashboard || typeof window === 'undefined') return '';
    return `${window.location.origin}${window.location.pathname.replace(/builder\/?$/, '')}share/?t=${dashboard.shareToken}`;
  };

  if (!state.dashboards.length) {
    return (
      <div>
        <PageHeader title="Dashboard Builder" description="Build a dashboard from widgets, then save more than one layout." />
        <EmptyState icon={LayoutGrid} title="No dashboard yet" body="Create a dashboard first, then add widgets here." action={<Button onClick={() => (window.location.href = '/dashboards/')}>Go to dashboards</Button>} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Dashboard Builder"
        description={dashboard ? `${dashboard.name} · ${state.workspaces.find((w) => w.id === dashboard.workspaceId)?.name ?? ''}` : 'Pick a dashboard'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={dashboardId}
              onChange={(e) => {
                window.history.replaceState(null, '', `?d=${e.target.value}`);
                window.location.reload();
              }}
              className="h-9 rounded-lg border border-[var(--border)] bg-surface px-2 text-[12px] font-medium text-ink"
              aria-label="Dashboard"
            >
              {state.dashboards.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {dashboard && (
              <button
                onClick={() => void updateDashboard(dashboard.id, { shareEnabled: !dashboard.shareEnabled })}
                className={cn('h-9 rounded-lg border px-2.5 text-[11.5px] font-medium', dashboard.shareEnabled ? 'border-primary bg-[var(--primary-soft)] text-primary' : 'border-[var(--border)] text-muted')}
              >
                {dashboard.shareEnabled ? 'Sharing on' : 'Share'}
              </button>
            )}
            {dashboard?.shareEnabled && (
              <button
                onClick={() => {
                  void navigator.clipboard?.writeText(shareLink());
                  toast.success('Read-only link copied');
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 text-[11.5px] font-medium text-ink hover:bg-[#F5F8FC] dark:hover:bg-[#1B2B42]"
              >
                <Copy className="h-3.5 w-3.5" /> Copy link
              </button>
            )}
            {editable && (
              <Dialog open={addOpen} onOpenChange={setAddOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4" /> Add widget
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add widget</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <label className="block text-[11.5px] font-medium text-ink">
                      Widget type
                      <select value={newWidget.kind} onChange={(e) => setNewWidget({ ...newWidget, kind: e.target.value as WidgetKind })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                        <option value="kpi">KPI card</option>
                        <option value="line">Line chart</option>
                        <option value="bar">Bar chart</option>
                        <option value="pie">Pie chart</option>
                        <option value="table">Table</option>
                      </select>
                    </label>
                    <label className="block text-[11.5px] font-medium text-ink">
                      Metric
                      <select value={newWidget.metric} onChange={(e) => setNewWidget({ ...newWidget, metric: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                        {Object.entries(METRICS).map(([key, m]) => (
                          <option key={key} value={key}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-[11.5px] font-medium text-ink">
                      Title
                      <Input value={newWidget.title} onChange={(e) => setNewWidget({ ...newWidget, title: e.target.value })} placeholder={METRICS[newWidget.metric]?.label} className="mt-1 h-11" />
                    </label>
                    <label className="block text-[11.5px] font-medium text-ink">
                      Width
                      <select value={newWidget.span} onChange={(e) => setNewWidget({ ...newWidget, span: Number(e.target.value) })} className="mt-1 h-11 w-full rounded-lg border border-[var(--border)] bg-surface px-2.5 text-[12.5px]">
                        <option value={3}>Quarter</option>
                        <option value={4}>Third</option>
                        <option value={6}>Half</option>
                        <option value={8}>Two thirds</option>
                        <option value={12}>Full width</option>
                      </select>
                    </label>
                    <Button className="w-full" onClick={() => void add()}>
                      Add to dashboard
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        }
      />

      <FilterBar range={range} onRange={setRange} compare={compare} onCompare={setCompare} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Saved layouts</span>
        {state.layouts.filter((l) => l.dashboardId === dashboardId).map((l) => (
          <button
            key={l.id}
            onClick={() => void applyLayout(l.id)}
            className={cn('rounded-lg border px-2.5 py-1 text-[11.5px] font-medium', l.isDefault ? 'border-primary bg-[var(--primary-soft)] text-primary' : 'border-[var(--border)] text-muted hover:text-ink')}
          >
            {l.name} · {l.order.length}
          </button>
        ))}
        {editable && (
          <div className="ml-auto flex items-center gap-1.5">
            <Input value={layoutName} onChange={(e) => setLayoutName(e.target.value)} placeholder="Layout name" className="h-8 w-[150px] text-[12px]" />
            <Button size="sm" variant="outline" onClick={() => void save()} disabled={!layoutName.trim()}>
              <Save className="h-3.5 w-3.5" /> Save layout
            </Button>
          </div>
        )}
      </div>

      {widgets.length === 0 ? (
        <EmptyState icon={LayoutGrid} title="This dashboard is empty" body="Add a KPI card or a chart, then drag the cards to order them." />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={widgets.map((w) => w.id)}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12">
              {widgets.map((w) => (
                <SortableWidget
                  key={w.id}
                  widget={w}
                  editable={editable}
                  onRemove={() => void removeWidget(w.id)}
                  onSpan={(span) => void updateWidget(w.id, { span })}
                >
                  <WidgetBody widget={w} facts={facts} from={from} to={to} currency={code} compare={compare} loading={loading} />
                </SortableWidget>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

export default function BuilderPage() {
  return (
    <React.Suspense fallback={<div className="mh-card p-6 text-[12.5px] text-muted">Loading the builder…</div>}>
      <BuilderInner />
    </React.Suspense>
  );
}
