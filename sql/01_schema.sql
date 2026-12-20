-- MetricHub schema (product: metrichub) in the shared ehab-products project.
-- Tenant isolation is enforced here, in the database, via RLS on org_id.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ tables

create table if not exists public.mh_organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  plan text not null default 'Free',
  currency text not null default 'EGP',
  timezone text not null default 'Africa/Cairo',
  white_label boolean not null default false,
  brand_color text default '#3B82F6',
  logo_text text,
  alert_email text default '',
  anomaly_detection boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.mh_profiles (
  id uuid primary key,
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'viewer' check (role in ('owner','admin','analyst','viewer')),
  status text not null default 'active' check (status in ('active','invited')),
  created_at timestamptz not null default now()
);

create table if not exists public.mh_clients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  name text not null,
  industry text default '',
  contact_name text default '',
  contact_email text default '',
  status text not null default 'active' check (status in ('active','paused')),
  created_at timestamptz not null default now()
);

create table if not exists public.mh_workspaces (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  client_id uuid not null references public.mh_clients(id) on delete cascade,
  name text not null,
  color text not null default '#3B82F6',
  created_at timestamptz not null default now()
);

create table if not exists public.mh_sources (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  workspace_id uuid not null references public.mh_workspaces(id) on delete cascade,
  kind text not null check (kind in ('ga4','google_ads','meta_ads','shopify','sql','csv','rest','webhook')),
  name text not null,
  status text not null default 'connected' check (status in ('connected','syncing','error','paused')),
  auth_method text default '',
  token_hint text default '',
  schedule text default 'Every 6 hours',
  last_sync_at timestamptz,
  next_sync_at timestamptz,
  rows int not null default 0,
  error text,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.mh_facts (
  id bigserial primary key,
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  workspace_id uuid not null references public.mh_workspaces(id) on delete cascade,
  source_id uuid not null references public.mh_sources(id) on delete cascade,
  metric text not null,
  day date not null,
  value numeric not null default 0,
  dim text not null default '',
  created_at timestamptz not null default now(),
  unique (source_id, workspace_id, metric, day, dim)
);
create index if not exists mh_facts_ws_day on public.mh_facts (workspace_id, day desc);
create index if not exists mh_facts_metric on public.mh_facts (metric, day desc);

create table if not exists public.mh_dashboards (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  workspace_id uuid not null references public.mh_workspaces(id) on delete cascade,
  name text not null,
  description text default '',
  share_token text unique default encode(gen_random_bytes(6), 'hex'),
  share_enabled boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mh_widgets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  dashboard_id uuid not null references public.mh_dashboards(id) on delete cascade,
  kind text not null check (kind in ('kpi','bar','line','pie','table')),
  metric text not null,
  title text not null,
  position int not null default 0,
  span int not null default 6,
  compare boolean not null default true,
  dimension text default 'dim',
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.mh_layouts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  dashboard_id uuid not null references public.mh_dashboards(id) on delete cascade,
  name text not null,
  is_default boolean not null default false,
  "order" jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.mh_reports (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  workspace_id uuid not null references public.mh_workspaces(id) on delete cascade,
  name text not null,
  period text not null default 'weekly' check (period in ('daily','weekly','monthly')),
  format text not null default 'pdf' check (format in ('pdf','csv')),
  compare text not null default 'period' check (compare in ('none','period','campaign','client')),
  sections jsonb not null default '[]'::jsonb,
  created_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.mh_report_schedules (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  report_id uuid not null references public.mh_reports(id) on delete cascade,
  recipients text[] not null default '{}',
  cadence text not null default 'weekly' check (cadence in ('daily','weekly','monthly')),
  send_at text not null default '08:00',
  next_run_at timestamptz not null default now(),
  last_run_at timestamptz,
  enabled boolean not null default true,
  delivery_status text not null default 'scheduled',
  deliveries int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.mh_alerts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  workspace_id uuid not null references public.mh_workspaces(id) on delete cascade,
  name text not null,
  rule text not null check (rule in ('sales_drop','ad_cost_rise','conversion_drop','budget_exceeded','source_outage','anomaly')),
  metric text default '',
  comparison text not null default 'below' check (comparison in ('above','below')),
  threshold numeric not null default 0,
  window_days int not null default 7,
  channel text not null default 'Email',
  active boolean not null default true,
  last_fired_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.mh_alert_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  alert_id uuid not null references public.mh_alerts(id) on delete cascade,
  fired_at timestamptz not null default now(),
  value numeric not null default 0,
  baseline numeric not null default 0,
  message text not null,
  acknowledged boolean not null default false
);

create table if not exists public.mh_metric_definitions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  metric text not null,
  label text not null,
  formula text not null,
  unit text not null default 'count',
  description text default '',
  unique (org_id, metric)
);

create table if not exists public.mh_audit_log (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.mh_organisations(id) on delete cascade,
  actor_id uuid,
  actor_name text,
  action text not null,
  target text,
  detail text,
  created_at timestamptz not null default now()
);
