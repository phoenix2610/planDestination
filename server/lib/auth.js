import crypto from 'node:crypto';

const SECRET = process.env.APP_SECRET || 'plandestination-local-secret-change-me';
if (process.env.NODE_ENV === 'production' && !process.env.APP_SECRET) console.warn('⚠ APP_SECRET is not set. Set a long random value before going live.');

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pw, salt, 32).toString('hex')}`;
}

export function verifyPassword(pw, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(pw, salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const sign = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');

export function issueToken(user) {
  const body = b64({ sub: user.id, role: user.role, exp: Date.now() + 7 * 86400000 });
  return `${body}.${sign(body)}`;
}

export function readToken(token) {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = sign(body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const p = JSON.parse(Buffer.from(body, 'base64url').toString());
  return p.exp > Date.now() ? p : null;
}

export const hmac = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('hex');
