'use client';

import { User, UserManager } from 'oidc-client-ts';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { serverEnabled } from '@/api/client';
import { CognitoError, cognitoPool, signInWithPassword, type CognitoTokens } from '@/auth/cognito';
import { ROUTES } from '@/lib/nav';

export interface AuthValue {
  /** False when NEXT_PUBLIC_API_BASE is unset: every server feature renders nothing (plan P9). */
  enabled: boolean;
  /** False until the stored session (or the login callback) has been read. */
  ready: boolean;
  user: User | null;
  /** Bearer token for the API, null when signed out or expired (silent renew is off: sign in again). */
  token: () => string | null;
  /** Sign in, then open `returnTo` (a path; default: the Run page, the callback URL). */
  signIn: (returnTo?: string) => void;
  /**
   * Sign in from the landing-page form (Cognito SRP), then open `returnTo`. 'newPassword': an admin-created user must
   * choose a password first (call again with it). Throws a CognitoError (or a TypeError when the provider is down).
   * Cognito issuer: SRP; any other issuer (local mock OIDC): the password grant. Null when sign-in is off.
   */
  passwordSignIn:
    | ((
        email: string,
        password: string,
        newPassword?: string,
        returnTo?: string,
      ) => Promise<'newPassword' | void>)
    | null;
  /** Sign out (ends the provider session too), then the landing page. */
  signOut: () => void;
}

export const AuthContext = createContext<AuthValue | null>(null);

/** Code + PKCE against NEXT_PUBLIC_OIDC_ISSUER (mock-oauth2-server locally, Cognito managed login on AWS, plan §9). */
function makeManager(): UserManager {
  const origin = window.location.origin;
  return new UserManager({
    authority: process.env.NEXT_PUBLIC_OIDC_ISSUER ?? '',
    client_id: process.env.NEXT_PUBLIC_OIDC_CLIENT_ID ?? '',
    redirect_uri: `${origin}${ROUTES.simulation}/`,
    post_logout_redirect_uri: `${origin}/`,
    response_type: 'code',
    scope: 'openid',
    automaticSilentRenew: false,
    // userStore: the default WebStorageStateStore on sessionStorage (never localStorage, plan §9).
  });
}

/**
 * Local stack only (a non-Cognito issuer, mock-oauth2-server): the form signs in with the OAuth password grant, so the
 * landing page has the same form locally as on AWS. A refused login reads as wrong credentials.
 */
async function passwordGrant(email: string, password: string): Promise<CognitoTokens> {
  const issuer = (process.env.NEXT_PUBLIC_OIDC_ISSUER ?? '').replace(/\/$/, '');
  const meta = await fetch(`${issuer}/.well-known/openid-configuration`).then((r) => r.json());
  const res = await fetch(meta.token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'password',
      username: email,
      password,
      client_id: process.env.NEXT_PUBLIC_OIDC_CLIENT_ID ?? '',
      scope: 'openid',
    }),
  });
  const t = await res.json().catch(() => ({}));
  if (!res.ok || !t.access_token) {
    const err = new CognitoError(String(t.error_description ?? t.error ?? res.statusText));
    err.name = res.status === 400 || res.status === 401 ? 'NotAuthorizedException' : 'Error';
    throw err;
  }
  // No id_token (scope without openid): the access token carries the same subject.
  return {
    AccessToken: t.access_token,
    IdToken: t.id_token ?? t.access_token,
    RefreshToken: t.refresh_token,
    ExpiresIn: t.expires_in ?? 3600,
  };
}

// One exchange per page load: a code is single-use, and React StrictMode (dev) runs the effect twice.
let callback: Promise<User> | undefined;

