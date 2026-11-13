'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

import { queryClient } from '@/lib/query-client';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {/* Sans lui, les toast() de l'app ne s'affichent pas */}
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
