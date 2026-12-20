import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[var(--primary-soft)] text-primary',
        navy: 'border-transparent bg-[var(--primary-soft)] text-ink',
        accent: 'border-transparent bg-secondary-50 text-secondary',
        warning: 'border-transparent bg-warning-50 text-warning-600',
        success: 'border-transparent bg-success-50 text-success-600',
        danger: 'border-transparent bg-danger-soft text-danger',
        outline: 'border-[var(--border)] bg-surface text-muted',
        muted: 'border-transparent bg-[#F1F5F9] dark:bg-[#1B2B42] text-muted',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
