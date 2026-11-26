import { useEffect } from 'react';
import { ROUTES } from '@/lib/nav';

/**
 * A page that moved: replaces the address with the new one, keeping the query (`?id=`) and the #fragment. On the live
 * site CloudFront answers these addresses with a 301 first; this covers the dev server and `vite preview`.
 */
export function MovedTo({ to }: { to: keyof typeof ROUTES }) {
  useEffect(() => {
    window.location.replace(`${ROUTES[to]}/${window.location.search}${window.location.hash}`);
  }, [to]);
  return null;
}
