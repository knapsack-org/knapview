'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export { Link, usePathname };

/**
 * Detail pages take their subject from the query string (`/instance?id=96`): the static export has
 * no dynamic route segments because the data is unknown at build time.
 */
export function useQueryParam(name: string): string | null {
  return useSearchParams().get(name);
}

/** Programmatic navigation (clicks on chart marks). */
export function useNavigate(): (href: string) => void {
  const router = useRouter();
  return (href) => router.push(href);
}

export const ROUTES = {
  /** Landing page, outside the dashboard shell. */
  home: '/',
  /** Dataset group: start a run, choose the dataset, the active dataset. */
  create: '/dataset/run',
  select: '/dataset/select',
  active: '/dataset/active',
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
