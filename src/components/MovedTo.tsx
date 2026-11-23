'use client';

import { useEffect } from 'react';
import { ROUTES } from '@/lib/nav';

/**
 * A page that moved: replaces the address with the new one, keeping the query (`?id=`) and the #fragment. Takes the
 * route's name, not its path: ROUTES lives in a client module, so a server page cannot read its values.
 */
export function MovedTo({ to }: { to: keyof typeof ROUTES }) {
  useEffect(() => {
    window.location.replace(`${ROUTES[to]}/${window.location.search}${window.location.hash}`);
  }, [to]);
  return null;
}
