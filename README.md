# MetricHub

Reporting and analytics for agencies: every client workspace in one place, dashboards built without code, scheduled PDF and CSV reports, and alerts on the numbers that matter.

**Live app:** https://ehabmahmoudramadan-crypto.github.io/metrichub/
**Pricing:** https://ehabmahmoudramadan-crypto.github.io/metrichub/pricing/
**Pilot:** https://ehabmahmoudramadan-crypto.github.io/metrichub/pilot/

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 14 (App Router, static export) |
| Language | TypeScript |
| Styling | Tailwind CSS 3.4, design tokens in `:root` |
| Components | shadcn-style Radix primitives in `components/ui` |
| Motion | Framer Motion 11, CSS transitions, skeleton loading |
| Charts | Recharts 2.13 |
| Drag and drop | dnd-kit |
| Sheets | SheetJS (`xlsx`) |
| PDF | jsPDF + jspdf-autotable |
| Backend | Supabase Postgres, Auth and Row Level Security |

## Pages

Overview · Workspaces · Data Sources · Connectors · Dashboards · Dashboard Builder · Reports · Scheduled Reports · Alerts · Data Health · Clients · Settings

Plus `/login`, `/pricing`, `/pilot` and the read-only `/share/?t=<token>`.

## Run locally

```bash
npm install
cp .env.example .env.local        # the two public Supabase values
npm run dev                       # http://localhost:3000
```

Static bundle:

```bash
NEXT_PUBLIC_BASE_PATH=/metrichub npm run build
```

## Schema

`sql/01_schema.sql`, `sql/02_policies.sql`, `sql/03_seed.sql`, `sql/04_content.sql`. Tenant isolation is enforced in Postgres with RLS on `org_id`; the read-only share link goes through the `mh_public_dashboard` security-definer function and never exposes a table.

## Demo

`demo@metrichub.app` / `MetricHub2026!` — owner of Northline Analytics, four client workspaces and 120 days of rows.
Second tenant for the isolation check: `rival@metrichub.app` / `RivalPass2026!`.
