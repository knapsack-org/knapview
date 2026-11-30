import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './globals.css';
import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { PageSkeleton } from '@/components/bits';
import { Providers } from '@/components/Providers';
import { AppRoutes } from '@/routes';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Providers>
        <Suspense fallback={<PageSkeleton />}>
          <AppRoutes />
        </Suspense>
      </Providers>
    </BrowserRouter>
  </StrictMode>,
);
