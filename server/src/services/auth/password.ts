import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

/** Hashes passwords and checks them against a stored hash. */
export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, stored: string): Promise<boolean>;
}

/** The cost settings for scrypt. */
export interface ScryptParams {
  N: number;
  r: number;
  p: number;
}

/** OWASP-recommended scrypt setting (about 32 MiB per hash). */
export const DEFAULT_SCRYPT: ScryptParams = { N: 2 ** 15, r: 8, p: 3 };

const KEY_LENGTH = 32;

function derive(password: string, salt: Buffer, { N, r, p }: ScryptParams): Promise<Buffer> {
  const options: ScryptOptions = { N, r, p, maxmem: 128 * N * r * 2 + 1024 * 1024 };
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LENGTH, options, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

/**
 * Password hashing with Node's built-in scrypt, so there is no native module to install.
 * Stored format: scrypt$N$r$p$salt$hash. The parameters travel with each hash, so they can
 * be strengthened later without breaking existing accounts.
 */
export function createScryptHasher(params: ScryptParams = DEFAULT_SCRYPT): PasswordHasher {
  return {
    async hash(password) {
      const salt = randomBytes(16);
      const key = await derive(password, salt, params);
      return [
        'scrypt',
        params.N,
        params.r,
        params.p,
        salt.toString('base64'),
        key.toString('base64'),
      ].join('$');
    },
    async verify(password, stored) {
      const [scheme, n, r, p, saltB64, keyB64] = stored.split('$');
      if (scheme !== 'scrypt' || !saltB64 || !keyB64) return false;
      const parsed = { N: Number(n), r: Number(r), p: Number(p) };
      if (![parsed.N, parsed.r, parsed.p].every((v) => Number.isInteger(v) && v > 0)) return false;
      try {
        const expected = Buffer.from(keyB64, 'base64');
        const actual = await derive(password, Buffer.from(saltB64, 'base64'), parsed);
        return expected.length === actual.length && timingSafeEqual(expected, actual);
      } catch {
        return false;
      }
    },
  };
}
