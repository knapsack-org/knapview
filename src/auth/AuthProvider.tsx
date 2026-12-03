import { User, UserManager, type StateStore } from 'oidc-client-ts';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { makeApi, serverEnabled } from '@/api/client';
import type { MeResponse } from '@/api/types';
import {
  CognitoError,
  cognitoPool,
  refreshSession,
  revokeToken,
  signInWithPassword,
  type CognitoTokens,
} from '@/auth/cognito';
import { ROUTES, useNavigate } from '@/lib/nav';
import { clearRunDraft } from '@/state/run-draft';

export interface PasswordSignInOptions {
  /** Answer to Cognito's new-password challenge (admin-created users). */
  newPassword?: string;
  /** Keep the session in localStorage and renew it from the refresh token, across browser restarts (ADR 0021). */
  remember?: boolean;
  /** Page to open once signed in (default: the Create page, the callback URL). */
  returnTo?: string;
}

export interface AuthValue {
  /** False when VITE_API_BASE is unset: every server feature renders nothing (plan P9). */
  enabled: boolean;
  /** False until the stored session (or the login callback) has been read. */
  ready: boolean;
  user: User | null;
  /** Bearer token for the API, null when signed out or expired (only a remembered session renews itself). */
  token: () => string | null;
  /** Sign in, then open `returnTo` (a path; default: the Run page, the callback URL). */
  signIn: (returnTo?: string) => void;
  /**
   * Sign in from the landing-page form (Cognito SRP), then open `returnTo`. 'newPassword': an admin-created user must
   * choose a password first (call again with it). Throws a CognitoError (or a TypeError when the provider is down).
   * Cognito issuer: SRP; any other issuer (local mock OIDC): the password grant. Null when sign-in is off.
   */
  passwordSignIn:
    | ((email: string, password: string, options?: PasswordSignInOptions) => Promise<'newPassword' | void>)
    | null;
  /** Sign out (ends the provider session too), then the landing page. */
  signOut: () => void;
  /**
   * The signed-in user's account type, rules and credits (`GET /me`, ADR 0028): undefined while loading, null when
   * signed out (a guest) or when the server could not tell.
   */
  account: MeResponse | null | undefined;
  /** Read `GET /me` again (after a run: the credits changed). */
  reloadAccount: () => void;
}

export const AuthContext = createContext<AuthValue | null>(null);

export const REMEMBER_KEY = 'kbv.remember';
const remembered = () => localStorage.getItem(REMEMBER_KEY) === '1';

/**
 * Where oidc-client-ts keeps the signed-in user: sessionStorage (plan §9), or localStorage when "remember me" was
 * ticked (ADR 0021). Reads both; a write clears the other one, so an older remembered session cannot come back.
 */
export const userStore: StateStore = {
  set: async (key, value) => {
    const [to, other] = remembered() ? [localStorage, sessionStorage] : [sessionStorage, localStorage];
    to.setItem(key, value);
    other.removeItem(key);
  },
  get: async (key) => sessionStorage.getItem(key) ?? localStorage.getItem(key),
  remove: async (key) => {
    const value = sessionStorage.getItem(key) ?? localStorage.getItem(key);
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
    return value;
  },
  getAllKeys: async () => [...new Set([...Object.keys(sessionStorage), ...Object.keys(localStorage)])],
};

/** Code + PKCE against VITE_OIDC_ISSUER (mock-oauth2-server locally, Cognito managed login on AWS, plan §9). */
function makeManager(): UserManager {
  const origin = window.location.origin;
  return new UserManager({
    authority: import.meta.env.VITE_OIDC_ISSUER ?? '',
    client_id: import.meta.env.VITE_OIDC_CLIENT_ID ?? '',
    redirect_uri: `${origin}${ROUTES.create}/`,
    post_logout_redirect_uri: `${origin}/`,
    response_type: 'code',
    scope: 'openid',
    automaticSilentRenew: false,
    userStore,
  });
}

/**
 * Local stack only (a non-Cognito issuer, mock-oauth2-server): the form signs in with the OAuth password grant (and
 * renews with the refresh-token grant), so the landing page has the same form locally as on AWS. A refused login
 * reads as wrong credentials.
 */
async function mockGrant(params: Record<string, string>): Promise<CognitoTokens> {
  const issuer = (import.meta.env.VITE_OIDC_ISSUER ?? '').replace(/\/$/, '');
  const meta = await fetch(`${issuer}/.well-known/openid-configuration`).then((r) => r.json());
  const res = await fetch(meta.token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      ...params,
      client_id: import.meta.env.VITE_OIDC_CLIENT_ID ?? '',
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
    RefreshToken: t.refresh_token ?? params.refresh_token,
    ExpiresIn: t.expires_in ?? 3600,
  };
}

/** An oidc-client-ts User from API tokens, stored like a redirect sign-in, so token(), expiry and sign-out work unchanged. */
function userFromTokens(tokens: CognitoTokens): User {
  const payload = atob(tokens.IdToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
  const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(payload, (c) => c.charCodeAt(0))));
  return new User({
    id_token: tokens.IdToken,
    access_token: tokens.AccessToken,
    refresh_token: tokens.RefreshToken,
    token_type: 'Bearer',
    profile: claims,
    expires_at: Math.floor(Date.now() / 1000) + tokens.ExpiresIn,
  });
}

// One exchange per page load: a code is single-use, and React StrictMode (dev) runs the effect twice.
let callback: Promise<User> | undefined;

