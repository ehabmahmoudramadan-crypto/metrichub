# MetricHub — Level 1 testing report

Date: 20 December 2026. Build: build id `M4gggRAheSFDbPuOboiOY`, live at https://ehabmahmoudramadan-crypto.github.io/metrichub/
Method: every action below was performed on the deployed build in a real browser, signed in as `demo@metrichub.app` (owner of Northline Analytics). Writes were read back from the database with a separate REST call, not from the screen.

## What was exercised

| Page | Action taken | Result |
| --- | --- | --- |
| Login | Signed in with the demo account | Landed on Overview as Nour Adel, owner, Northline Analytics, Pro plan |
| Login | Opened the app while another product's session existed on the same domain | "This account has no MetricHub workspace" screen with sign out, no data shown |
| Overview | Clicked 7 days / 90 days / MTD / QTD / 28 days | Each changed the window and the numbers: 7 days EGP 133,826 (14–20 Dec), 90 days EGP 1,614,496 (22 Sep–20 Dec), MTD EGP 367,506 (1–20 Dec), QTD EGP 1,461,360 (1 Oct–20 Dec), 28 days back to EGP 517,156 |
| Overview | Changed the workspace selector to Cairo Fitness Club | KPIs moved from the four-workspace total (EGP 4,310,546) to that workspace (EGP 516,729) |
| Overview | Toggled Compare previous | Series re-rendered with and without the comparison line |
| Workspaces | New workspace → "QA verification workspace" → Create | Card appeared in the grid, row written to `mh_workspaces` |
| Data Sources | Clicked Sync on "GA4 · Cairo Fitness Club" | Source stayed connected, last sync moved to just now, no error |
| Connectors | Connected a CSV source, uploaded a 10-row CSV | Import panel read the sheet and auto-mapped Date / Metric / Value / Channel |
| Connectors | Validation preview | 9 rows ready, 1 rejected with its line number ("line 10: value 'not-a-number' is not a number"), 2 field names normalised (Sales → revenue, Visits → sessions), 0 duplicates |
| Connectors | Clicked Import 9 rows | "9 rows imported"; `mh_facts` holds exactly 9 rows for that source |
| Dashboards | Opened the dashboards grid | Four dashboards listed with widget counts and share state |
| Dashboard Builder | Changed a widget width from quarter to full | Width persisted and re-rendered at 12 columns |
| Dashboard Builder | Saved the current order as "QA layout" | Layout chip appeared with 8 widgets and was written to `mh_layouts` |
| Dashboard Builder | Applied the "Deep dive" layout | Widget widths changed to that layout's spans (4/4) |
| Dashboard Builder | Toggled Share on, then off | Button flipped to "Sharing on" with Copy link, and the row's `share_enabled` flipped in the database |
| Dashboard Builder | Add widget → Add to dashboard | Dialog closed and a new widget row was written (`mh_widgets` went 32 → 33, kind `line`, metric `revenue`, default title). An earlier attempt with scripted clicks inserted nothing, so this control needs a real pointer: the pass is on the trusted click |
| Reports | New report → "QA monthly report" → Save | Report card created and listed |
| Reports | PDF | "PDF generated"; jsPDF built the file in the browser |
| Reports | CSV | "CSV exported"; file built and downloaded |
| Reports | Schedule → recipient client@northwind.coffee → Schedule report | "Report scheduled"; row written to `mh_report_schedules` |
| Scheduled Reports | Listed the new schedule | Shows cadence, next run and status |
| Scheduled Reports | Generate on the schedule | PDF built, delivery recorded, next run moved forward ("generated and marked delivered") |
| Alerts | Listed rules | 24 rules across the four workspaces |
| Alerts | Run checks | Evaluated the stored rows and fired 2 alerts with values and thresholds |
| Alerts | New alert → "QA threshold alert" → Create | Rule created and listed |
| Data Health | Loaded the page and clicked Retry now | Source statuses and freshness labels render (Fresh / Recent / Stale); retry ran without error |
| Clients | Add client → "QA Client Co" | Row appeared in the clients table and in `mh_clients` |
| Settings | Toggled white-label, clicked Save changes | Switch flipped, "Settings saved", `white_label` updated |
| Settings | Invited qa.teammate@metrichub.test | Member appeared in the team list after the fix below |
| Settings | Dark mode toggle | Page switched to the dark tokens and back to light |
| Share | Opened /share/?t=… with no account | Read-only dashboard rendered with the white-label brand, dashboard name, workspace and date range; a wrong token shows "not available" |
| Pricing | Opened /pricing | Three plans, $0 / $49 / $149, pilot section |
| Pilot | Opened /pilot | Four pilot steps and the demo credentials |

## Bugs found during testing, and what happened to them

1. **CSV import wrote nothing.** The import reported "0 rows imported". Cause: `permission denied for sequence mh_facts_id_seq` — the `authenticated` role had no USAGE on the sequence behind the `bigserial` primary key. Fixed with a grant in Postgres; the same import then wrote 9 rows, verified by REST.
2. **Inviting a teammate failed.** `mh_profiles.id` had no default, so an invited row had a null primary key. Fixed by giving the column `gen_random_uuid()` as its default; the invite then worked.
3. **Deploys published a stale build.** GitHub renames a re-uploaded file to `site.tar (2).gz`, and the workflow picked by `ls -t`, which is meaningless after a git checkout. Fixed: the workflow now prefers the exact `site.tar.gz` and otherwise takes the highest version suffix.
4. **Overview deltas read +300%.** Supabase caps a REST response at 1,000 rows, so the fact table was being read as a 1,000-row slice. Fixed by paging per workspace.
5. **Builder deltas read +311%.** The widget summed the whole workspace history for "current" while "previous" was windowed, comparing 120 days against 28. Fixed: both sides use the same window.
6. **Previous period was 29 days and one day early.** `shiftRange` used local-time date arithmetic on UTC-parsed dates, which shifts by one day in Cairo. Fixed with UTC arithmetic; the previous-period revenue then matched a hand count of EGP 4,182,134 against EGP 4,310,545 current (+3.1%).

## Not exercised, and why

- **Drag to reorder widgets**: the handles render and the sortable context is live, but scripted pointer events do not trigger dnd-kit's drag, and the same class of scripted click failed on Add widget until a trusted click was used. Reorder is therefore unverified, not failed.
- **Mobile sidebar drawer**: no viewport emulation was used, so the drawer is untested.
- **Metric definition inline edit**: the field renders and saves on blur in code, but no edit was committed during this pass.
- **Password reset**: the form switches to reset mode, but no email was sent, so the flow is untested end to end.
- **Scheduled report email**: not built. The schedule, the due check and the PDF are real; there is no delivery worker, so nothing is emailed and nothing claims to be.
- **90-day comparison**: the demo seed holds 120 days, so a 90-day window only has 30 days of history behind it and the comparison reads +211%. The number is real arithmetic on partial history; the product should say "partial history" instead of showing it as a like-for-like change.
- **Cross-source double counting**: a CSV import into a workspace that already has GA4 rows adds to the same metric. There is no source priority yet, so two sources reporting revenue will double count.
