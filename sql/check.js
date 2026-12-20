const ed = window.monaco.editor.getEditors()[0];
ed.setValue("select\n  (select count(*) from information_schema.tables where table_schema='public' and table_name like 'mh\\_%') as mh_tables,\n  (select count(*) from pg_policies where schemaname='public' and tablename like 'mh\\_%') as mh_policies,\n  (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'mh\\_%') as mh_functions;\n");
ed.focus();
return 'ok';