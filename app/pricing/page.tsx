import Link from 'next/link';
import { Check } from 'lucide-react';
import { Logo } from '@/components/logo';

const PLANS = [
  {
    name: 'Free',
    price: '0',
    blurb: 'One client, one dashboard, to see if the shape fits.',
    features: ['1 client workspace', '2 data sources', '1 dashboard, 6 widgets', 'CSV and Excel import', 'Manual PDF and CSV export'],
    cta: 'Start free',
    href: '/login/',
  },
  {
    name: 'Pro',
    price: '49',
    blurb: 'For a small agency running a handful of accounts.',
    features: ['10 client workspaces', 'Unlimited sources', 'Unlimited dashboards and layouts', 'Scheduled PDF reports', 'Alerts on 6 rules', 'Read-only client links'],
    cta: 'Start the 14-day pilot',
    href: '/pilot/',
    featured: true,
  },
  {
    name: 'Business',
    price: '149',
    blurb: 'For an agency with a reporting team and white-label clients.',
    features: ['Unlimited workspaces', 'White-label reports and portal', 'Agency logo and colours', 'Roles and permissions', 'Audit log', 'Priority support'],
    cta: 'Talk to us',
    href: '/pilot/',
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-5">
        <Link href="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-3 text-[12.5px]">
          <Link href="/login/" className="text-muted hover:text-ink">
            Sign in
          </Link>
          <Link href="/pilot/" className="rounded-lg bg-primary px-3 py-2 font-medium text-white hover:bg-primary-hover">
            Start a pilot
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16 pt-8">
        <div className="max-w-2xl">
          <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.025em] text-ink">Pricing that follows the number of clients you report on</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            Every plan includes the same data pipeline: connectors, import with validation, dashboards, reports and alerts. You pay for clients and white-label, not for rows.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLANS.map((plan) => (
            <div key={plan.name} className={`mh-card flex flex-col p-5 ${plan.featured ? 'ring-2 ring-primary' : ''}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink">{plan.name}</h2>
                {plan.featured && <span className="rounded-md bg-[var(--primary-soft)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">Most chosen</span>}
              </div>
              <p className="mt-1 min-h-[36px] text-[12px] leading-relaxed text-muted">{plan.blurb}</p>
              <p className="mt-3 flex items-end gap-1">
                <span className="text-[30px] font-semibold leading-none tracking-[-0.03em] text-ink">${plan.price}</span>
                <span className="pb-1 text-[11.5px] text-muted">/ month</span>
              </p>
              <ul className="mt-4 flex-1 space-y-1.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-1.5 text-[12px] leading-relaxed text-ink">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-positive" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.href}
                className={`mt-5 inline-flex h-10 items-center justify-center rounded-lg text-[12.5px] font-medium ${plan.featured ? 'bg-primary text-white hover:bg-primary-hover' : 'border border-[var(--border)] text-ink hover:bg-[#F5F8FC] dark:hover:bg-[#1B2B42]'}`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        <p className="mt-4 text-[11px] text-muted">
          Introductory pricing for the first pilot clients, billed monthly, cancel any time. Prices are shown in US dollars and exclude tax.
        </p>

        <section className="mh-card mt-8 p-5">
          <h2 className="text-[15px] font-semibold text-ink">What a pilot includes</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { title: 'Week 1', body: 'We connect your sources, import your history and build the first dashboard for one client.' },
              { title: 'Week 2', body: 'Scheduled reports go to your client with your logo, and alerts are set on the numbers that matter.' },
              { title: 'After', body: 'You keep the workspace. If it earns its place, the plan moves to monthly billing.' },
            ].map((s) => (
              <div key={s.title} className="rounded-xl border border-[var(--border)] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">{s.title}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
