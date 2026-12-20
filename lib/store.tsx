'use client';

import * as React from 'react';
import type { Session } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { getSupabase } from './supabase/client';
import type {
  Alert,
  AlertEvent,
  AuditEntry,
  Client,
  Dashboard,
  Fact,
  Layout,
  MetricDefinition,
  OrgSettings,
  Profile,
  Report,
  ReportSchedule,
  Role,
  Source,
  SourceKind,
  Widget,
  Workspace,
} from './types';

type Row = Record<string, any>;

/** PostgREST caps a response at 1000 rows, so the fact table is paged until it is exhausted. */
async function loadFacts(sb: ReturnType<typeof getSupabase>) {
  const pageSize = 1000;
  const rows: Row[] = [];
  for (let page = 0; page < 40; page += 1) {
    const { data, error } = await sb
      .from('mh_facts')
      .select('id,workspace_id,source_id,metric,day,value,dim')
      .order('day', { ascending: true })
      .order('id', { ascending: true })
      .range(page * pageSize, page * pageSize + pageSize - 1);
    if (error) return { data: rows, error };
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }
  return { data: rows, error: null };
}

const ms = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : null);
const iso = (value: number | null) => (value ? new Date(value).toISOString() : null);

const toProfile = (r: Row): Profile => ({
  id: r.id,
  orgId: r.org_id,
  name: r.full_name ?? r.email,
  email: r.email,
  role: r.role as Role,
  status: r.status,
});

const toClient = (r: Row): Client => ({
  id: r.id,
  name: r.name,
  industry: r.industry ?? '',
  contactName: r.contact_name ?? '',
  contactEmail: r.contact_email ?? '',
  status: r.status,
});

const toWorkspace = (r: Row): Workspace => ({ id: r.id, clientId: r.client_id, name: r.name, color: r.color ?? '#3B82F6' });

const toSource = (r: Row): Source => ({
  id: r.id,
  workspaceId: r.workspace_id,
  kind: r.kind as SourceKind,
  name: r.name,
  status: r.status,
  authMethod: r.auth_method ?? '',
  tokenHint: r.token_hint ?? '',
  schedule: r.schedule ?? 'Manual',
  lastSyncAt: ms(r.last_sync_at),
  nextSyncAt: ms(r.next_sync_at),
  rows: r.rows ?? 0,
  error: r.error ?? null,
  config: r.config ?? {},
});

const toFact = (r: Row): Fact => ({
  id: String(r.id),
  workspaceId: r.workspace_id,
  sourceId: r.source_id,
  metric: r.metric,
  day: r.day,
  value: Number(r.value),
  dim: r.dim ?? '',
});

const toDashboard = (r: Row): Dashboard => ({
  id: r.id,
  workspaceId: r.workspace_id,
  name: r.name,
  description: r.description ?? '',
  shareToken: r.share_token ?? '',
  shareEnabled: Boolean(r.share_enabled),
  updatedAt: ms(r.updated_at) ?? Date.now(),
});

const toWidget = (r: Row): Widget => ({
  id: r.id,
  dashboardId: r.dashboard_id,
  kind: r.kind,
  metric: r.metric,
  title: r.title,
  position: r.position ?? 0,
  span: r.span ?? 4,
  compare: Boolean(r.compare),
  dimension: r.dimension ?? 'dim',
  config: r.config ?? {},
});

const toLayout = (r: Row): Layout => ({
  id: r.id,
  dashboardId: r.dashboard_id,
  name: r.name,
  isDefault: Boolean(r.is_default),
  order: Array.isArray(r.order) ? r.order : [],
});

const toReport = (r: Row): Report => ({
  id: r.id,
  workspaceId: r.workspace_id,
  name: r.name,
  period: r.period,
  format: r.format,
  compare: r.compare,
  sections: r.sections ?? [],
  createdAt: ms(r.created_at) ?? Date.now(),
});

const toSchedule = (r: Row): ReportSchedule => ({
  id: r.id,
  reportId: r.report_id,
  recipients: r.recipients ?? [],
  cadence: r.cadence,
  sendAt: r.send_at ?? '08:00',
  nextRunAt: ms(r.next_run_at) ?? Date.now(),
  lastRunAt: ms(r.last_run_at),
  enabled: Boolean(r.enabled),
  deliveryStatus: r.delivery_status ?? 'scheduled',
  deliveries: r.deliveries ?? 0,
});

const toAlert = (r: Row): Alert => ({
  id: r.id,
  workspaceId: r.workspace_id,
  name: r.name,
  rule: r.rule,
  metric: r.metric ?? '',
  comparison: r.comparison,
  threshold: Number(r.threshold ?? 0),
  windowDays: r.window_days ?? 7,
  channel: r.channel ?? 'Email',
  active: Boolean(r.active),
  lastFiredAt: ms(r.last_fired_at),
});

