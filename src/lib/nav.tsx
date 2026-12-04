import { useCallback, type ComponentProps } from 'react';
import {
  Link as RouterLink,
  useLocation,
  useNavigate as useRouterNavigate,
  useSearchParams,
} from 'react-router';

/** Client-side link with the `href` prop the views use. */
export function Link({ href, ...rest }: Omit<ComponentProps<typeof RouterLink>, 'to'> & { href: string }) {
  return <RouterLink to={href} {...rest} />;
}

export const usePathname = (): string => useLocation().pathname;

/** The URL fragment without `#`, decoded (the docs page keeps its category and entry there). */
export const useHash = (): string => decodeURIComponent((useLocation().hash ?? '').slice(1));

/** Detail pages take their subject from the query string (`/instances/details?id=96`): kept so old links still work. */
export function useQueryParam(name: string): string | null {
  return useSearchParams()[0].get(name);
}

/** True after `RequireDataset` sent the reader to Select. */
export function useNeedsDataset(): boolean {
  const state: unknown = useLocation().state;
  return typeof state === 'object' && state !== null && 'needsDataset' in state;
}

/** Programmatic navigation (clicks on chart marks, sign-in returns); `replace` keeps the current entry out of history. */
export function useNavigate(): (href: string, replace?: boolean) => void {
  const navigate = useRouterNavigate();
  return useCallback((href, replace = false) => void navigate(href, { replace }), [navigate]);
}

export const ROUTES = {
  /** Landing page, outside the dashboard shell. */
  home: '/',
  /** Simulation group (was Dataset until 2026-12-03): start a run, choose one, the active one. */
  create: '/simulation/run',
  select: '/simulation/select',
  active: '/simulation/active',
  algorithms: '/algorithms',
  algorithm: '/algorithms/details',
  instances: '/instances',
  instance: '/instances/details',
  correlation: '/instances/correlation',
  compareAlgorithms: '/compare/algorithms',
  compareEnvironments: '/compare/environments',
  settings: '/settings',
  docs: '/docs',
} as const;

export const algorithmHref = (id: string): string => `${ROUTES.algorithm}?id=${encodeURIComponent(id)}`;
export const instanceHref = (id: number): string => `${ROUTES.instance}?id=${id}`;
