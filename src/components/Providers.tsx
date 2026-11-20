'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/auth/AuthProvider';
import { LanguageProvider } from '@/i18n/useT';
import { RunsProvider } from '@/state/RunsProvider';
import { Shell } from './Shell';

/** Client-side shell: language, sign-in (server features only), loaded runs, side menu and top bar. Everything below it runs in the browser only. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <LanguageProvider>
      <AuthProvider>
        <RunsProvider>
          <Shell>{children}</Shell>
        </RunsProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
