-- dashboards, layouts, reports, schedules and alerts for the demo tenant

do $$
declare
  org uuid;
  w record;
  d uuid;
  wid uuid[];
  i int := 0;
  r uuid;
begin
  select p.org_id into org from public.mh_profiles p join auth.users u on u.id = p.id where u.email = 'demo@metrichub.app';

  delete from public.mh_layouts where org_id = org;
  delete from public.mh_widgets where org_id = org;
  delete from public.mh_dashboards where org_id = org;
  delete from public.mh_report_schedules where org_id = org;
  delete from public.mh_reports where org_id = org;
  delete from public.mh_alert_events where org_id = org;
  delete from public.mh_alerts where org_id = org;

  for w in select * from public.mh_workspaces where org_id = org order by name loop
    i := i + 1;
    insert into public.mh_dashboards (org_id, workspace_id, name, description, share_enabled)
    values (org, w.id, split_part(w.name, ' —', 1) || ' · monthly review',
      'Revenue, spend and conversion health for ' || split_part(w.name, ' —', 1) || ', built from the connected sources.',
      i = 1)
    returning id into d;

    insert into public.mh_widgets (org_id, dashboard_id, kind, metric, title, position, span, compare)
    values
      (org, d, 'kpi', 'revenue', 'Revenue', 0, 3, false),
      (org, d, 'kpi', 'ad_spend', 'Ad spend', 1, 3, false),
      (org, d, 'kpi', 'conversion_rate', 'Conversion rate', 2, 3, false),
      (org, d, 'kpi', 'sessions', 'Sessions', 3, 3, false),
      (org, d, 'line', 'revenue', 'Revenue trend', 4, 8, true),
      (org, d, 'pie', 'revenue', 'Revenue by channel', 5, 4, false),
      (org, d, 'bar', 'ad_spend', 'Spend by channel', 6, 6, true),
      (org, d, 'table', 'revenue', 'Period detail', 7, 6, false);

    select array_agg(id order by position) into wid from public.mh_widgets where dashboard_id = d;

    insert into public.mh_layouts (org_id, dashboard_id, name, is_default, "order")
    values (org, d, 'Client review', true,
      (select jsonb_agg(jsonb_build_object('widgetId', x.id, 'span', x.span) order by x.position) from public.mh_widgets x where x.dashboard_id = d));

    insert into public.mh_layouts (org_id, dashboard_id, name, is_default, "order")
    values (org, d, 'Deep dive', false,
      (select jsonb_agg(jsonb_build_object('widgetId', x.id, 'span', case when x.kind = 'kpi' then 4 else 12 end) order by x.position)
       from public.mh_widgets x where x.dashboard_id = d));
  end loop;

  -- reports and schedules
  for w in select * from public.mh_workspaces where org_id = org order by name limit 3 loop
    insert into public.mh_reports (org_id, workspace_id, name, period, format, compare, sections)
    values (org, w.id, split_part(w.name, ' —', 1) || ' weekly report', 'weekly', 'pdf', 'period',
      '["kpis","trend","channels","alerts"]'::jsonb)
    returning id into r;

    insert into public.mh_report_schedules (org_id, report_id, recipients, cadence, send_at, next_run_at, last_run_at, enabled, delivery_status, deliveries)
    values (org, r, array['client@' || lower(replace(split_part(w.name, ' —', 1), ' ', '')) || '.com', 'nour@northline.agency'],
      'weekly', '08:00', date_trunc('week', now()) + interval '7 days' + interval '8 hours',
      date_trunc('week', now()) + interval '8 hours', true, 'delivered', 3);
  end loop;

  insert into public.mh_reports (org_id, workspace_id, name, period, format, compare, sections)
  select org, id, split_part(name, ' —', 1) || ' monthly board pack', 'monthly', 'pdf', 'client', '["kpis","trend","channels"]'::jsonb
  from public.mh_workspaces where org_id = org order by name limit 1;

  -- alerts across the six rules
  for w in select * from public.mh_workspaces where org_id = org order by name loop
    insert into public.mh_alerts (org_id, workspace_id, name, rule, metric, comparison, threshold, window_days, channel, active)
    values
      (org, w.id, split_part(w.name, ' —', 1) || ': revenue drop', 'sales_drop', 'revenue', 'below', 60000, 7, 'Email', true),
      (org, w.id, split_part(w.name, ' —', 1) || ': ad cost rise', 'ad_cost_rise', 'ad_spend', 'above', 45000, 7, 'Email', true),
      (org, w.id, split_part(w.name, ' —', 1) || ': conversion drop', 'conversion_drop', 'conversion_rate', 'below', 1.2, 7, 'In-app', true),
      (org, w.id, split_part(w.name, ' —', 1) || ': budget guard', 'budget_exceeded', 'ad_spend', 'above', 120000, 30, 'Email', true),
      (org, w.id, split_part(w.name, ' —', 1) || ': source outage', 'source_outage', '', 'above', 0, 1, 'Email', true),
      (org, w.id, split_part(w.name, ' —', 1) || ': abnormal change', 'anomaly', 'revenue', 'below', 25000, 14, 'In-app', true);
  end loop;

  insert into public.mh_alert_events (org_id, alert_id, fired_at, value, baseline, message, acknowledged)
  select org, a.id, now() - interval '2 days', 21400, 60000,
    a.name || ': revenue fell to EGP 21,400 against a 7-day baseline of EGP 60,000.', false
  from public.mh_alerts a where a.org_id = org and a.rule = 'sales_drop' order by a.name limit 1;

  insert into public.mh_alert_events (org_id, alert_id, fired_at, value, baseline, message, acknowledged)
  select org, a.id, now() - interval '9 hours', 1, 0,
    a.name || ': Meta Ads token expired, the connector has not synced for 3 days.', false
  from public.mh_alerts a where a.org_id = org and a.rule = 'source_outage' order by a.name limit 1;
end;
$$;
