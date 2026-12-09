import { describe, expect, it } from 'vitest';
import { DEFAULT_SCRYPT, createScryptHasher } from '../src/services/auth/password.js';

const hasher = createScryptHasher({ N: 16, r: 8, p: 1 });

describe('scrypt password hasher', () => {
  it('verifies the right password and rejects the wrong one', async () => {
    const stored = await hasher.hash('correct horse battery');
    expect(await hasher.verify('correct horse battery', stored)).toBe(true);
    expect(await hasher.verify('wrong password', stored)).toBe(false);
  });

  it('never stores the password and salts every hash differently', async () => {
    const a = await hasher.hash('same-password');
    const b = await hasher.hash('same-password');
    expect(a).not.toContain('same-password');
    expect(a).not.toBe(b);
  });

  it('records its parameters so they can be strengthened later', async () => {
    expect(await hasher.hash('x')).toMatch(/^scrypt\$16\$8\$1\$/);
    expect(DEFAULT_SCRYPT.N).toBeGreaterThanOrEqual(2 ** 15);
  });

  it('rejects malformed stored values instead of throwing', async () => {
    for (const bad of ['', 'plaintext', 'bcrypt$1$2$3$a$b', 'scrypt$x$8$1$a$b', 'scrypt$16$8$1$']) {
      expect(await hasher.verify('anything', bad)).toBe(false);
    }
  });
});
