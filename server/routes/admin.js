import { Router } from 'express';
import { db, save, now, notify } from '../lib/db.js';
import { requireAdmin, publicUser, bad } from './middleware.js';

const r = Router();
r.use(requireAdmin);

r.get('/stats', (req, res) => {
  const paid = db.bookings.filter((b) => b.status === 'confirmed' || b.status === 'cancelled');
  const revenue = paid.reduce((a, b) => a + b.amount - (b.refund?.amount || 0), 0);
  const byType = {};
  for (const b of paid) {
    byType[b.type] = byType[b.type] || { count: 0, amount: 0 };
    byType[b.type].count++;
    byType[b.type].amount += b.amount;
  }
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const list = paid.filter((b) => b.payment?.paidAt?.slice(0, 10) === d);
    days.push({ date: d, count: list.length, amount: list.reduce((a, b) => a + b.amount, 0) });
  }
  const intents = db.intents.filter((i) => i.status !== 'requires_payment_method');
  res.json({
    revenue, bookings: paid.length, users: db.users.length, openTickets: db.tickets.filter((t) => t.status === 'open').length,
    cancelled: paid.filter((b) => b.status === 'cancelled').length,
    successRate: intents.length ? Math.round((intents.filter((i) => i.status === 'succeeded').length / intents.length) * 100) : 100,
    byType, days,
    methods: db.intents.filter((i) => i.status === 'succeeded').reduce((a, i) => ({ ...a, [i.method || 'coupon']: (a[i.method || 'coupon'] || 0) + 1 }), {})
  });
});

r.get('/bookings', (req, res) => res.json(db.bookings.slice(0, 300).map((b) => ({ ...b, user: db.users.find((u) => u.id === b.userId)?.email }))));
r.get('/users', (req, res) => res.json(db.users.map((u) => ({ ...publicUser(u), bookings: db.bookings.filter((b) => b.userId === u.id && b.status === 'confirmed').length }))));
r.get('/payments', (req, res) => res.json(db.intents.slice(0, 300).map(({ otpHash, ...i }) => i)));
r.get('/tickets', (req, res) => res.json(db.tickets.map((t) => ({ ...t, user: db.users.find((u) => u.id === t.userId)?.email || t.email }))));

r.post('/tickets/:id/reply', (req, res) => {
  const t = db.tickets.find((x) => x.id === req.params.id);
  if (!t) throw bad('Ticket not found', 404);
  const text = String(req.body.text || '').trim();
  if (!text) throw bad('Message cannot be empty');
  t.messages.push({ from: 'agent', name: req.user.name, text, at: now() });
  t.status = req.body.resolve ? 'resolved' : 'awaiting customer';
  t.updatedAt = now();
  if (t.userId) notify(t.userId, `Reply on ticket ${t.id}`, text.slice(0, 120), `/support?ticket=${t.id}`);
  save();
  res.json(t);
});

r.get('/coupons', (req, res) => res.json(db.coupons));
r.post('/coupons', (req, res) => {
  const { code, title, desc, type, value, max, min, applies, expires } = req.body || {};
  const c = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,16}$/.test(c)) throw bad('Code must be 4–16 letters/numbers');
  if (db.coupons.some((x) => x.code === c)) throw bad('A coupon with this code already exists');
  if (!['flat', 'percent'].includes(type)) throw bad('Type must be flat or percent');
  const v = Number(value);
  if (!(v > 0) || (type === 'percent' && v > 90)) throw bad('Enter a valid discount value');
  const cats = { all: 'All', flight: 'Flights', hotel: 'Hotels', homestay: 'Homestays', holiday: 'Holidays', train: 'Trains', bus: 'Buses', cab: 'Cabs', cruise: 'Cruises', activity: 'Activities', visa: 'Visa', insurance: 'Insurance', forex: 'Forex' };
  if (!cats[applies]) throw bad('Choose where the coupon applies');
  const coupon = { code: c, title: String(title || `${type === 'flat' ? '₹' + v : v + '%'} off`).slice(0, 80), desc: String(desc || '').slice(0, 200) || `Valid on ${cats[applies].toLowerCase()} bookings.`, type, value: v, max: max ? Number(max) : undefined, min: Number(min) || 0, applies, category: cats[applies], expires: expires || null, active: true, uses: 0, createdAt: now() };
  db.coupons.unshift(coupon);
  save();
  res.json(coupon);
});
r.patch('/coupons/:code', (req, res) => {
  const c = db.coupons.find((x) => x.code === req.params.code);
  if (!c) throw bad('Coupon not found', 404);
  if (req.body.active !== undefined) c.active = !!req.body.active;
  save();
  res.json(c);
});

r.post('/bookings/:id/refund-processed', (req, res) => {
  const b = db.bookings.find((x) => x.id === req.params.id);
  if (!b?.refund) throw bad('No refund on this booking');
  b.refund.status = 'processed';
  b.refund.processedAt = now();
  notify(b.userId, 'Refund processed', `₹${b.refund.amount.toLocaleString('en-IN')} for ${b.ref} has been credited to your original payment method.`, `/booking/${b.id}`);
  save();
  res.json(b);
});

r.get('/bookings.csv', (req, res) => {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Ref', 'Type', 'Title', 'User', 'Amount', 'Coupon', 'Status', 'Method', 'Paid at', 'Refund', 'Created'].join(',')];
  for (const b of db.bookings) rows.push([b.ref, b.type, b.title, db.users.find((u) => u.id === b.userId)?.email, b.amount, b.coupon?.code, b.status, b.payment?.label, b.payment?.paidAt, b.refund?.amount, b.createdAt].map(esc).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="bookings.csv"');
  res.send(rows.join('\n'));
});

r.post('/users/:id/wallet', (req, res) => {
  const u = db.users.find((x) => x.id === req.params.id);
  if (!u) throw bad('User not found', 404);
  const amount = Math.round(Number(req.body.amount));
  if (!amount) throw bad('Enter an amount');
  u.wallet = Math.max(0, u.wallet + amount);
  db.transactions.unshift({ id: 'TX' + Date.now(), userId: u.id, type: amount > 0 ? 'credit' : 'debit', amount: Math.abs(amount), note: req.body.note || 'Adjustment by support', createdAt: now() });
  notify(u.id, 'Wallet updated', `₹${Math.abs(amount)} ${amount > 0 ? 'credited to' : 'debited from'} your wallet by support.`, '/wallet');
  save();
  res.json(publicUser(u));
});

export default r;
