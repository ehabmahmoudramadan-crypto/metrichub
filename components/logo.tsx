import { cn } from '@/lib/utils';

export function Logo({ className, brand }: { className?: string; brand?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary text-white">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M4 19V9" />
          <path d="M9.3 19V5" />
          <path d="M14.7 19v-7" />
          <path d="M20 19V8" />
        </svg>
      </div>
      <span className="text-[15px] font-semibold tracking-tight text-ink">{brand ?? 'MetricHub'}</span>
    </div>
  );
}
