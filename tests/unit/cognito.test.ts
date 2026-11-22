import { describe, expect, it } from 'vitest';
import { claimSignature, cognitoPool, cognitoTimestamp, padHex, passwordKey, srpA } from '@/auth/cognito';

// Reference values from amazon-cognito-identity-js 6.3.16 (AuthenticationHelper + the PASSWORD_VERIFIER signature).
const CASES = [
  {
    a: 'a1b2c3d4'.repeat(32),
    A:
      '131ed5c6f5c626891f7b3e7ddb7d4ccd815826c5e82969cc903446280b33cbf88a5f8b1b4ac241088fea08572587fd51' +
      '7dc4bd8fca5d1a7741e6cdbdf8a7df3076c13dc2da081c505fbf94001bdd816db0a9b0cb01227c6dbb7f1d2a2ebd5094' +
      'acb0ddb67a67dae8c22ffa29c9d30b303f427df2b872e2d4082fd5bb144f8481687a043c88424df9e5c8eff9caf95d1a' +
      '703330c04032bd73fcf1dd4b7a11bad1ad00ad8572fd2af0997bcb77ed83d0b8e99ea79ed7156100515033dd3bb6c674' +
      '603bbea58c87e0d5c2dacf4a05ffc2d867fd827178a945282be2f89f9d9cc5df049e600388f34bf8b5cbc608ff54b278' +
      '14935f8ab0407c9b609957879118f0b08ee31113480013542382dc845720ee5022da2d34a90cab617c9b3de99711dcf3' +
      '908ff7e77d915f1097f6e733b6b07a5bc4025dab050afc34af89bef2a21690b170a368a3ffd96f4021be6677ee4a0c95' +
      '2df406748a78b028e1b2fca676fdac7d4c81be658b015a006477b43ae4ea6bf382e3380995c2565a28758d93618fb854',
    B: '7f'.repeat(300) + '1234',
    salt: '9a8b7c6d5e4f',
    pool: 'VgTRwMHsn',
    user: 'b1f3e2d4-0000-4000-8000-123456789abc',
    pw: 'Correct-Horse-42',
    block: 'c2VjcmV0IGJsb2NrIGJ5dGVzIMO/AQ==',
    ts: 'Sun Nov 22 09:05:07 UTC 2026',
    key: 'e82d6447bf886eb8989ad4e7633d6a8d',
    sig: 'hOj/u2Zm95a5poY9oUKv4OObx8nkM7UyjwVD1yY0iFs=',
  },
  {
    a: '0f'.repeat(128),
    A:
      '739560adae8367056b63bc39c6420b79443be76070419948d8427f1e59747dd9cfa02fcd3ccb9da3fef14085755c5c6f' +
      '31797ec7a48b2eaec16b79ce8c713bd300796e92eea2109a26566da1a0ae89288d26092c9ab86cefb685c0eff3a7ff2e' +
      'bb3b74bd9694543bbc8decd31c6823ca77d23b6f3a4264e7ed79816ab78ceb1dec85b3a32818411019670f03b76d1d1a' +
      '24b9ce5f1fad221ec63cced42ae7ed02dcba62e0738f8c3fb5f5e7711945e624d04bd8504574b227f27950dca2710131' +
      'b1c9d87b95062e1bbc54211d71683018320aeb96bc687f9771d03feb1c45159cd302a562e5a24b243a6faf7496a88834' +
      'b5b7ffd4cd9ceae85e3ba9667387afbb2a4572163da62fe7b445cfff1cf3d61905ba0d17cd828e897d26e34192a500da' +
      '60ac8ba7ad89c123bf6e18ad5971bdbb2b2cd744b1c8b4e1d1a3425956242aaa0bab364dd76a749b5ef466f498095afb' +
      '8785597b4f7b8af3bf69a5174eaf68428e1b50642386f5f3f58f1ce636b7d1bbcb9a80a62e74162393087ab084acf3f5',
    B: 'c3'.repeat(384),
    salt: 'ff00',
    pool: 'Abc123',
    user: 'user@example.com',
    pw: 'pässwörd',
    block: 'AAECAwQFBgc=',
    ts: 'Mon Jan 5 23:59:01 UTC 2026',
    key: '8f416eca7e5d42a2599c441b5676c400',
    sig: 'rdDhyBm+t+vFlLjLyP7VVj9Cl8BPIVp9DWiOzVGxSJU=',
  },
];

const big = (hex: string) => BigInt(`0x${hex}`);
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

describe('Cognito SRP', () => {
  it.each(CASES)('matches amazon-cognito-identity-js for user $user', async (c) => {
    const { a, A } = srpA(big(c.a));
    expect(A.toString(16)).toBe(c.A);
    const key = await passwordKey({
      a,
      A,
      B: big(c.B),
      salt: big(c.salt),
      poolName: c.pool,
      userId: c.user,
      password: c.pw,
    });
    expect(hex(key)).toBe(c.key);
    expect(await claimSignature(key, c.pool, c.user, c.block, c.ts)).toBe(c.sig);
  });

  it('pads hex like Java toByteArray', () => {
    expect(padHex(0x14n)).toBe('14');
    expect(padHex(0xecn)).toBe('00ec');
    expect(padHex(0xabcn)).toBe('0abc');
  });

  it('a random secret gives a fresh A each time', () => {
    expect(srpA().A).not.toBe(srpA().A);
  });

  it('timestamp in Cognito format (UTC, day not padded)', () => {
    expect(cognitoTimestamp(new Date(Date.UTC(2026, 0, 5, 3, 4, 9)))).toBe('Mon Jan 5 03:04:09 UTC 2026');
    expect(cognitoTimestamp(new Date(Date.UTC(2026, 10, 22, 23, 59, 1)))).toBe(
      'Sun Nov 22 23:59:01 UTC 2026',
    );
  });

  it('reads the pool from a Cognito issuer only', () => {
    expect(cognitoPool('https://cognito-idp.eu-west-3.amazonaws.com/eu-west-3_VgTRwMHsn', 'c')).toEqual({
      region: 'eu-west-3',
      poolId: 'eu-west-3_VgTRwMHsn',
      clientId: 'c',
    });
    expect(cognitoPool('http://localhost:8085/default', 'c')).toBeNull();
    expect(cognitoPool('https://cognito-idp.eu-west-3.amazonaws.com/eu-west-3_VgTRwMHsn', '')).toBeNull();
  });
});
