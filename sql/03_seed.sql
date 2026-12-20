-- demo data: four client workspaces, 120 days of rows, dashboards, reports, alerts

create or replace function public.mh_seed_demo(p_org uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  w record;
  d uuid;
  i int;
  the_day date;
  channel text;
  channels text[] := array['Google Ads','Meta Ads','Organic','Email','Direct'];
  weight numeric;
  base numeric;
  ws uuid[] := array[]::uuid[];
begin
  delete from public.mh_facts where org_id = p_org;
  delete from public.mh_alert_events where org_id = p_org;
  delete from public.mh_alerts where org_id = p_org;
  delete from public.mh_report_schedules where org_id = p_org;
  delete from public.mh_reports where org_id = p_org;
  delete from public.mh_layouts where org_id = p_org;
  delete from public.mh_widgets where org_id = p_org;
  delete from public.mh_dashboards where org_id = p_org;
  delete from public.mh_sources where org_id = p_org;
  delete from public.mh_workspaces where org_id = p_org;
  delete from public.mh_clients where org_id = p_org;
  delete from public.mh_metric_definitions where org_id = p_org;

  insert into public.mh_metric_definitions (org_id, metric, label, formula, unit, description) values
    (p_org, 'revenue', 'Revenue', 'Sum of revenue rows in the period', 'currency', 'Money collected from sales and attributed by channel.'),
    (p_org, 'ad_spend', 'Ad spend', 'Sum of ad spend rows in the period', 'currency', 'Media cost paid to the ad platforms.'),
    (p_org, 'sessions', 'Sessions', 'Sum of sessions rows in the period', 'count', 'Visits recorded by analytics, deduplicated by session id.'),
    (p_org, 'orders', 'Orders', 'Count of completed orders', 'count', 'Orders that reached a paid status, refunds excluded.'),
    (p_org, 'conversions', 'Conversions', 'Count of conversion events', 'count', 'Form submits, purchases and other defined conversion events.'),
    (p_org, 'conversion_rate', 'Conversion rate', 'Conversions divided by sessions', 'percent', 'Recomputed from its parts, never averaged across reports.'),
    (p_org, 'clicks', 'Clicks', 'Sum of clicks reported by the ad platforms', 'count', 'Clicks as reported by each platform, before deduplication.'),
    (p_org, 'roas', 'ROAS', 'Revenue divided by ad spend', 'ratio', 'Return on ad spend, recomputed from revenue and spend.');

  insert into public.mh_clients (org_id, name, industry, contact_name, contact_email, status) values
    (p_org, 'Northwind Coffee', 'Retail / F&B', 'Mariam Fahmy', 'mariam@northwind.coffee', 'active'),
    (p_org, 'Cairo Fitness Club', 'Fitness', 'Tarek Sabry', 'tarek@cairofitness.com', 'active'),
    (p_org, 'Lumen Furniture', 'E-commerce', 'Dina Hosny', 'dina@lumenfurniture.com', 'active'),
    (p_org, 'Sahara Travel', 'Travel', 'Karim Nabil', 'karim@saharatravel.com', 'paused');

  insert into public.mh_workspaces (org_id, client_id, name, color)
  select p_org, cl.id, cl.name || ' — marketing', (array['#3B82F6','#8B5CF6','#16A085','#D98B0B'])[(row_number() over (order by cl.name))::int]
  from public.mh_clients cl where cl.org_id = p_org;

  -- sources: two per workspace, one healthy and one that needs attention
  for w in select * from public.mh_workspaces where org_id = p_org loop
    insert into public.mh_sources (org_id, workspace_id, kind, name, status, auth_method, token_hint, schedule, last_sync_at, next_sync_at, rows)
    values
      (p_org, w.id, 'ga4', 'GA4 · ' || split_part(w.name, ' —', 1), 'connected', 'OAuth 2.0', 'oauth · google', 'Every 6 hours', now() - interval '35 minutes', now() + interval '5 hours', 0),
      (p_org, w.id, 'google_ads', 'Google Ads · ' || split_part(w.name, ' —', 1), 'connected', 'OAuth 2.0', 'oauth · google', 'Every 6 hours', now() - interval '2 hours', now() + interval '4 hours', 0),
      (p_org, w.id, 'meta_ads', 'Meta Ads · ' || split_part(w.name, ' —', 1), case when w.name like 'Sahara%' then 'error' else 'connected' end, 'OAuth 2.0', 'oauth · meta', 'Daily at 06:00',
        case when w.name like 'Sahara%' then now() - interval '3 days' else now() - interval '4 hours' end, now() + interval '20 hours', 0),
      (p_org, w.id, 'shopify', 'Shopify · ' || split_part(w.name, ' —', 1), 'connected', 'Private app token', '••••9f21', 'Every hour', now() - interval '25 minutes', now() + interval '35 minutes', 0);
  end loop;

  update public.mh_sources set error = 'Meta token expired on 17 Dec, re-authorise to resume' where org_id = p_org and status = 'error';

  -- 120 days of daily rows per workspace, channel and metric
  for w in select * from public.mh_workspaces where org_id = p_org loop
    base := case when w.name like 'Northwind%' then 42000 when w.name like 'Cairo%' then 18000 when w.name like 'Lumen%' then 61000 else 26000 end;
    for i in 0..119 loop
      the_day := current_date - i;
      foreach channel in array channels loop
        weight := case channel when 'Google Ads' then 0.32 when 'Meta Ads' then 0.24 when 'Organic' then 0.26 when 'Email' then 0.11 else 0.07 end;
        -- revenue and sessions come from analytics, orders from the shop, spend from the ad platforms
        insert into public.mh_facts (org_id, workspace_id, source_id, metric, day, value, dim)
        select p_org, w.id, src.id, 'revenue', the_day,
          round(base * weight * (0.82 + ((abs(hashtext(w.id::text || the_day::text || channel || 'r')) % 40)::numeric / 100)) * (1 - i::numeric / 900) * (case when extract(dow from the_day) in (5,6) then 1.18 else 1 end), 2),
          channel
        from public.mh_sources src where src.workspace_id = w.id and src.kind = 'ga4'
        on conflict do nothing;

        insert into public.mh_facts (org_id, workspace_id, source_id, metric, day, value, dim)
        select p_org, w.id, src.id, 'sessions', the_day,
          round((base / 95) * weight * (0.85 + ((abs(hashtext(w.id::text || the_day::text || channel || 's')) % 45)::numeric / 100)) * (1 - i::numeric / 1200), 0),
          channel
        from public.mh_sources src where src.workspace_id = w.id and src.kind = 'ga4'
        on conflict do nothing;

        insert into public.mh_facts (org_id, workspace_id, source_id, metric, day, value, dim)
        select p_org, w.id, src.id, 'conversions', the_day,
          round((base / 3400) * weight * (0.8 + ((abs(hashtext(w.id::text || the_day::text || channel || 'c')) % 50)::numeric / 100))), channel
        from public.mh_sources src where src.workspace_id = w.id and src.kind = 'ga4'
        on conflict do nothing;

        insert into public.mh_facts (org_id, workspace_id, source_id, metric, day, value, dim)
        select p_org, w.id, src.id, 'orders', the_day,
          round((base / 520) * weight * (0.8 + ((abs(hashtext(w.id::text || the_day::text || channel || 'o')) % 55)::numeric / 100))), channel
        from public.mh_sources src where src.workspace_id = w.id and src.kind in ('shopify','ga4')
        on conflict do nothing;

        insert into public.mh_facts (org_id, workspace_id, source_id, metric, day, value, dim)
        select p_org, w.id, src.id, 'ad_spend', the_day,
          round(base * weight * 0.19 * (0.9 + ((abs(hashtext(w.id::text || the_day::text || channel || 'a')) % 30)::numeric / 100)), 2),
          channel
        from public.mh_sources src
        where src.workspace_id = w.id
          and ((src.kind = 'google_ads' and channel = 'Google Ads') or (src.kind = 'meta_ads' and channel = 'Meta Ads'))
        on conflict do nothing;

        insert into public.mh_facts (org_id, workspace_id, source_id, metric, day, value, dim)
        select p_org, w.id, src.id, 'clicks', the_day,
          round((base / 18) * weight * (0.85 + ((abs(hashtext(w.id::text || the_day::text || channel || 'k')) % 40)::numeric / 100))), channel
        from public.mh_sources src
        where src.workspace_id = w.id
          and ((src.kind = 'google_ads' and channel = 'Google Ads') or (src.kind = 'meta_ads' and channel = 'Meta Ads'))
        on conflict do nothing;
      end loop;
    end loop;
  end loop;

  -- one deliberate bad day, so anomaly detection has something real to find
  update public.mh_facts set value = round(value * 0.38, 2)
  where org_id = p_org and metric = 'revenue' and public.mh_facts.day = current_date - 9 and workspace_id = (select id from public.mh_workspaces where org_id = p_org order by name limit 1);

  update public.mh_sources src set rows = (select count(*) from public.mh_facts f where f.source_id = src.id) where src.org_id = p_org;
end;
$$;

-- demo users, one per tenant
do $$
declare
  demo_uid uuid;
  rival_uid uuid;
  demo_org uuid;
  rival_org uuid;
begin
  select id into demo_uid from auth.users where email = 'demo@metrichub.app';
  if demo_uid is null then
    demo_uid := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
    values (demo_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'demo@metrichub.app',
      crypt('MetricHub2026!', gen_salt('bf')), now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Nour Adel","company":"Northline Analytics"}'::jsonb);
    insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), demo_uid, jsonb_build_object('sub', demo_uid::text, 'email', 'demo@metrichub.app'), 'email', demo_uid::text, now(), now(), now());
  end if;

  select org_id into demo_org from public.mh_profiles where id = demo_uid;
  update public.mh_organisations set name = 'Northline Analytics', plan = 'Pro', currency = 'EGP', white_label = true,
    brand_color = '#3B82F6', logo_text = 'Northline Analytics', alert_email = 'nour@northline.agency', anomaly_detection = true
  where id = demo_org;
  update public.mh_profiles set full_name = 'Nour Adel', role = 'owner', status = 'active' where id = demo_uid;

  perform public.mh_seed_demo(demo_org);

  -- second tenant, used to prove isolation
  select id into rival_uid from auth.users where email = 'rival@metrichub.app';
  if rival_uid is null then
    rival_uid := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
    values (rival_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rival@metrichub.app',
      crypt('RivalPass2026!', gen_salt('bf')), now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Hala Sherif","company":"Rival Metrics"}'::jsonb);
    insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), rival_uid, jsonb_build_object('sub', rival_uid::text, 'email', 'rival@metrichub.app'), 'email', rival_uid::text, now(), now(), now());
  end if;

  select org_id into rival_org from public.mh_profiles where id = rival_uid;
  update public.mh_organisations set name = 'Rival Metrics', plan = 'Free' where id = rival_org;
  update public.mh_profiles set full_name = 'Hala Sherif', role = 'owner' where id = rival_uid;
  perform public.mh_seed_demo(rival_org);
end;
$$;
