import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/logo';

export default function PilotPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex h-[72px] max-w-5xl items-center justify-between px-5">
        <Link href="/">
          <Logo />
        </Link>
        <Link href="/login/" className="text-[12.5px] text-muted hover:text-ink">
          Sign in
        </Link>
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-16 pt-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.025em] text-ink">Start with one client and 90 days of history</h1>
            <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
              The pilot is the smallest version that proves the product: your real numbers, one dashboard, one report that reaches the client on time.
              No card is needed to start, and nothing is charged until you decide to keep the workspace.
            </p>

            <ol className="mt-6 space-y-3">
              {[
                { title: 'Open the demo workspace', body: 'Sign in with the demo account and look at a seeded agency: four clients, 90 days of rows, dashboards and reports.' },
                { title: 'Send your first source', body: 'A CSV or Excel export from any platform, or a REST endpoint. Import shows what it accepted, what it rejected and which rows it dropped as duplicates.' },
                { title: 'Build the dashboard', body: 'Add KPI cards and charts, drag them into the order the client expects, and save a second layout for the monthly review.' },
                { title: 'Schedule the report', body: 'Choose daily, weekly or monthly, pick the comparison, and the report is generated as a PDF with your agency name on it.' },
              ].map((step, i) => (
                <li key={step.title} className="mh-card flex gap-3 p-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[12px] font-semibold text-primary">{i + 1}</span>
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside className="mh-card h-fit p-5">
            <h2 className="text-[14px] font-semibold text-ink">The pilot, in numbers</h2>
            <ul className="mt-3 space-y-2">
              {[
                '14 days, one client workspace',
                'Your own data, not sample rows',
                'One dashboard and one scheduled report',
                'Cancel by replying to the onboarding email',
              ].map((line) => (
                <li key={line} className="flex items-start gap-2 text-[12px] leading-relaxed text-ink">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-positive" />
                  {line}
                </li>
              ))}
            </ul>
            <Link href="/login/" className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-[12.5px] font-medium text-white hover:bg-primary-hover">
              Open the demo workspace <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <p className="mt-2 text-center text-[10.5px] text-muted">Demo account: demo@metrichub.app · MetricHub2026!</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
