import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthValue } from '@/auth/AuthProvider';
import type { Locale } from '@/domain/format';
import { LanguageProvider } from '@/i18n/useT';
import { LandingView } from '@/views/LandingView';

vi.mock('react-router', () => ({
  Link: (props: { to: string; className?: string; children?: ReactNode }) =>
    createElement('a', { href: props.to, className: props.className }, props.children),
  useLocation: () => ({ pathname: '/' }),
  useNavigate: () => () => undefined,
  useSearchParams: () => [new URLSearchParams('')],
}));

const auth = (enabled: boolean, signedIn: boolean, cognito = true): AuthValue => ({
  enabled,
  ready: true,
  user: signedIn
    ? ({ profile: { sub: 'u' }, expired: false, access_token: 't' } as unknown as AuthValue['user'])
    : null,
  token: () => (signedIn ? 't' : null),
  signIn: () => undefined,
  passwordSignIn: cognito ? async () => undefined : null,
  signOut: () => undefined,
  account: null,
  reloadAccount: () => undefined,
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
    expect(html).toContain('href="/simulation/select"'); // no server: runs come from files
    expect(html).not.toContain('Sign in');
  });

  it('signed out with sign-in configured: explore as a guest, or Sign in goes to the form on the page', () => {
    const html = render(auth(true, false));
    expect(html).toContain('href="#sign-in"');
    expect(html).toContain('id="sign-in"');
    expect(html).not.toContain('href="/simulation/run"');
    // ADR 0028: the guest entry opens the showcase runs (header and hero).
    expect(html.match(/href="\/simulation\/select"/g)?.length).toBe(2);
    expect(html).toContain('Explore as a guest');
    expect(html).not.toContain('id="invite-title"');
    expect(html).toContain('Sign in for more features');
    expect(html).toContain('Explore the dashboard as a guest');
    expect(html).toContain('id="sign-in-email"');
    expect(html).toContain('autoComplete="current-password"');
    // Submit stays locked until email and password are filled in.
    expect(html).toMatch(/<button type="submit" disabled=""/);
  });

  it('sign-in form: show-password toggle, remember me, names the password manager recognises', () => {
    const html = render(auth(true, false));
    expect(html).toContain(
      'aria-label="Show password" aria-pressed="false" aria-controls="sign-in-password"',
    );
    expect(html).toContain('name="email"');
    expect(html).toMatch(/id="sign-in-password" type="password"[^>]*name="password"/);
    expect(html).toMatch(/type="checkbox"[^>]*name="remember"/);
    expect(html).toContain('Remember me on this computer');
    expect(render(auth(true, false), 'fr')).toContain('Se souvenir de moi sur cet ordinateur');
  });

  it('the form is there before the provider is ready (static prerender), as on every stack', () => {
    const html = render(auth(true, false, false));
    expect(html).toContain('id="sign-in-email"');
    expect(html).toContain('id="sign-in-password"');
  });

  it('signed in: opens the dashboard; French texts', () => {
    expect(render(auth(true, true))).toContain('href="/simulation/run"');
    expect(render(auth(false, false), 'fr')).toContain('Ouvrir le tableau de bord');
  });
});
