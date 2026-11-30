import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { RequireDataset } from '@/components/RequireDataset';
import { LanguageProvider } from '@/i18n/useT';
import { NEEDS_DATASET } from '@/lib/access';
import { ROUTES } from '@/lib/nav';
import { PAGES } from '@/routes';
import { RunsProvider } from '@/state/RunsProvider';
import { loadFixture } from '../helpers';

describe('routes', () => {
  it('every ROUTES path has a page in the router', () => {
    expect(Object.keys(PAGES).sort()).toEqual(Object.values(ROUTES).sort());
  });

  it('every Algorithms, Instances and Compare page needs a dataset, and no other page does', () => {
    expect([...NEEDS_DATASET].sort()).toEqual(
      Object.values(ROUTES)
        .filter((path) => /^\/(algorithms|instances|compare)\b/.test(path))
        .sort(),
    );
    expect(NEEDS_DATASET.size).toBe(7);
  });

  it('a page that needs a dataset shows nothing of itself without one, and a skeleton until the saved runs are read', () => {
    const page = (runs?: Parameters<typeof RunsProvider>[0]['initial']) =>
      renderToStaticMarkup(
        <MemoryRouter initialEntries={['/algorithms']}>
          <LanguageProvider initial="en">
            <RunsProvider initial={runs}>
              <RequireDataset>results</RequireDataset>
            </RunsProvider>
          </LanguageProvider>
        </MemoryRouter>,
      );
    expect(page([loadFixture('python')])).toBe('results');
    expect(page([])).not.toContain('results');
    expect(page(undefined)).toContain('Loading…');
    expect(page(undefined)).not.toContain('results');
  });
});