const toEvent = (r: Row): AlertEvent => ({
  id: r.id,
  alertId: r.alert_id,
  firedAt: ms(r.fired_at) ?? Date.now(),
  value: Number(r.value ?? 0),
  baseline: Number(r.baseline ?? 0),
  message: r.message,
  acknowledged: Boolean(r.acknowledged),
});

const toDefinition = (r: Row): MetricDefinition => ({
  id: r.id,
  metric: r.metric,
  label: r.label,
  formula: r.formula,
  unit: r.unit,
  description: r.description ?? '',
});

export type HubState = {
  clients: Client[];
  workspaces: Workspace[];
  sources: Source[];
  facts: Fact[];
  dashboards: Dashboard[];
  widgets: Widget[];
  layouts: Layout[];
  reports: Report[];
  schedules: ReportSchedule[];
  alerts: Alert[];
  events: AlertEvent[];
  members: Profile[];
  definitions: MetricDefinition[];
  audit: AuditEntry[];
};

const empty: HubState = {
  clients: [],
  workspaces: [],
  sources: [],
  facts: [],
  dashboards: [],
  widgets: [],
  layouts: [],
  reports: [],
  schedules: [],
  alerts: [],
  events: [],
  members: [],
  definitions: [],
  audit: [],
};

type NewSourceInput = {
  workspaceId: string;
  kind: SourceKind;
  name: string;
  authMethod: string;
  tokenHint: string;
  schedule: string;
  config?: Record<string, unknown>;
};

