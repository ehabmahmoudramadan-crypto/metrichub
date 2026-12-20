'use client';

import * as React from 'react';
import { Toaster } from 'sonner';
import { HubProvider } from '@/lib/store';
import { TooltipProvider } from '@/components/ui/tooltip';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <HubProvider>
      <TooltipProvider delayDuration={200}>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast: 'rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-pop',
              title: 'text-sm font-semibold',
              description: 'text-xs text-[var(--muted)]',
            },
          }}
        />
      </TooltipProvider>
    </HubProvider>
  );
}
