import * as React from 'react';

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mh-card flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {Icon && (
        <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-primary">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <p className="text-[14px] font-semibold text-ink">{title}</p>
      <p className="max-w-sm text-[12.5px] leading-relaxed text-muted">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
