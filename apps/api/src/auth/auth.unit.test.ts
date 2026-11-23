import { describe, expect, it } from 'vitest';
import { PasswordService } from './password.service.js';
import { generateSessionToken, hashSessionToken } from './session-token.js';

describe('PasswordService', () => {
  const passwords = new PasswordService();

  it('hashes with argon2id and verifies', async () => {
    const hash = await passwords.hash('s3cret-password');
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await passwords.verify(hash, 's3cret-password')).toBe(true);
    expect(await passwords.verify(hash, 'wrong-password')).toBe(false);
  });

  it('salts every hash', async () => {
    const [a, b] = await Promise.all([passwords.hash('same'), passwords.hash('same')]);
    expect(a).not.toBe(b);
  });

  it('dummy verification always fails', async () => {
    expect(await passwords.verifyAgainstDummy('anything')).toBe(false);
  });
});

describe('session tokens', () => {
  it('generates 256-bit url-safe random tokens', () => {
    const token = generateSessionToken();
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
    expect(generateSessionToken()).not.toBe(token);
  });

  it('hashes tokens deterministically with sha256', () => {
    expect(hashSessionToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});
