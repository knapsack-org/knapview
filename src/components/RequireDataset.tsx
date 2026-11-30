import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { PageSkeleton } from '@/components/bits';
import { ROUTES } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';

/**
 * A page that needs a dataset: without one it redirects to Select, which says why. It waits for the runs saved in this
 * browser first, so a reload stays on its page; `replace` keeps the blocked page out of the history (Back never loops).
 */
export function RequireDataset({ children }: { children: ReactNode }) {
  const { ready, active } = useRuns();
  if (!ready) return <PageSkeleton />;
  if (!active) return <Navigate to={ROUTES.select} replace state={{ needsDataset: true }} />;
  return children;
}