export function AuthProvider({ children }: { children: ReactNode }) {
  const enabled = serverEnabled();
  // Browser only (the static prerender has no window); the manager itself is never rendered.
  const [manager] = useState<UserManager | null>(() =>
    enabled && typeof window !== 'undefined' ? makeManager() : null,
  );
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!enabled);
  const router = useRouter();

  useEffect(() => {
    if (!manager) return;
    const mgr = manager;
    const url = new URL(window.location.href);
    const isCallback = url.searchParams.has('code') && url.searchParams.has('state');
    const restore = isCallback
      ? (callback ??= mgr
          .signinRedirectCallback()
          .finally(() => window.history.replaceState(null, '', url.pathname)))
      : mgr.getUser();
    restore
      .then((u) => {
        setUser(u && !u.expired ? u : null);
        // The page the sign-in started from asked to go on to another one (landing → dashboard).
        if (isCallback && u && typeof u.state === 'string' && u.state.startsWith('/'))
          router.replace(u.state);
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true));
    const onUnload = () => setUser(null);
    mgr.events.addUserUnloaded(onUnload);
    return () => mgr.events.removeUserUnloaded(onUnload);
  }, [manager, router]);

  const signIn = useCallback(
    // Buttons pass their click event: only a path is a return target.
    (returnTo?: unknown) =>
      void manager?.signinRedirect(typeof returnTo === 'string' ? { state: returnTo } : undefined),
    [manager],
  );
  const signOut = useCallback(() => {
    if (!manager) return;
    setUser(null);
    const home = `${window.location.origin}/`;
    const logout = process.env.NEXT_PUBLIC_OIDC_LOGOUT_URL;
    if (logout) {
      // Cognito publishes no end_session_endpoint: its /logout ends the hosted sign-in session, then returns home.
      const query = new URLSearchParams({
        client_id: process.env.NEXT_PUBLIC_OIDC_CLIENT_ID ?? '',
        logout_uri: home,
      });
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- external Cognito URL
      void manager.removeUser().finally(() => (window.location.href = `${logout}?${query}`));
      return;
    }
    // The provider's end-session endpoint returns to post_logout_redirect_uri (home); without one, forget the
    // local session and go home.
    manager.signoutRedirect().catch(() => manager.removeUser().finally(() => router.replace('/')));
  }, [manager, router]);
  const token = useCallback(() => (user && !user.expired ? user.access_token : null), [user]);

  const [pool] = useState(() =>
    enabled
      ? cognitoPool(process.env.NEXT_PUBLIC_OIDC_ISSUER ?? '', process.env.NEXT_PUBLIC_OIDC_CLIENT_ID ?? '')
      : null,
  );
  const passwordSignIn = useMemo<AuthValue['passwordSignIn']>(
    () =>
      manager &&
      (async (email, password, newPassword, returnTo = ROUTES.simulation) => {
        const tokens = pool
          ? await signInWithPassword(pool, email, password, newPassword)
          : await passwordGrant(email, password);
        if (tokens === 'newPassword') return tokens;
        // Stored like a redirect sign-in (same sessionStorage key), so token(), expiry and sign-out work unchanged.
        const payload = atob(tokens.IdToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
        const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(payload, (c) => c.charCodeAt(0))));
        const u = new User({
          id_token: tokens.IdToken,
          access_token: tokens.AccessToken,
          refresh_token: tokens.RefreshToken,
          token_type: 'Bearer',
          profile: claims,
          expires_at: Math.floor(Date.now() / 1000) + tokens.ExpiresIn,
        });
        await manager.storeUser(u);
        setUser(u);
        router.push(returnTo);
      }),
    [manager, router, pool],
  );

  const value = useMemo<AuthValue>(
    () => ({ enabled, ready, user, token, signIn, passwordSignIn, signOut }),
    [enabled, ready, user, token, signIn, passwordSignIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Outside an AuthProvider (tests of other views): the server features are off. */
const OFF: AuthValue = {
  enabled: false,
  ready: true,
  user: null,
  token: () => null,
  signIn: () => undefined,
  passwordSignIn: null,
  signOut: () => undefined,
};

export function useAuth(): AuthValue {
  return useContext(AuthContext) ?? OFF;
}
