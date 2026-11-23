// Cognito sign-in with email and password through USER_SRP_AUTH: the password never leaves the browser, only an SRP
// proof does. Same maths as amazon-cognito-identity-js `AuthenticationHelper` (checked against it in
// tests/unit/cognito.test.ts), written on WebCrypto + BigInt so the static site ships no extra dependency.

// RFC 3526 3072-bit MODP group, g = 2 (Cognito's SRP group).
const N_HEX =
  'FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B139B22514A08798E3404DD' +
  'EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7ED' +
  'EE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3DC2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F' +
  '83655D23DCA3AD961C62F356208552BB9ED529077096966D670C354E4ABC9804F1746C08CA18217C32905E462E36CE3B' +
  'E39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9DE2BCBF6955817183995497CEA956AE515D2261898FA0510' +
  '15728E5A8AAAC42DAD33170D04507A33A85521ABDF1CBA64ECFB850458DBEF0A8AEA71575D060C7DB3970F85A6E1E4C7' +
  'ABF5AE8CDB0933D71E8C94E04A25619DCEE3D2261AD2EE6BF12FFA06D98A0864D87602733EC86A64521F2B18177B200C' +
  'BBE117577A615D6C770988C0BAD946E208E24FA074E5AB3143DB5BFCE0FD108E4B82D120A93AD2CAFFFFFFFFFFFFFFFF';
const N = BigInt(`0x${N_HEX}`);
const G = 2n;

const text = new TextEncoder();
const big = (hex: string) => BigInt(`0x${hex}`);
const mod = (x: bigint) => ((x % N) + N) % N;

/** Even-length hex with a leading 00 when the top bit is set (Java `toByteArray` of a positive value). */
export function padHex(x: bigint): string {
  let hex = x.toString(16);
  if (hex.length % 2) hex = `0${hex}`;
  return /^[89a-f]/i.test(hex) ? `00${hex}` : hex;
}

function hexBytes(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  return out;
}

const toHex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

function concat(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) out.set(p, (at += p.length) - p.length);
  return out;
}

const sha256 = async (data: Uint8Array<ArrayBuffer>) => toHex(await crypto.subtle.digest('SHA-256', data));