export function AuthProvider({ children }: { children: ReactNode }) {
  const enabled = serverEnabled();
  // Browser only (the static prerender has no window); the manager itself is never rendered.
  const [manager] = useState<UserManager | null>(() =>
    enabled && typeof window !== 'undefined' ? makeManager() : null,
  );
  const [pool] = useState(() =>
    enabled
      ? cognitoPool(import.meta.env.VITE_OIDC_ISSUER ?? '', import.meta.env.VITE_OIDC_CLIENT_ID ?? '')
      : null,
  );
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!enabled);
  const navigate = useNavigate();

  /** Fresh tokens for a remembered session; on failure (refresh token expired or revoked) the session is forgotten. */
  const renew = useCallback(
    async (u: User): Promise<User | null> => {
      if (!manager || !u.refresh_token) return null;
      try {
        const tokens = pool
          ? await refreshSession(pool, u.refresh_token)
          : await mockGrant({ grant_type: 'refresh_token', refresh_token: u.refresh_token });
        const next = userFromTokens(tokens);
        await manager.storeUser(next);
        return next;
      } catch {
        localStorage.removeItem(REMEMBER_KEY);
        await manager.removeUser();
        return null;
      }
    },
    [manager, pool],
  );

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
      .then(async (u) => {
        // A remembered session outlives its 60-minute tokens: renew them on the next visit.
        const current = u?.expired && remembered() ? await renew(u) : u;
        setUser(current && !current.expired ? current : null);
        // The page the sign-in started from may ask to go on to another one (landing → dashboard). Otherwise the
        // router still holds the ?code=&state= address that replaceState removed: give it the clean one.
        if (isCallback)
          navigate(
            u && typeof u.state === 'string' && u.state.startsWith('/') ? u.state : url.pathname,
            true,
          );
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true));
    const onUnload = () => setUser(null);
    mgr.events.addUserUnloaded(onUnload);
    return () => mgr.events.removeUserUnloaded(onUnload);
  }, [manager, navigate, renew]);

  // While a remembered session is open, renew its tokens a minute before they expire.
  useEffect(() => {
    if (!user?.refresh_token || user.expires_in === undefined || !remembered()) return;
    const id = setTimeout(() => void renew(user).then(setUser), Math.max(0, user.expires_in - 60) * 1000);
    return () => clearTimeout(id);
  }, [user, renew]);

  const signIn = useCallback(
    // Buttons pass their click event: only a path is a return target.
    (returnTo?: unknown) =>
      void manager?.signinRedirect(typeof returnTo === 'string' ? { state: returnTo } : undefined),
    [manager],
  );
  // Signed out, by the user or by an expired session: the run form kept in memory goes too.
  useEffect(() => {
    if (ready && !user) clearRunDraft();
  }, [ready, user]);

  const signOut = useCallback(() => {
    if (!manager) return;
    const refresh = user?.refresh_token;
    setUser(null);
    localStorage.removeItem(REMEMBER_KEY);
    // A refresh token stays valid for days: revoke it, so a copy left in the browser cannot sign in again.
    const revoked = pool && refresh ? revokeToken(pool, refresh).catch(() => undefined) : Promise.resolve();
    const home = `${window.location.origin}/`;
    const logout = import.meta.env.VITE_OIDC_LOGOUT_URL;
    if (logout) {
      // Cognito publishes no end_session_endpoint: its /logout ends the hosted sign-in session, then returns home.
      const query = new URLSearchParams({
        client_id: import.meta.env.VITE_OIDC_CLIENT_ID ?? '',
        logout_uri: home,
      });
      void revoked
        .then(() => manager.removeUser())
        .finally(() => (window.location.href = `${logout}?${query}`));
      return;
    }
    // The provider's end-session endpoint returns to post_logout_redirect_uri (home); without one, forget the
    // local session and go home.
    void revoked.then(() =>
      manager.signoutRedirect().catch(() => manager.removeUser().finally(() => navigate('/', true))),
    );
  }, [manager, navigate, user, pool]);
  const token = useCallback(() => (user && !user.expired ? user.access_token : null), [user]);

  // The answer is kept with the user it was read for, so a new sign-in never shows the previous user's account.
  const [fetched, setFetched] = useState<{ for: User; value: MeResponse | null } | null>(null);
  const [accountVersion, setAccountVersion] = useState(0);
  const reloadAccount = useCallback(() => setAccountVersion((v) => v + 1), []);
  useEffect(() => {
    if (!enabled || !user) return;
    let current = true;
    makeApi(token)
      .me()
      .then(
        (me) => current && setFetched({ for: user, value: me }),
        () => current && setFetched({ for: user, value: null }), // an older server has no GET /me: unknown
      );
    return () => {
      current = false;
    };
  }, [enabled, user, token, accountVersion]);
  const account = !enabled || !user ? null : fetched?.for === user ? fetched.value : undefined;

  const passwordSignIn = useMemo<AuthValue['passwordSignIn']>(
    () =>
      manager &&
      (async (email, password, { newPassword, remember = false, returnTo = ROUTES.create } = {}) => {
        const tokens = pool
          ? await signInWithPassword(pool, email, password, newPassword)
          : await mockGrant({ grant_type: 'password', username: email, password });
        if (tokens === 'newPassword') return tokens;
        // Set before storeUser: userStore picks the storage from it.
        if (remember) localStorage.setItem(REMEMBER_KEY, '1');
        else localStorage.removeItem(REMEMBER_KEY);
        const u = userFromTokens(tokens);
        await manager.storeUser(u);
        setUser(u);
        navigate(returnTo);
      }),
    [manager, navigate, pool],
  );

  const value = useMemo<AuthValue>(
    () => ({ enabled, ready, user, token, signIn, passwordSignIn, signOut, account, reloadAccount }),
    [enabled, ready, user, token, signIn, passwordSignIn, signOut, account, reloadAccount],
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
  account: null,
  reloadAccount: () => undefined,
};

export function useAuth(): AuthValue {
  return useContext(AuthContext) ?? OFF;
}
