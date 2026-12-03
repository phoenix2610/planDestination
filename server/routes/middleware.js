import { readToken } from '../lib/auth.js';
import { db } from '../lib/db.js';

export function attachUser(req, res, next) {
  const h = req.headers.authorization || '';
  const p = readToken(h.startsWith('Bearer ') ? h.slice(7) : null);
  req.user = p ? db.users.find((u) => u.id === p.sub) || null : null;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please log in to continue' });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
}

export const publicUser = (u) => {
  const { password, ...rest } = u;
  return rest;
};

export const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
