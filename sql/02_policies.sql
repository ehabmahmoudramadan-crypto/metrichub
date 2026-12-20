-- tenant helpers, signup bootstrap, RLS and the public share function

create or replace function public.mh_current_org()
returns uuid language sql stable security definer set search_path = public as $$
  select org_id from public.mh_profiles where id = auth.uid() limit 1;
$$;

create or replace function public.mh_current_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.mh_profiles where id = auth.uid() limit 1;
$$;

create or replace function public.mh_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  new_org uuid;
  display_name text;
  company text;
begin
  display_name := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  company := coalesce(nullif(new.raw_user_meta_data->>'company', ''), display_name || '''s agency');

  insert into public.mh_organisations (name, logo_text) values (company, company) returning id into new_org;
  insert into public.mh_profiles (id, org_id, full_name, email, role, status)
  values (new.id, new_org, display_name, new.email, 'owner', 'active');

  insert into public.mh_metric_definitions (org_id, metric, label, formula, unit, description) values
    (new_org, 'revenue', 'Revenue', 'Sum of revenue rows in the period', 'currency', 'Money collected from sales and attributed by channel.'),
    (new_org, 'ad_spend', 'Ad spend', 'Sum of ad spend rows in the period', 'currency', 'Media cost paid to the ad platforms.'),
    (new_org, 'sessions', 'Sessions', 'Sum of sessions rows in the period', 'count', 'Visits recorded by analytics, deduplicated by session id.'),
    (new_org, 'orders', 'Orders', 'Count of completed orders', 'count', 'Orders that reached a paid status, refunds excluded.'),
    (new_org, 'conversions', 'Conversions', 'Count of conversion events', 'count', 'Form submits, purchases and other defined conversion events.'),
    (new_org, 'conversion_rate', 'Conversion rate', 'Conversions divided by sessions', 'percent', 'Recomputed from its parts, never averaged across reports.'),
    (new_org, 'clicks', 'Clicks', 'Sum of clicks reported by the ad platforms', 'count', 'Clicks as reported by each platform, before deduplication.'),
    (new_org, 'roas', 'ROAS', 'Revenue divided by ad spend', 'ratio', 'Return on ad spend, recomputed from revenue and spend.');

  insert into public.mh_audit_log (org_id, actor_id, actor_name, action, target, detail)
  values (new_org, new.id, display_name, 'Workspace created', company, 'Owner account provisioned');

  return new;
end;
$$;

drop trigger if exists mh_on_auth_user_created on auth.users;
create trigger mh_on_auth_user_created
  after insert on auth.users
  for each row execute function public.mh_handle_new_user();

alter table public.mh_organisations enable row level security;
alter table public.mh_profiles enable row level security;
alter table public.mh_clients enable row level security;
alter table public.mh_workspaces enable row level security;
alter table public.mh_sources enable row level security;
alter table public.mh_facts enable row level security;
alter table public.mh_dashboards enable row level security;
alter table public.mh_widgets enable row level security;
alter table public.mh_layouts enable row level security;
alter table public.mh_reports enable row level security;
alter table public.mh_report_schedules enable row level security;
alter table public.mh_alerts enable row level security;
alter table public.mh_alert_events enable row level security;
alter table public.mh_metric_definitions enable row level security;
alter table public.mh_audit_log enable row level security;

-- organisation
drop policy if exists mh_org_read on public.mh_organisations;
create policy mh_org_read on public.mh_organisations for select to authenticated using (id = public.mh_current_org());
drop policy if exists mh_org_update on public.mh_organisations;
create policy mh_org_update on public.mh_organisations for update to authenticated
  using (id = public.mh_current_org() and public.mh_current_role() in ('owner','admin'))
  with check (id = public.mh_current_org() and public.mh_current_role() in ('owner','admin'));

-- profiles
drop policy if exists mh_profiles_read on public.mh_profiles;
create policy mh_profiles_read on public.mh_profiles for select to authenticated using (org_id = public.mh_current_org());
drop policy if exists mh_profiles_insert on public.mh_profiles;
create policy mh_profiles_insert on public.mh_profiles for insert to authenticated
  with check (org_id = public.mh_current_org() and public.mh_current_role() in ('owner','admin'));
drop policy if exists mh_profiles_update on public.mh_profiles;
create policy mh_profiles_update on public.mh_profiles for update to authenticated
  using (org_id = public.mh_current_org() and public.mh_current_role() in ('owner','admin'))
  with check (org_id = public.mh_current_org());
drop policy if exists mh_profiles_delete on public.mh_profiles;
create policy mh_profiles_delete on public.mh_profiles for delete to authenticated
  using (org_id = public.mh_current_org() and public.mh_current_role() in ('owner','admin'));

-- tenant tables: read for every member, write for everyone except a viewer
do $$
declare t text;
begin
  foreach t in array array['mh_clients','mh_workspaces','mh_sources','mh_facts','mh_dashboards','mh_widgets','mh_layouts','mh_reports','mh_report_schedules','mh_alerts','mh_alert_events','mh_metric_definitions']
  loop
    execute format('drop policy if exists %1$s_read on public.%1$s', t);
    execute format('create policy %1$s_read on public.%1$s for select to authenticated using (org_id = public.mh_current_org())', t);
    execute format('drop policy if exists %1$s_write on public.%1$s', t);
    execute format('create policy %1$s_write on public.%1$s for insert to authenticated with check (org_id = public.mh_current_org() and public.mh_current_role() <> ''viewer'')', t);
    execute format('drop policy if exists %1$s_update on public.%1$s', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (org_id = public.mh_current_org() and public.mh_current_role() <> ''viewer'') with check (org_id = public.mh_current_org())', t);
    execute format('drop policy if exists %1$s_delete on public.%1$s', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (org_id = public.mh_current_org() and public.mh_current_role() <> ''viewer'')', t);
  end loop;
end;
$$;

-- audit log: append and read
drop policy if exists mh_audit_read on public.mh_audit_log;
create policy mh_audit_read on public.mh_audit_log for select to authenticated using (org_id = public.mh_current_org());
drop policy if exists mh_audit_insert on public.mh_audit_log;
create policy mh_audit_insert on public.mh_audit_log for insert to authenticated with check (org_id = public.mh_current_org());

-- public read-only dashboard, keyed by an unguessable token, no account needed
create or replace function public.mh_public_dashboard(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  d public.mh_dashboards;
  result jsonb;
begin
  select * into d from public.mh_dashboards where share_token = p_token and share_enabled = true;
  if d.id is null then
    return null;
  end if;

  select jsonb_build_object(
    'dashboard', jsonb_build_object(
      'name', d.name,
      'description', coalesce(d.description, ''),
      'workspace', (select name from public.mh_workspaces where id = d.workspace_id),
      'brand', coalesce((select nullif(o.logo_text, '') from public.mh_organisations o where o.id = d.org_id), 'MetricHub'),
      'currency', (select o.currency from public.mh_organisations o where o.id = d.org_id)
    ),
    'widgets', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', w.id, 'dashboardId', w.dashboard_id, 'kind', w.kind, 'metric', w.metric,
        'title', w.title, 'position', w.position, 'span', w.span, 'compare', w.compare,
        'dimension', w.dimension, 'config', w.config
      ) order by w.position)
      from public.mh_widgets w where w.dashboard_id = d.id
    ), '[]'::jsonb),
    'facts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'workspaceId', f.workspace_id, 'sourceId', f.source_id,
        'metric', f.metric, 'day', f.day, 'value', f.value, 'dim', f.dim
      ))
      from public.mh_facts f
      where f.workspace_id = d.workspace_id and f.day >= current_date - interval '120 days'
    ), '[]'::jsonb)
  ) into result;

  return result;
end;
$$;

revoke all on function public.mh_public_dashboard(text) from public;
grant execute on function public.mh_public_dashboard(text) to anon, authenticated;
