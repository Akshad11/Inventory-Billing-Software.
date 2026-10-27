'use client';

import React, { Suspense } from 'react';
import { AppProvider } from '@/context/AppContext';
import { AppShell } from '@/components/layout/AppShell';

export function AppClientProvider({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-50 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-medium text-slate-500">Loading POS System...</p>
            </div>
          </div>
        }
      >
        <AppShell>{children}</AppShell>
      </Suspense>
    </AppProvider>
  );
}
