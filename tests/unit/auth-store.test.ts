import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REMEMBER_KEY, userStore } from '@/auth/AuthProvider';
import { refreshSession } from '@/auth/cognito';

class MemoryStorage {
  private m = new Map<string, string>();
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => void this.m.set(k, v);
  removeItem = (k: string) => void this.m.delete(k);
  keys = () => [...this.m.keys()];
}

describe('remember me: where the signed-in user is kept', () => {
  let local: MemoryStorage;
  let session: MemoryStorage;
  beforeEach(() => {
    local = new MemoryStorage();
    session = new MemoryStorage();
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('unticked: sessionStorage only; ticked: localStorage only; remove clears both', async () => {
    await userStore.set('user', 'a');
    expect([session.getItem('user'), local.getItem('user')]).toEqual(['a', null]);

    local.setItem(REMEMBER_KEY, '1');
    await userStore.set('user', 'b');
    expect([session.getItem('user'), local.getItem('user')]).toEqual([null, 'b']);
    expect(await userStore.get('user')).toBe('b');

    // A later sign-in without "remember me" must not leave the remembered copy behind.
    local.removeItem(REMEMBER_KEY);
    await userStore.set('user', 'c');
    expect([session.getItem('user'), local.getItem('user')]).toEqual(['c', null]);

    expect(await userStore.remove('user')).toBe('c');
    expect(await userStore.get('user')).toBeNull();
  });
});

describe('Cognito refresh', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('REFRESH_TOKEN_AUTH keeps the refresh token Cognito does not return', async () => {
    const fetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ AuthenticationResult: { AccessToken: 'a2', IdToken: 'i2', ExpiresIn: 3600 } }),
    }));
    vi.stubGlobal('fetch', fetch);
    const tokens = await refreshSession({ region: 'eu-west-3', poolId: 'eu-west-3_X', clientId: 'c' }, 'r1');
    expect(tokens).toEqual({ AccessToken: 'a2', IdToken: 'i2', ExpiresIn: 3600, RefreshToken: 'r1' });
    const body = JSON.parse((fetch.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body).toEqual({
      AuthFlow: 'REFRESH_TOKEN_AUTH',
      ClientId: 'c',
      AuthParameters: { REFRESH_TOKEN: 'r1' },
    });
  });
});
