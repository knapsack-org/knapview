import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthValue } from '@/auth/AuthProvider';
import type { Locale } from '@/domain/format';
import { LanguageProvider } from '@/i18n/useT';
import { LandingView } from '@/views/LandingView';

vi.mock('next/link', () => ({
  default: (props: { href: string; className?: string; children?: ReactNode }) =>
    createElement('a', { href: props.href, className: props.className }, props.children),
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: () => undefined, replace: () => undefined }),
  useSearchParams: () => new URLSearchParams(''),
}));

const auth = (enabled: boolean, signedIn: boolean): AuthValue => ({
  enabled,
  ready: true,
  user: signedIn
    ? ({ profile: { sub: 'u' }, expired: false, access_token: 't' } as unknown as AuthValue['user'])
    : null,
  token: () => (signedIn ? 't' : null),
  signIn: () => undefined,
  signOut: () => undefined,
});

const render = (a: AuthValue, locale: Locale = 'en') =>
  renderToStaticMarkup(
    <LanguageProvider initial={locale}>
      <AuthContext.Provider value={a}>
        <LandingView />
      </AuthContext.Provider>
    </LanguageProvider>,
  );

describe('landing page', () => {
  it('hero, five features and the invite; no sign-in where sign-in is not configured', () => {
    const html = render(auth(false, false));
    expect(html).toContain('id="hero-title"');
    expect(html.match(/<li /g)).toHaveLength(5);
    expect(html).toContain('href="/load"');
    expect(html).not.toContain('Sign in');
  });

  it('signed out with sign-in configured: Sign in instead of the dashboard link', () => {
    const html = render(auth(true, false));
    expect(html).toContain('Sign in');
    expect(html).not.toContain('href="/load"');
    expect(html).toContain('Sign in with your account');
  });

  it('signed in: opens the dashboard; French texts', () => {
    expect(render(auth(true, true))).toContain('href="/load"');
    expect(render(auth(false, false), 'fr')).toContain('Ouvrir le tableau de bord');
  });
});
