import { describe, expect, it } from 'vitest';
import { ROUTES } from '@/lib/nav';
import { PAGES } from '@/routes';

describe('routes', () => {
  it('every ROUTES path has a page in the router', () => {
    expect(Object.keys(PAGES).sort()).toEqual(Object.values(ROUTES).sort());
  });
});
