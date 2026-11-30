import type { AuthValue } from '@/auth/AuthProvider';
import { ROUTES } from './nav';

/** Pages that show a dataset's results: without one they redirect to Select (`RequireDataset`). */
export const NEEDS_DATASET: ReadonlySet<string> = new Set([
  ROUTES.algorithms,
  ROUTES.algorithm,
  ROUTES.instances,
  ROUTES.instance,
  ROUTES.correlation,
  ROUTES.compareAlgorithms,
  ROUTES.compareEnvironments,
]);

type Account = Pick<AuthValue, 'enabled' | 'ready' | 'user' | 'account'>;

/** Signed out on a site with sign-in, known for sure (the stored session has been read). */
const isGuest = (auth: Account) => auth.enabled && auth.ready && !auth.user;

/**
 * Why a menu entry is off (i18n `nav.why.*`), or null when it is open. What is not known yet (session, account, saved
 * runs) blocks nothing, so a lock never flashes; nor does an account the server could not tell: the server decides.
 */
export function navBlock(
  href: string,
  auth: Account,
  runs: { ready: boolean; active: unknown },
): 'guest' | 'viewer' | 'dataset' | null {
  if (NEEDS_DATASET.has(href)) return runs.ready && !runs.active ? 'dataset' : null;
  if (href !== ROUTES.create) return null;
  if (isGuest(auth)) return 'guest';
  return auth.user && auth.account?.type === 'viewer' ? 'viewer' : null;
}

/** Where the dashboard starts: a guest chooses a showcase run first, everyone else sees the active dataset. */
export const dashboardHome = (auth: Account): string => (isGuest(auth) ? ROUTES.select : ROUTES.active);
