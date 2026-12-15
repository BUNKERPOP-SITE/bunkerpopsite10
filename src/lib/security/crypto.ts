import 'server-only';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
function encryptionKey() {
  const key = Buffer.from(process.env.TOKEN_ENCRYPTION_KEY ?? '', 'base64');
  if (key.length !== 32) throw new Error('invalid_encryption_key');
  return key;
}
export function seal(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), encrypted]
    .map((p) => p.toString('base64url'))
    .join('.');
}
export function unseal(value: string) {
  const [iv, tag, payload] = value
    .split('.')
    .map((p) => Buffer.from(p, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(payload), decipher.final()]).toString(
    'utf8',
  );
}
export function constantEqual(left: string, right: string) {
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(left), hash(right));
}
function sessionKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('invalid_session_secret');
  return secret + ':' + (process.env.ADMIN_PASSWORD ?? '');
}
export function signSession(expiresAt: number) {
  const payload = String(expiresAt);
  return `${payload}.${createHmac('sha256', sessionKey()).update(payload).digest('base64url')}`;
}
export function validSession(value: string | undefined, now = Date.now()) {
  if (
    !value ||
    !process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD.length < 20
  )
    return false;
  try {
    const [expiry] = value.split('.');
    const timestamp = Number(expiry);
    return (
      Number.isFinite(timestamp) &&
      timestamp > now &&
      timestamp <= now + 8 * 60 * 60 * 1000 &&
      constantEqual(value, signSession(timestamp))
    );
  } catch {
    return false;
  }
}