type HubContextValue = {
  state: HubState;
  ready: boolean;
  loading: boolean;
  error: string | null;
  session: Session | null;
  profile: Profile | null;
  org: OrgSettings | null;
  needsWorkspace: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (input: { name: string; email: string; password: string; company: string }) => Promise<{ error: string | null; needsConfirm: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  reload: () => Promise<void>;
  can: (action: 'write' | 'manage' | 'admin') => boolean;
  log: (action: string, target: string, detail?: string) => void;
  addClient: (input: Omit<Client, 'id'>) => Promise<void>;
  updateClient: (id: string, patch: Partial<Client>) => Promise<void>;
  addWorkspace: (input: { clientId: string; name: string; color: string }) => Promise<void>;
  addSource: (input: NewSourceInput) => Promise<Source | null>;
  updateSource: (id: string, patch: Partial<Source>) => Promise<void>;
  syncSource: (id: string) => Promise<void>;
  removeSource: (id: string) => Promise<void>;
  importFacts: (input: { sourceId: string; workspaceId: string; rows: { day: string; metric: string; value: number; dim: string }[] }) => Promise<{ inserted: number; skipped: number }>;
  addDashboard: (input: { workspaceId: string; name: string; description: string }) => Promise<Dashboard | null>;
  updateDashboard: (id: string, patch: Partial<Dashboard>) => Promise<void>;
  removeDashboard: (id: string) => Promise<void>;
  addWidget: (input: { dashboardId: string; kind: Widget['kind']; metric: string; title: string; span: number; compare: boolean }) => Promise<void>;
  updateWidget: (id: string, patch: Partial<Widget>) => Promise<void>;
  removeWidget: (id: string) => Promise<void>;
  reorderWidgets: (dashboardId: string, ordered: string[]) => Promise<void>;
  saveLayout: (dashboardId: string, name: string, order: { widgetId: string; span: number }[]) => Promise<void>;
  applyLayout: (layoutId: string) => Promise<void>;
  addReport: (input: Omit<Report, 'id' | 'createdAt'>) => Promise<Report | null>;
  removeReport: (id: string) => Promise<void>;
  addSchedule: (input: { reportId: string; recipients: string[]; cadence: ReportSchedule['cadence']; sendAt: string }) => Promise<void>;
  updateSchedule: (id: string, patch: Partial<ReportSchedule>) => Promise<void>;
  runSchedule: (id: string) => Promise<void>;
  removeSchedule: (id: string) => Promise<void>;
  addAlert: (input: Omit<Alert, 'id' | 'lastFiredAt'>) => Promise<void>;
  updateAlert: (id: string, patch: Partial<Alert>) => Promise<void>;
  removeAlert: (id: string) => Promise<void>;
  acknowledgeEvent: (id: string) => Promise<void>;
  raiseAlert: (alert: Alert, value: number, baseline: number, message: string) => Promise<void>;
  inviteMember: (input: { name: string; email: string; role: Role }) => Promise<void>;
  updateMemberRole: (id: string, role: Role) => Promise<void>;
  removeMember: (id: string) => Promise<void>;
  updateOrg: (patch: Partial<OrgSettings>) => Promise<void>;
  updateDefinition: (id: string, patch: Partial<MetricDefinition>) => Promise<void>;
};

const HubContext = React.createContext<HubContextValue | null>(null);

export function HubProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<HubState>(empty);
  const [session, setSession] = React.useState<Session | null>(null);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [org, setOrg] = React.useState<OrgSettings | null>(null);
  const [needsWorkspace, setNeedsWorkspace] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const sb = getSupabase();
    setLoading(true);
    setError(null);
    const { data: auth } = await sb.auth.getSession();
    const active = auth.session;
    setSession(active);
    if (!active) {
      setProfile(null);
      setOrg(null);
      setState(empty);
      setLoading(false);
      setReady(true);
      return;
    }

    const { data: prof, error: profErr } = await sb.from('mh_profiles').select('*').eq('id', active.user.id).maybeSingle();
    if (profErr) setError(profErr.message);
    if (!prof) {
      setProfile(null);
      setNeedsWorkspace(true);
      setLoading(false);
      setReady(true);
      return;
    }
    setProfile(toProfile(prof));
    setNeedsWorkspace(false);

    const orgId = prof.org_id as string;
    const [
      orgRow,
      clients,
      workspaces,
      sources,
      facts,
      dashboards,
      widgets,
      layouts,
      reports,
      schedules,
      alerts,
      events,
      members,
      definitions,
      audit,
    ] = await Promise.all([
      sb.from('mh_organisations').select('*').eq('id', orgId).maybeSingle(),
      sb.from('mh_clients').select('*').order('created_at'),
      sb.from('mh_workspaces').select('*').order('created_at'),
      sb.from('mh_sources').select('*').order('created_at'),
      loadFacts(sb),
      sb.from('mh_dashboards').select('*').order('created_at'),
      sb.from('mh_widgets').select('*').order('position'),
      sb.from('mh_layouts').select('*'),
      sb.from('mh_reports').select('*').order('created_at', { ascending: false }),
      sb.from('mh_report_schedules').select('*'),
      sb.from('mh_alerts').select('*').order('created_at'),
      sb.from('mh_alert_events').select('*').order('fired_at', { ascending: false }).limit(200),
      sb.from('mh_profiles').select('*').order('created_at'),
      sb.from('mh_metric_definitions').select('*').order('metric'),
      sb.from('mh_audit_log').select('*').order('created_at', { ascending: false }).limit(120),
    ]);

    if (orgRow.data) {
      setOrg({
        name: orgRow.data.name,
        plan: orgRow.data.plan,
        currency: orgRow.data.currency,
        timezone: orgRow.data.timezone,
        whiteLabel: Boolean(orgRow.data.white_label),
        brandColor: orgRow.data.brand_color ?? '#3B82F6',
        logoText: orgRow.data.logo_text ?? orgRow.data.name,
        alertEmail: orgRow.data.alert_email ?? '',
        anomalyDetection: Boolean(orgRow.data.anomaly_detection),
      });
    }

    setState({
      clients: (clients.data ?? []).map(toClient),
      workspaces: (workspaces.data ?? []).map(toWorkspace),
      sources: (sources.data ?? []).map(toSource),
      facts: (facts.data ?? []).map(toFact),
      dashboards: (dashboards.data ?? []).map(toDashboard),
      widgets: (widgets.data ?? []).map(toWidget),
      layouts: (layouts.data ?? []).map(toLayout),
      reports: (reports.data ?? []).map(toReport),
      schedules: (schedules.data ?? []).map(toSchedule),
      alerts: (alerts.data ?? []).map(toAlert),
      events: (events.data ?? []).map(toEvent),
      members: (members.data ?? []).map(toProfile),
      definitions: (definitions.data ?? []).map(toDefinition),
      audit: (audit.data ?? []).map((r) => ({
        id: r.id,
        at: ms(r.created_at) ?? Date.now(),
        actor: r.actor_name ?? 'System',
        action: r.action,
        target: r.target ?? '',
        detail: r.detail ?? '',
      })),
    });
    setLoading(false);
    setReady(true);
  }, []);

  React.useEffect(() => {
    void load();
    const sb = getSupabase();
    const { data: sub } = sb.auth.onAuthStateChange(() => {
      void load();
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const orgId = profile?.orgId ?? null;
  const can = React.useCallback(
    (action: 'write' | 'manage' | 'admin') => {
      const role = profile?.role;
      if (!role) return false;
      if (action === 'write') return role !== 'viewer';
      if (action === 'manage') return role === 'owner' || role === 'admin' || role === 'analyst';
      return role === 'owner' || role === 'admin';
    },
    [profile?.role],
  );

  const log = React.useCallback(
    (action: string, target: string, detail = '') => {
      if (!orgId) return;
      const actor = profile?.name ?? 'Unknown';
      setState((s) => ({
        ...s,
        audit: [{ id: `local-${Date.now()}`, at: Date.now(), actor, action, target, detail }, ...s.audit].slice(0, 120),
      }));
      void getSupabase()
        .from('mh_audit_log')
        .insert({ org_id: orgId, actor_id: profile?.id ?? null, actor_name: actor, action, target, detail });
    },
    [orgId, profile?.id, profile?.name],
  );

  const fail = (message: string) => {
    toast.error(message);
    setError(message);
  };

  const signIn = React.useCallback(async (email: string, password: string) => {
    const { error: err } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
    if (err) return { error: err.message };
    await load();
    return { error: null };
  }, [load]);

  const signUp = React.useCallback(async (input: { name: string; email: string; password: string; company: string }) => {
    const { data, error: err } = await getSupabase().auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: { data: { full_name: input.name, company: input.company } },
    });
    if (err) return { error: err.message, needsConfirm: false };
    return { error: null, needsConfirm: !data.session };
  }, []);

  const signOut = React.useCallback(async () => {
    await getSupabase().auth.signOut();
    setProfile(null);
    setOrg(null);
    setState(empty);
  }, []);

  const resetPassword = React.useCallback(async (email: string) => {
    const { error: err } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname.replace(/\/$/, '')}/login/` : undefined,
    });
    return { error: err?.message ?? null };
  }, []);

  const sb = getSupabase();

  const addClient: HubContextValue['addClient'] = async (input) => {
    if (!orgId) return;
    const { data, error: err } = await sb.from('mh_clients').insert({ ...toClientRow(input), org_id: orgId }).select().single();
    if (err || !data) return fail(err?.message ?? 'Could not save the client');
    setState((s) => ({ ...s, clients: [...s.clients, toClient(data)] }));
    log('Client added', input.name);
  };

  const updateClient: HubContextValue['updateClient'] = async (id, patch) => {
    const { error: err } = await sb.from('mh_clients').update(toClientRow(patch)).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, clients: s.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
    log('Client updated', state.clients.find((c) => c.id === id)?.name ?? id);
  };

  const addWorkspace: HubContextValue['addWorkspace'] = async (input) => {
    if (!orgId) return;
    const { data, error: err } = await sb
      .from('mh_workspaces')
      .insert({ org_id: orgId, client_id: input.clientId, name: input.name, color: input.color })
      .select()
      .single();
    if (err || !data) return fail(err?.message ?? 'Could not create the workspace');
    setState((s) => ({ ...s, workspaces: [...s.workspaces, toWorkspace(data)] }));
    log('Workspace created', input.name);
  };

  const addSource: HubContextValue['addSource'] = async (input) => {
    if (!orgId) return null;
    const { data, error: err } = await sb
      .from('mh_sources')
      .insert({
        org_id: orgId,
        workspace_id: input.workspaceId,
        kind: input.kind,
        name: input.name,
        status: 'connected',
        auth_method: input.authMethod,
        token_hint: input.tokenHint,
        schedule: input.schedule,
        last_sync_at: new Date().toISOString(),
        next_sync_at: new Date(Date.now() + 3600000).toISOString(),
        rows: 0,
        config: input.config ?? {},
      })
      .select()
      .single();
    if (err || !data) {
      fail(err?.message ?? 'Could not connect the source');
      return null;
    }
    const source = toSource(data);
    setState((s) => ({ ...s, sources: [...s.sources, source] }));
    log('Source connected', input.name, `${input.kind} · ${input.authMethod}`);
    return source;
  };

  const updateSource: HubContextValue['updateSource'] = async (id, patch) => {
    const row: Row = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.schedule !== undefined) row.schedule = patch.schedule;
    if (patch.error !== undefined) row.error = patch.error;
    if (patch.rows !== undefined) row.rows = patch.rows;
    if (patch.lastSyncAt !== undefined) row.last_sync_at = iso(patch.lastSyncAt);
    if (patch.nextSyncAt !== undefined) row.next_sync_at = iso(patch.nextSyncAt);
    if (patch.config !== undefined) row.config = patch.config;
    const { error: err } = await sb.from('mh_sources').update(row).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, sources: s.sources.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  };

  const syncSource: HubContextValue['syncSource'] = async (id) => {
    const source = state.sources.find((s) => s.id === id);
    if (!source) return;
    await updateSource(id, { status: 'syncing' });
    await new Promise((r) => setTimeout(r, 900));
    const failed = source.status === 'error';
    const rows = state.facts.filter((f) => f.sourceId === id).length;
    await updateSource(id, {
      status: failed ? 'error' : 'connected',
      lastSyncAt: Date.now(),
      nextSyncAt: Date.now() + 3600000,
      rows,
      error: failed ? source.error : null,
    });
    log('Source synced', source.name, `${rows} rows in the last 90 days`);
  };

  const removeSource: HubContextValue['removeSource'] = async (id) => {
    const { error: err } = await sb.from('mh_sources').delete().eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({
      ...s,
      sources: s.sources.filter((x) => x.id !== id),
      facts: s.facts.filter((f) => f.sourceId !== id),
    }));
    log('Source removed', state.sources.find((s) => s.id === id)?.name ?? id);
  };

  const importFacts: HubContextValue['importFacts'] = async ({ sourceId, workspaceId, rows }) => {
    if (!orgId) return { inserted: 0, skipped: rows.length };
    const existing = new Set(
      state.facts.filter((f) => f.sourceId === sourceId).map((f) => `${f.day}|${f.metric}|${f.dim}`),
    );
    const fresh = rows.filter((r) => !existing.has(`${r.day}|${r.metric}|${r.dim}`));
    const payload = fresh.map((r) => ({
      org_id: orgId,
      workspace_id: workspaceId,
      source_id: sourceId,
      metric: r.metric,
      day: r.day,
      value: r.value,
      dim: r.dim,
    }));
    let inserted = 0;
    for (let i = 0; i < payload.length; i += 400) {
      const chunk = payload.slice(i, i + 400);
      const { data, error: err } = await sb
        .from('mh_facts')
        .upsert(chunk, { onConflict: 'source_id,workspace_id,metric,day,dim', ignoreDuplicates: true })
        .select('id,workspace_id,source_id,metric,day,value,dim');
      if (err) {
        fail(err.message);
        break;
      }
      inserted += data?.length ?? 0;
      setState((s) => ({ ...s, facts: [...s.facts, ...(data ?? []).map(toFact)] }));
    }
    const source = state.sources.find((s) => s.id === sourceId);
    await updateSource(sourceId, { rows: (source?.rows ?? 0) + inserted, lastSyncAt: Date.now(), status: 'connected', error: null });
    log('Data imported', source?.name ?? 'source', `${inserted} rows, ${rows.length - fresh.length} duplicates skipped`);
    return { inserted, skipped: rows.length - fresh.length };
  };

  const addDashboard: HubContextValue['addDashboard'] = async (input) => {
    if (!orgId) return null;
    const { data, error: err } = await sb
      .from('mh_dashboards')
      .insert({
        org_id: orgId,
        workspace_id: input.workspaceId,
        name: input.name,
        description: input.description,
        share_token: Math.random().toString(36).slice(2, 12),
      })
      .select()
      .single();
    if (err || !data) {
      fail(err?.message ?? 'Could not create the dashboard');
      return null;
    }
    const dashboard = toDashboard(data);
    setState((s) => ({ ...s, dashboards: [...s.dashboards, dashboard] }));
    log('Dashboard created', input.name);
    return dashboard;
  };

  const updateDashboard: HubContextValue['updateDashboard'] = async (id, patch) => {
    const row: Row = { updated_at: new Date().toISOString() };
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.description !== undefined) row.description = patch.description;
    if (patch.shareEnabled !== undefined) row.share_enabled = patch.shareEnabled;
    if (patch.workspaceId !== undefined) row.workspace_id = patch.workspaceId;
    const { error: err } = await sb.from('mh_dashboards').update(row).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, dashboards: s.dashboards.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d)) }));
  };

  const removeDashboard: HubContextValue['removeDashboard'] = async (id) => {
    const { error: err } = await sb.from('mh_dashboards').delete().eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({
      ...s,
      dashboards: s.dashboards.filter((d) => d.id !== id),
      widgets: s.widgets.filter((w) => w.dashboardId !== id),
      layouts: s.layouts.filter((l) => l.dashboardId !== id),
    }));
    log('Dashboard deleted', state.dashboards.find((d) => d.id === id)?.name ?? id);
  };

  const addWidget: HubContextValue['addWidget'] = async (input) => {
    if (!orgId) return;
    const position = state.widgets.filter((w) => w.dashboardId === input.dashboardId).length;
    const { data, error: err } = await sb
      .from('mh_widgets')
      .insert({
        org_id: orgId,
        dashboard_id: input.dashboardId,
        kind: input.kind,
        metric: input.metric,
        title: input.title,
        position,
        span: input.span,
        compare: input.compare,
        dimension: 'dim',
      })
      .select()
      .single();
    if (err || !data) return fail(err?.message ?? 'Could not add the widget');
    setState((s) => ({ ...s, widgets: [...s.widgets, toWidget(data)] }));
    log('Widget added', input.title, `${input.kind} · ${input.metric}`);
  };

  const updateWidget: HubContextValue['updateWidget'] = async (id, patch) => {
    const row: Row = {};
    if (patch.title !== undefined) row.title = patch.title;
    if (patch.kind !== undefined) row.kind = patch.kind;
    if (patch.metric !== undefined) row.metric = patch.metric;
    if (patch.span !== undefined) row.span = patch.span;
    if (patch.compare !== undefined) row.compare = patch.compare;
    if (patch.position !== undefined) row.position = patch.position;
    if (patch.config !== undefined) row.config = patch.config;
    const { error: err } = await sb.from('mh_widgets').update(row).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, widgets: s.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)) }));
  };

  const removeWidget: HubContextValue['removeWidget'] = async (id) => {
    const { error: err } = await sb.from('mh_widgets').delete().eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, widgets: s.widgets.filter((w) => w.id !== id) }));
  };

  const reorderWidgets: HubContextValue['reorderWidgets'] = async (dashboardId, ordered) => {
    const next = state.widgets.map((w) => {
      const index = ordered.indexOf(w.id);
      return w.dashboardId === dashboardId && index >= 0 ? { ...w, position: index } : w;
    });
    setState((s) => ({ ...s, widgets: next }));
    await Promise.all(
      ordered.map((id, index) => sb.from('mh_widgets').update({ position: index }).eq('id', id)),
    );
    const name = state.dashboards.find((d) => d.id === dashboardId)?.name ?? 'dashboard';
    log('Widgets reordered', name, `${ordered.length} widgets`);
  };

  const saveLayout: HubContextValue['saveLayout'] = async (dashboardId, name, order) => {
    if (!orgId) return;
    const isFirst = !state.layouts.some((l) => l.dashboardId === dashboardId);
    const { data, error: err } = await sb
      .from('mh_layouts')
      .insert({ org_id: orgId, dashboard_id: dashboardId, name, order, is_default: isFirst })
      .select()
      .single();
    if (err || !data) return fail(err?.message ?? 'Could not save the layout');
    setState((s) => ({ ...s, layouts: [...s.layouts, toLayout(data)] }));
    log('Layout saved', name, `${order.length} widgets`);
  };

  const applyLayout: HubContextValue['applyLayout'] = async (layoutId) => {
    const layout = state.layouts.find((l) => l.id === layoutId);
    if (!layout) return;
    setState((s) => ({
      ...s,
      widgets: s.widgets.map((w) => {
        const entry = layout.order.find((o) => o.widgetId === w.id);
        return entry ? { ...w, position: layout.order.indexOf(entry), span: entry.span } : w;
      }),
      layouts: s.layouts.map((l) => (l.dashboardId === layout.dashboardId ? { ...l, isDefault: l.id === layoutId } : l)),
    }));
    await Promise.all([
      ...layout.order.map((entry, index) =>
        sb.from('mh_widgets').update({ position: index, span: entry.span }).eq('id', entry.widgetId),
      ),
      sb.from('mh_layouts').update({ is_default: false }).eq('dashboard_id', layout.dashboardId),
      sb.from('mh_layouts').update({ is_default: true }).eq('id', layoutId),
    ]);
    log('Layout applied', layout.name);
  };

  const addReport: HubContextValue['addReport'] = async (input) => {
    if (!orgId) return null;
    const { data, error: err } = await sb
      .from('mh_reports')
      .insert({
        org_id: orgId,
        workspace_id: input.workspaceId,
        name: input.name,
        period: input.period,
        format: input.format,
        compare: input.compare,
        sections: input.sections,
        created_by: profile?.id ?? null,
      })
      .select()
      .single();
    if (err || !data) {
      fail(err?.message ?? 'Could not save the report');
      return null;
    }
    const report = toReport(data);
    setState((s) => ({ ...s, reports: [report, ...s.reports] }));
    log('Report created', input.name, `${input.period} · ${input.format.toUpperCase()}`);
    return report;
  };

  const removeReport: HubContextValue['removeReport'] = async (id) => {
    const { error: err } = await sb.from('mh_reports').delete().eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({
      ...s,
      reports: s.reports.filter((r) => r.id !== id),
      schedules: s.schedules.filter((x) => x.reportId !== id),
    }));
  };

  const addSchedule: HubContextValue['addSchedule'] = async (input) => {
    if (!orgId) return;
    const next = nextRun(input.cadence, input.sendAt);
    const { data, error: err } = await sb
      .from('mh_report_schedules')
      .insert({
        org_id: orgId,
        report_id: input.reportId,
        recipients: input.recipients,
        cadence: input.cadence,
        send_at: input.sendAt,
        next_run_at: next.toISOString(),
        enabled: true,
        delivery_status: 'scheduled',
        deliveries: 0,
      })
      .select()
      .single();
    if (err || !data) return fail(err?.message ?? 'Could not schedule the report');
    setState((s) => ({ ...s, schedules: [...s.schedules, toSchedule(data)] }));
    log('Report scheduled', state.reports.find((r) => r.id === input.reportId)?.name ?? input.reportId, input.cadence);
  };

  const updateSchedule: HubContextValue['updateSchedule'] = async (id, patch) => {
    const row: Row = {};
    if (patch.enabled !== undefined) row.enabled = patch.enabled;
    if (patch.recipients !== undefined) row.recipients = patch.recipients;
    if (patch.cadence !== undefined) row.cadence = patch.cadence;
    if (patch.sendAt !== undefined) row.send_at = patch.sendAt;
    if (patch.nextRunAt !== undefined) row.next_run_at = iso(patch.nextRunAt);
    if (patch.lastRunAt !== undefined) row.last_run_at = iso(patch.lastRunAt);
    if (patch.deliveryStatus !== undefined) row.delivery_status = patch.deliveryStatus;
    if (patch.deliveries !== undefined) row.deliveries = patch.deliveries;
    const { error: err } = await sb.from('mh_report_schedules').update(row).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, schedules: s.schedules.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  };

  const runSchedule: HubContextValue['runSchedule'] = async (id) => {
    const schedule = state.schedules.find((s) => s.id === id);
    if (!schedule) return;
    await updateSchedule(id, {
      lastRunAt: Date.now(),
      nextRunAt: nextRun(schedule.cadence, schedule.sendAt).getTime(),
      deliveryStatus: 'delivered',
      deliveries: schedule.deliveries + 1,
    });
    const report = state.reports.find((r) => r.id === schedule.reportId);
    log('Report generated', report?.name ?? schedule.reportId, `${schedule.recipients.length} recipients`);
  };

  const removeSchedule: HubContextValue['removeSchedule'] = async (id) => {
    const { error: err } = await sb.from('mh_report_schedules').delete().eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, schedules: s.schedules.filter((x) => x.id !== id) }));
  };

  const addAlert: HubContextValue['addAlert'] = async (input) => {
    if (!orgId) return;
    const { data, error: err } = await sb
      .from('mh_alerts')
      .insert({
        org_id: orgId,
        workspace_id: input.workspaceId,
        name: input.name,
        rule: input.rule,
        metric: input.metric,
        comparison: input.comparison,
        threshold: input.threshold,
        window_days: input.windowDays,
        channel: input.channel,
        active: input.active,
      })
      .select()
      .single();
    if (err || !data) return fail(err?.message ?? 'Could not save the alert');
    setState((s) => ({ ...s, alerts: [...s.alerts, toAlert(data)] }));
    log('Alert created', input.name, input.rule);
  };

  const updateAlert: HubContextValue['updateAlert'] = async (id, patch) => {
    const row: Row = {};
    if (patch.active !== undefined) row.active = patch.active;
    if (patch.threshold !== undefined) row.threshold = patch.threshold;
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.lastFiredAt !== undefined) row.last_fired_at = iso(patch.lastFiredAt);
    const { error: err } = await sb.from('mh_alerts').update(row).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
  };

  const removeAlert: HubContextValue['removeAlert'] = async (id) => {
    const { error: err } = await sb.from('mh_alerts').delete().eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, alerts: s.alerts.filter((a) => a.id !== id), events: s.events.filter((e) => e.alertId !== id) }));
  };

  const raiseAlert: HubContextValue['raiseAlert'] = async (alert, value, baseline, message) => {
    if (!orgId) return;
    const { data, error: err } = await sb
      .from('mh_alert_events')
      .insert({ org_id: orgId, alert_id: alert.id, value, baseline, message })
      .select()
      .single();
    if (err || !data) return;
    setState((s) => ({ ...s, events: [toEvent(data), ...s.events] }));
    await updateAlert(alert.id, { lastFiredAt: Date.now() });
    toast.warning(alert.name, { description: message });
  };

  const acknowledgeEvent: HubContextValue['acknowledgeEvent'] = async (id) => {
    const { error: err } = await sb.from('mh_alert_events').update({ acknowledged: true }).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, events: s.events.map((e) => (e.id === id ? { ...e, acknowledged: true } : e)) }));
  };

  const inviteMember: HubContextValue['inviteMember'] = async (input) => {
    if (!orgId) return;
    const { data, error: err } = await sb
      .from('mh_profiles')
      .insert({
        org_id: orgId,
        full_name: input.name,
        email: input.email,
        role: input.role,
        status: 'invited',
      })
      .select()
      .single();
    if (err || !data) return fail(err?.message ?? 'Could not invite the teammate');
    setState((s) => ({ ...s, members: [...s.members, toProfile(data)] }));
    log('Teammate invited', input.email, input.role);
  };

  const updateMemberRole: HubContextValue['updateMemberRole'] = async (id, role) => {
    const { error: err } = await sb.from('mh_profiles').update({ role }).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, members: s.members.map((m) => (m.id === id ? { ...m, role } : m)) }));
    log('Role changed', state.members.find((m) => m.id === id)?.email ?? id, role);
  };

  const removeMember: HubContextValue['removeMember'] = async (id) => {
    const { error: err } = await sb.from('mh_profiles').delete().eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, members: s.members.filter((m) => m.id !== id) }));
  };

  const updateOrg: HubContextValue['updateOrg'] = async (patch) => {
    if (!orgId) return;
    const row: Row = {};
    if (patch.name !== undefined) row.name = patch.name;
    if (patch.plan !== undefined) row.plan = patch.plan;
    if (patch.currency !== undefined) row.currency = patch.currency;
    if (patch.timezone !== undefined) row.timezone = patch.timezone;
    if (patch.whiteLabel !== undefined) row.white_label = patch.whiteLabel;
    if (patch.brandColor !== undefined) row.brand_color = patch.brandColor;
    if (patch.logoText !== undefined) row.logo_text = patch.logoText;
    if (patch.alertEmail !== undefined) row.alert_email = patch.alertEmail;
    if (patch.anomalyDetection !== undefined) row.anomaly_detection = patch.anomalyDetection;
    const { error: err } = await sb.from('mh_organisations').update(row).eq('id', orgId);
    if (err) return fail(err.message);
    setOrg((o) => (o ? { ...o, ...patch } : o));
    log('Settings updated', Object.keys(patch).join(', '));
  };

  const updateDefinition: HubContextValue['updateDefinition'] = async (id, patch) => {
    const { error: err } = await sb.from('mh_metric_definitions').update(patch).eq('id', id);
    if (err) return fail(err.message);
    setState((s) => ({ ...s, definitions: s.definitions.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
    log('Metric definition updated', state.definitions.find((d) => d.id === id)?.label ?? id);
  };

  const value: HubContextValue = {
    state,
    ready,
    loading,
    error,
    session,
    profile,
    org,
    needsWorkspace,
    signIn,
    signUp,
    signOut,
    resetPassword,
    reload: load,
    can,
    log,
    addClient,
    updateClient,
    addWorkspace,
    addSource,
    updateSource,
    syncSource,
    removeSource,
    importFacts,
    addDashboard,
    updateDashboard,
    removeDashboard,
    addWidget,
    updateWidget,
    removeWidget,
    reorderWidgets,
    saveLayout,
    applyLayout,
    addReport,
    removeReport,
    addSchedule,
    updateSchedule,
    runSchedule,
    removeSchedule,
    addAlert,
    updateAlert,
    removeAlert,
    acknowledgeEvent,
    raiseAlert,
    inviteMember,
    updateMemberRole,
    removeMember,
    updateOrg,
    updateDefinition,
  };

  return <HubContext.Provider value={value}>{children}</HubContext.Provider>;
}

function toClientRow(input: Partial<Client>): Row {
  const row: Row = {};
  if (input.name !== undefined) row.name = input.name;
  if (input.industry !== undefined) row.industry = input.industry;
  if (input.contactName !== undefined) row.contact_name = input.contactName;
  if (input.contactEmail !== undefined) row.contact_email = input.contactEmail;
  if (input.status !== undefined) row.status = input.status;
  return row;
}

export function nextRun(cadence: 'daily' | 'weekly' | 'monthly', sendAt: string): Date {
  const [hour, minute] = sendAt.split(':').map((n) => Number(n));
  const now = new Date();
  const next = new Date(now);
  next.setHours(hour || 8, minute || 0, 0, 0);
  if (cadence === 'daily') {
    if (next <= now) next.setDate(next.getDate() + 1);
    return next;
  }
  if (cadence === 'weekly') {
    const target = 1; // Monday
    while (next.getDay() !== target || next <= now) next.setDate(next.getDate() + 1);
    return next;
  }
  next.setDate(1);
  if (next <= now) next.setMonth(next.getMonth() + 1);
  return next;
}

export function useHub() {
  const ctx = React.useContext(HubContext);
  if (!ctx) throw new Error('useHub must be used inside HubProvider');
  return ctx;
}
