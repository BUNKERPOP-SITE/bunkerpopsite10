import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  constantEqual,
  seal,
  signSession,
  unseal,
  validSession,
} from '@/lib/security/crypto';
beforeEach(() => {
  vi.stubEnv('TOKEN_ENCRYPTION_KEY', Buffer.alloc(32, 3).toString('base64'));
  vi.stubEnv('SESSION_SECRET', 'test-only-session-secret-with-32-characters');
  vi.stubEnv('ADMIN_PASSWORD', 'test-only-password-long-enough');
});
afterEach(() => vi.unstubAllEnvs());
describe('credential protection', () => {
  it('encrypts with a fresh IV and detects tampering', () => {
    const value = 'test-only-access-token';
    const encrypted = seal(value);
    expect(encrypted).not.toContain(value);
    expect(seal(value)).not.toBe(encrypted);
    expect(unseal(encrypted)).toBe(value);
    const parts = encrypted.split('.');
    parts[2] = Buffer.from('tampered').toString('base64url');
    expect(() => unseal(parts.join('.'))).toThrow();
  });
  it('rejects missing encryption keys', () => {
    vi.stubEnv('TOKEN_ENCRYPTION_KEY', '');
    expect(() => seal('value')).toThrow('invalid_encryption_key');
  });
  it('accepts signed sessions and rejects forged or expired ones', () => {
    const now = Date.now();
    const session = signSession(now + 10000);
    expect(validSession(session, now)).toBe(true);
    expect(validSession(`${session}x`, now)).toBe(false);
    expect(validSession(session, now + 20000)).toBe(false);
    expect(validSession(undefined)).toBe(false);
    expect(validSession(signSession(now + 9 * 3600000), now)).toBe(false);
  });
  it('revokes existing sessions when the admin password changes', () => {
    const session = signSession(Date.now() + 10000);
    vi.stubEnv('ADMIN_PASSWORD', 'another-test-only-password-long-enough');
    expect(validSession(session)).toBe(false);
  });
  it('compares arbitrary length inputs safely', () => {
    expect(constantEqual('abc', 'abc')).toBe(true);
    expect(constantEqual('abc', '')).toBe(false);
  });
});
