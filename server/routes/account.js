import { Router } from 'express';
import { db, save, uid, now, notify, txn } from '../lib/db.js';
import { hashPassword, verifyPassword } from '../lib/auth.js';
import { requireAuth, publicUser, bad } from './middleware.js';

const r = Router();
r.use(requireAuth);

r.get('/', (req, res) => res.json(publicUser(req.user)));

r.put('/', (req, res) => {
  const u = req.user;
  const { name, phone, gender, dob, city, address, passport } = req.body || {};
  if (name !== undefined) {
    if (String(name).trim().length < 2) throw bad('Enter a valid name');
    u.name = String(name).trim();
  }
  if (phone !== undefined) {
    if (!/^[6-9]\d{9}$/.test(phone)) throw bad('Enter a valid 10-digit mobile number');
    u.phone = phone;
  }
  Object.assign(u, Object.fromEntries(Object.entries({ gender, dob, city, address, passport }).filter(([, v]) => v !== undefined)));
  save();
  res.json(publicUser(u));
});

r.post('/password', (req, res) => {
  const { current, next } = req.body || {};
  if (!verifyPassword(current || '', req.user.password)) throw bad('Current password is incorrect');
  if (!next || next.length < 6) throw bad('New password must be at least 6 characters');
  req.user.password = hashPassword(next);
  save();
  res.json({ ok: true });
});

r.get('/travellers', (req, res) => res.json(req.user.travellers || []));
r.post('/travellers', (req, res) => {
  const { name, age, gender } = req.body || {};
  if (!name || String(name).trim().length < 2) throw bad('Enter a valid name');
  if (!(Number(age) >= 0 && Number(age) <= 110)) throw bad('Enter a valid age');
  const t = { id: uid('T'), name: String(name).trim(), age: Number(age), gender: gender || 'Male' };
  req.user.travellers = [...(req.user.travellers || []), t];
  save();
  res.json(t);
});
r.delete('/travellers/:id', (req, res) => {
  req.user.travellers = (req.user.travellers || []).filter((t) => t.id !== req.params.id);
  save();
  res.json({ ok: true });
});

r.delete('/cards/:id', (req, res) => {
  req.user.savedCards = (req.user.savedCards || []).filter((c) => c.id !== req.params.id);
  save();
  res.json({ ok: true });
});

r.get('/wallet', (req, res) => {
  res.json({ balance: req.user.wallet, points: req.user.points || 0, tier: req.user.tier, transactions: db.transactions.filter((t) => t.userId === req.user.id).slice(0, 100) });
});

r.post('/wallet/redeem-points', (req, res) => {
  const pts = Math.floor(Number(req.body.points));
  if (!(pts >= 100) || pts % 100) throw bad('Redeem points in multiples of 100');
  if (pts > (req.user.points || 0)) throw bad('Not enough points');
  const amount = pts / 4;
  req.user.points -= pts;
  req.user.wallet += amount;
  txn(req.user.id, 'credit', amount, `Redeemed ${pts} reward points`);
  save();
  res.json({ balance: req.user.wallet, points: req.user.points });
});

r.post('/wallet/redeem-gift', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const g = db.giftcards.find((x) => x.code === code);
  if (!g || g.pin !== String(req.body.pin || '').trim()) throw bad('Invalid gift card code or PIN');
  if (g.redeemedBy) throw bad('This gift card has already been redeemed');
  g.redeemedBy = req.user.id;
  g.redeemedAt = now();
  req.user.wallet += g.amount;
  txn(req.user.id, 'credit', g.amount, `Gift card ${code.slice(0, 9)}… redeemed`);
  notify(req.user.id, 'Gift card redeemed', `₹${g.amount.toLocaleString('en-IN')} added to your wallet.`, '/wallet');
  save();
  res.json({ balance: req.user.wallet, amount: g.amount });
});

r.get('/wishlist', (req, res) => res.json(db.wishlist.filter((w) => w.userId === req.user.id)));
r.post('/wishlist', (req, res) => {
  const { key, kind, title, subtitle, image, price, link } = req.body || {};
  if (!key || !title || !link) throw bad('Invalid item');
  const i = db.wishlist.findIndex((w) => w.userId === req.user.id && w.key === key);
  if (i >= 0) {
    db.wishlist.splice(i, 1);
    save();
    return res.json({ saved: false });
  }
  db.wishlist.unshift({ id: uid('W'), userId: req.user.id, key, kind, title, subtitle, image, price, link, createdAt: now() });
  save();
  res.json({ saved: true });
});

r.get('/notifications', (req, res) => res.json(db.notifications.filter((n) => n.userId === req.user.id).slice(0, 60)));
r.post('/notifications/read', (req, res) => {
  const ids = req.body.ids;
  db.notifications.forEach((n) => {
    if (n.userId === req.user.id && (!ids || ids.includes(n.id))) n.read = true;
  });
  save();
  res.json({ ok: true });
});

r.put('/prefs', (req, res) => {
  const p = req.body || {};
  req.user.prefs = Object.fromEntries(['email', 'sms', 'whatsapp', 'deals', 'priceAlerts'].map((k) => [k, p[k] === undefined ? req.user.prefs?.[k] ?? true : !!p[k]]));
  save();
  res.json(req.user.prefs);
});

r.get('/referrals', (req, res) => {
  const list = db.referrals.filter((x) => x.referrerId === req.user.id);
  res.json({ code: req.user.referralCode, list: list.map((x) => ({ ...x, booked: db.bookings.some((b) => b.userId === x.refereeId && b.status === 'confirmed' && b.type !== 'wallet') })), earned: list.reduce((a, x) => a + x.reward, 0) });
});

r.get('/export', (req, res) => {
  const { password, savedCards, ...profile } = req.user;
  res.setHeader('Content-Disposition', 'attachment; filename="plandestination-data.json"');
  res.json({ profile, savedCards: savedCards.map(({ id, ...c }) => c), bookings: db.bookings.filter((b) => b.userId === req.user.id), transactions: db.transactions.filter((t) => t.userId === req.user.id), trips: db.trips.filter((t) => t.userId === req.user.id), exportedAt: now() });
});

r.get('/alerts', (req, res) => res.json(db.alerts.filter((a) => a.userId === req.user.id)));
r.post('/alerts', (req, res) => {
  const { from, to, date, target } = req.body || {};
  if (!from || !to || !date) throw bad('Incomplete alert');
  const a = { id: uid('A'), userId: req.user.id, from, to, date, target: Number(target) || null, createdAt: now() };
  db.alerts.unshift(a);
  notify(req.user.id, 'Price alert set', `We will notify you when ${from} → ${to} fares drop${a.target ? ` below ₹${a.target.toLocaleString('en-IN')}` : ''}.`, '/account?tab=alerts');
  save();
  res.json(a);
});
r.delete('/alerts/:id', (req, res) => {
  const i = db.alerts.findIndex((a) => a.id === req.params.id && a.userId === req.user.id);
  if (i >= 0) db.alerts.splice(i, 1);
  save();
  res.json({ ok: true });
});

export default r;
