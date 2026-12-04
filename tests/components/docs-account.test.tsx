import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthValue } from '@/auth/AuthProvider';
import { LanguageProvider } from '@/i18n/useT';
import { RunsProvider } from '@/state/RunsProvider';
import { DocsView } from '@/views/DocsView';

vi.mock('react-router', () => ({
  Link: (props: { to: string; className?: string; children?: ReactNode }) =>
    createElement('a', { href: props.to, className: props.className }, props.children),
  useLocation: () => ({ pathname: '/docs', hash: '#account-types' }),
  useNavigate: () => () => undefined,
  useSearchParams: () => [new URLSearchParams('')],
}));

const docs = (auth: Partial<AuthValue>) =>
  renderToStaticMarkup(
    <LanguageProvider initial="en">
      <AuthContext.Provider
        value={{ enabled: true, user: {}, reloadAccount: () => undefined, ...auth } as AuthValue}
      >
        <RunsProvider initial={[]}>
          <DocsView />
        </RunsProvider>
      </AuthContext.Provider>
    </LanguageProvider>,
  );

describe('account table, signed in', () => {
  it('marks the reader type once GET /me answers', () => {
    const html = docs({ account: { type: 'premium' } as AuthValue['account'] });
    expect(html).toMatch(/Premium<\/span><span[^>]*>Your type<\/span>/);
    expect(html).not.toContain('did not load');
  });

  it('says why no column is marked when GET /me failed, and offers to try again', () => {
    const html = docs({ account: null });
    expect(html).toContain('Your account type did not load');
    expect(html).toMatch(/<button type="button"[^>]*>Try again<\/button>/);
    expect(html).not.toContain('Your type');
  });

  it('shows nothing extra while GET /me is loading', () => {
    const html = docs({ account: undefined });
    expect(html).not.toContain('did not load');
    expect(html).not.toContain('Your type');
  });
});
