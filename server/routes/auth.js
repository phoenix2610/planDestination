import { Router } from 'express';
import crypto from 'node:crypto';
import { db, save, uid, now, notify, txn, referralCode, defaultPrefs } from '../lib/db.js';
import { hmac } from '../lib/auth.js';
import { hashPassword, verifyPassword, issueToken } from '../lib/auth.js';
import { publicUser, bad, requireAuth } from './middleware.js';

const r = Router();
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

r.post('/signup', (req, res) => {
  const { name, email, phone, password, referral } = req.body || {};
  if (!name || String(name).trim().length < 2) throw bad('Please enter your full name');
  if (!emailRe.test(email || '')) throw bad('Please enter a valid email');
  if (!/^[6-9]\d{9}$/.test(phone || '')) throw bad('Please enter a valid 10-digit mobile number');
  if (!password || password.length < 6) throw bad('Password must be at least 6 characters');
  const e = email.toLowerCase().trim();
  if (db.users.some((u) => u.email === e)) throw bad('An account with this email already exists');
  const ref = referral ? db.users.find((u) => u.referralCode === String(referral).trim().toUpperCase()) : null;
  if (referral && !ref) throw bad('That referral code is not valid');
  const user = { id: uid('U-'), name: name.trim(), email: e, phone, password: hashPassword(password), role: 'user', wallet: 500, points: 100, tier: 'Silver', referralCode: referralCode(name), referredBy: ref?.id || null, prefs: defaultPrefs(), travellers: [], savedCards: [], createdAt: now() };
  db.users.push(user);
  txn(user.id, 'credit', 500, 'Welcome bonus');
  if (ref) {
    user.wallet += 250;
    ref.wallet += 250;
    txn(user.id, 'credit', 250, `Referral bonus from ${ref.name.split(' ')[0]}`);
    txn(ref.id, 'credit', 250, `Referral bonus: ${user.name.split(' ')[0]} joined`);
    db.referrals.unshift({ id: uid('RF'), referrerId: ref.id, refereeId: user.id, name: user.name, reward: 250, createdAt: now() });
    notify(ref.id, 'You earned ₹250 🎉', `${user.name.split(' ')[0]} joined using your referral code. ₹250 added to your wallet.`, '/refer');
  }
  notify(user.id, `Welcome aboard, ${user.name.split(' ')[0]}!`, '₹500 welcome bonus and 100 reward points have been added to your account. Use code WELCOME10 on your first booking.', '/offers');
  save();
  res.json({ token: issueToken(user), user: publicUser(user) });
});

r.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = db.users.find((u) => u.email === String(email || '').toLowerCase().trim());
  if (!user || !verifyPassword(password || '', user.password)) throw bad('Incorrect email or password', 401);
  res.json({ token: issueToken(user), user: publicUser(user) });
});

r.post('/otp/request', (req, res) => {
  const id = String(req.body.identifier || '').trim().toLowerCase();
  const user = db.users.find((u) => u.email === id || u.phone === id);
  if (!user) throw bad('No account found with this email or mobile number', 404);
  const otp = String(crypto.randomInt(100000, 999999));
  db.otps = db.otps.filter((o) => o.userId !== user.id && Date.parse(o.expires) > Date.now());
  db.otps.push({ userId: user.id, hash: hmac(`login${user.id}${otp}`), expires: new Date(Date.now() + 5 * 60000).toISOString(), attempts: 0 });
  save();
  res.json({ ok: true, channel: id.includes('@') ? id.replace(/^(.).*(@.*)$/, '$1•••$2') : `+91 •••••${user.phone.slice(-5)}`, devOtp: otp });
});

r.post('/otp/verify', (req, res) => {
  const id = String(req.body.identifier || '').trim().toLowerCase();
  const user = db.users.find((u) => u.email === id || u.phone === id);
  const o = user && db.otps.find((x) => x.userId === user.id);
  if (!o || Date.parse(o.expires) < Date.now()) throw bad('OTP expired. Please request a new one.');
  if (o.hash !== hmac(`login${user.id}${String(req.body.otp || '')}`)) {
    o.attempts++;
    if (o.attempts >= 5) db.otps.splice(db.otps.indexOf(o), 1);
    save();
    throw bad('Incorrect OTP', 401);
  }
  db.otps.splice(db.otps.indexOf(o), 1);
  save();
  res.json({ token: issueToken(user), user: publicUser(user) });
});

r.post('/forgot', (req, res) => {
  const { email } = req.body || {};
  if (!emailRe.test(email || '')) throw bad('Please enter a valid email');
  res.json({ ok: true, message: 'If an account exists, a reset link has been sent to your email.' });
});

r.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

export default r;