async function hmac(
  key: Uint8Array<ArrayBuffer>,
  data: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

function modPow(base: bigint, exp: bigint): bigint {
  let result = 1n;
  base = mod(base);
  for (; exp > 0n; exp >>= 1n, base = (base * base) % N) if (exp & 1n) result = (result * base) % N;
  return result;
}

/** A secret `a` (random unless given, for tests) and the public A = g^a mod N. */
export function srpA(a = big(toHex(crypto.getRandomValues(new Uint8Array(128)).buffer))): {
  a: bigint;
  A: bigint;
} {
  return { a, A: modPow(G, a) };
}

/** Cognito's timestamp, e.g. `Sun Nov 22 09:05:07 UTC 2026` (day not padded). */
export function cognitoTimestamp(d: Date): string {
  const [week, , month, , time] = d.toUTCString().split(' '); // "Sun, 22 Nov 2026 09:05:07 GMT"
  return `${week.slice(0, 3)} ${month} ${d.getUTCDate()} ${time} UTC ${d.getUTCFullYear()}`;
}

/** The 16-byte key both sides derive from the password, salt and the two public values. */
export async function passwordKey(args: {
  a: bigint;
  A: bigint;
  B: bigint;
  salt: bigint;
  poolName: string;
  userId: string;
  password: string;
}): Promise<Uint8Array<ArrayBuffer>> {
  const { a, A, B, salt } = args;
  if (mod(B) === 0n) throw new Error('B cannot be zero');
  const u = big(await sha256(hexBytes(padHex(A) + padHex(B))));
  if (u === 0n) throw new Error('U cannot be zero');
  const k = big(await sha256(hexBytes(padHex(N) + padHex(G))));
  const userHash = await sha256(text.encode(`${args.poolName}${args.userId}:${args.password}`));
  const x = big(await sha256(hexBytes(padHex(salt) + userHash)));
  const S = modPow(B - k * modPow(G, x), a + u * x);
  const prk = await hmac(hexBytes(padHex(u)), hexBytes(padHex(S)));
  return (await hmac(prk, concat(text.encode('Caldera Derived Key'), new Uint8Array([1])))).slice(0, 16);
}

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** HMAC of pool name, user id, secret block and timestamp with the password key (PASSWORD_CLAIM_SIGNATURE). */
export async function claimSignature(
  key: Uint8Array<ArrayBuffer>,
  poolName: string,
  userId: string,
  secretBlock: string,
  timestamp: string,
): Promise<string> {
  return b64(
    await hmac(
      key,
      concat(text.encode(poolName), text.encode(userId), unb64(secretBlock), text.encode(timestamp)),
    ),
  );
}

// ---------------------------------------------------------------- Cognito API

export interface CognitoPool {
  region: string;
  poolId: string;
  clientId: string;
}

/** The pool behind a Cognito issuer URL (`https://cognito-idp.<region>.amazonaws.com/<poolId>`), else null. */
export function cognitoPool(issuer: string, clientId: string): CognitoPool | null {
  const m = /^https:\/\/cognito-idp\.([a-z0-9-]+)\.amazonaws\.com\/([a-z0-9-]+_[A-Za-z0-9]+)\/?$/.exec(
    issuer,
  );
  return m && clientId ? { region: m[1], poolId: m[2], clientId } : null;
}

/** A Cognito error; `name` is its type, e.g. NotAuthorizedException. */
export class CognitoError extends Error {}

async function call(pool: CognitoPool, target: string, body: object): Promise<Record<string, unknown>> {
  const res = await fetch(`https://cognito-idp.${pool.region}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': `AWSCognitoIdentityProviderService.${target}`,
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err = new CognitoError(String(data.message ?? res.statusText));
    err.name = String(data.__type ?? 'Error')
      .split('#')
      .pop()!;
    throw err;
  }
  return data;
}

export interface CognitoTokens {
  AccessToken: string;
  IdToken: string;
  RefreshToken?: string;
  ExpiresIn: number;
}

/**
 * Sign in with email and password. An admin-created user must first set a new password: without `newPassword`
 * that returns 'newPassword'; call again with it to answer the challenge.
 */
export async function signInWithPassword(
  pool: CognitoPool,
  email: string,
  password: string,
  newPassword?: string,
): Promise<CognitoTokens | 'newPassword'> {
  const { a, A } = srpA();
  const start = await call(pool, 'InitiateAuth', {
    AuthFlow: 'USER_SRP_AUTH',
    ClientId: pool.clientId,
    AuthParameters: { USERNAME: email, SRP_A: A.toString(16) },
  });
  const p = start.ChallengeParameters as Record<string, string>;
  const poolName = pool.poolId.split('_')[1];
  const userId = p.USER_ID_FOR_SRP;
  const key = await passwordKey({ a, A, B: big(p.SRP_B), salt: big(p.SALT), poolName, userId, password });
  const timestamp = cognitoTimestamp(new Date());
  let step = await call(pool, 'RespondToAuthChallenge', {
    ChallengeName: 'PASSWORD_VERIFIER',
    ClientId: pool.clientId,
    Session: start.Session,
    ChallengeResponses: {
      USERNAME: userId,
      PASSWORD_CLAIM_SECRET_BLOCK: p.SECRET_BLOCK,
      TIMESTAMP: timestamp,
      PASSWORD_CLAIM_SIGNATURE: await claimSignature(key, poolName, userId, p.SECRET_BLOCK, timestamp),
    },
  });
  if (step.ChallengeName === 'NEW_PASSWORD_REQUIRED') {
    if (!newPassword) return 'newPassword';
    step = await call(pool, 'RespondToAuthChallenge', {
      ChallengeName: 'NEW_PASSWORD_REQUIRED',
      ClientId: pool.clientId,
      Session: step.Session,
      ChallengeResponses: { USERNAME: userId, NEW_PASSWORD: newPassword },
    });
  }
  // shortcut: MFA and other challenges are not handled (the pool has no MFA); add them if the pool turns MFA on.
  if (!step.AuthenticationResult)
    throw new CognitoError(`Unsupported challenge ${String(step.ChallengeName)}`);
  return step.AuthenticationResult as CognitoTokens;
}

/** Revoke a refresh token (sign-out), so a copy of it can no longer renew the session. */
export async function revokeToken(pool: CognitoPool, refreshToken: string): Promise<void> {
  await call(pool, 'RevokeToken', { ClientId: pool.clientId, Token: refreshToken });
}

/** New access and id tokens from a refresh token (Cognito returns no new refresh token: keep the old one). */
export async function refreshSession(pool: CognitoPool, refreshToken: string): Promise<CognitoTokens> {
  const res = await call(pool, 'InitiateAuth', {
    AuthFlow: 'REFRESH_TOKEN_AUTH',
    ClientId: pool.clientId,
    AuthParameters: { REFRESH_TOKEN: refreshToken },
  });
  return { RefreshToken: refreshToken, ...(res.AuthenticationResult as CognitoTokens) };
}
