import { Router } from 'express';
import { db, save, uid, now, notify, txn } from '../lib/db.js';
import { resolveItem, refundFor } from '../lib/pricing.js';
import { applyCoupon } from '../lib/catalog.js';
import { requireAuth, bad } from './middleware.js';
import { createIntent } from './pay.js';

const r = Router();
r.use(requireAuth);

const refCode = () => 'PD' + Math.random().toString(36).slice(2, 10).toUpperCase();

r.post('/', (req, res) => {
  const { item, travellers = [], contact = {}, coupon, useWallet } = req.body || {};
  const q = resolveItem(item);
  if (q.serviceDate && ['flight', 'hotel', 'homestay', 'train', 'bus', 'cab', 'holiday', 'cruise', 'activity'].includes(q.type)) {
    const today = new Date(new Date().toISOString().slice(0, 10));
    if (new Date(q.serviceDate) < today) throw bad('Travel date cannot be in the past');
  }
  const tv = Array.isArray(travellers) ? travellers.slice(0, q.travellersRequired) : [];
  if (tv.length < q.travellersRequired) throw bad(`Please add details for all ${q.travellersRequired} traveller(s)`);
  tv.forEach((t, i) => {
    if (!t || String(t.name || '').trim().length < 2) throw bad(`Enter a valid name for traveller ${i + 1}`);
    const age = Number(t.age);
    if (!(age >= 0 && age <= 110)) throw bad(`Enter a valid age for traveller ${i + 1}`);
  });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.email || '')) throw bad('Enter a valid contact email');
  if (!/^[6-9]\d{9}$/.test(contact.phone || '')) throw bad('Enter a valid 10-digit mobile number');
  let discount = 0;
  let couponInfo = null;
  if (coupon && q.type !== 'wallet' && q.type !== 'giftcard') {
    const c = applyCoupon(coupon, q.type, q.subtotal, db.coupons);
    if (c.error) throw bad(c.error);
    discount = c.discount;
    couponInfo = { code: c.coupon.code, discount };
  }
  const booking = {
    id: uid('B'), ref: refCode(), userId: req.user.id, type: q.type, title: q.title, subtitle: q.subtitle, serviceDate: q.serviceDate,
    details: q.details, lines: q.lines, subtotal: q.subtotal, coupon: couponInfo, amount: Math.max(0, q.subtotal - discount),
    travellers: tv.map((t) => ({ name: String(t.name).trim(), age: Number(t.age), gender: t.gender || '' })), contact: { email: contact.email, phone: contact.phone, gst: contact.gst || '' },
    cancellable: q.cancellable, status: 'pending', createdAt: now()
  };
  if (useWallet && !['wallet', 'giftcard'].includes(q.type) && req.user.wallet > 0) booking.walletUsed = Math.min(req.user.wallet, booking.amount);
  db.bookings.unshift(booking);
  const intent = createIntent(booking);
  booking.intentId = intent.id;
  save();
  res.json({ booking, intent: { id: intent.id, status: intent.status, amount: intent.amount } });
});

r.get('/', (req, res) => {
  const mine = db.bookings.filter((b) => b.userId === req.user.id && b.type !== 'wallet');
  res.json(mine);
});

const own = (req) => {
  const b = db.bookings.find((x) => x.id === req.params.id || x.ref === req.params.id);
  if (!b || (b.userId !== req.user.id && req.user.role !== 'admin')) throw bad('Booking not found', 404);
  return b;
};

r.get('/:id', (req, res) => res.json(own(req)));

const pad = (n) => String(n).padStart(2, '0');
const icsDate = (d, t = '09:00') => {
  const [h, m] = (t || '09:00').split(':');
  return `${d.replace(/-/g, '')}T${pad(h)}${pad(m)}00`;
};

r.get('/:id/ics', (req, res) => {
  const b = own(req);
  if (b.status !== 'confirmed' || !b.serviceDate) throw bad('Calendar export is available for confirmed trips');
  const d = b.details;
  const time = d.legs?.[0]?.depart || d.depart || d.time || d.slot || (b.type === 'hotel' || b.type === 'homestay' ? '14:00' : '09:00');
  const endDate = d.checkOut || b.serviceDate;
  const endTime = d.legs?.[0]?.arrive || d.arrive || (d.checkOut ? '11:00' : null);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PlanDestination//Trips//EN', 'BEGIN:VEVENT', `UID:${b.id}@plandestination`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${icsDate(b.serviceDate, time)}`, `DTEND:${icsDate(endDate, endTime || `${pad(Math.min(23, +time.split(':')[0] + 2))}:${time.split(':')[1]}`)}`,
    `SUMMARY:${b.title.replace(/[,;]/g, ' ')}`, `DESCRIPTION:${(b.subtitle + ` · Ref ${b.ref}` + (b.pnr ? ` · PNR ${b.pnr}` : '')).replace(/[,;]/g, ' ')}`, 'END:VEVENT', 'END:VCALENDAR'];
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${b.ref}.ics"`);
  res.send(lines.join('\r\n'));
});

r.post('/:id/checkin', (req, res) => {
  const b = own(req);
  if (b.type !== 'flight' || b.status !== 'confirmed') throw bad('Web check-in is available for confirmed flights only');
  const dep = new Date(`${b.details.legs[0].date}T${b.details.legs[0].depart}:00`);
  if (dep < new Date()) throw bad('This flight has already departed');
  if (b.checkin) return res.json(b);
  const seats = Array.isArray(req.body.seats) ? req.body.seats : [];
  if (seats.length) b.extra.seats = b.travellers.map((t, i) => seats[i] || b.extra.seats[i]);
  const [hh, mm] = b.details.legs[0].depart.split(':').map(Number);
  const board = hh * 60 + mm - 45;
  b.checkin = {
    at: now(), gate: `${'ABCD'[b.ref.charCodeAt(2) % 4]}${(b.ref.charCodeAt(3) % 28) + 1}`, boarding: `${pad(Math.floor(((board + 1440) % 1440) / 60))}:${pad((board + 1440) % 60)}`,
    zone: String((b.ref.charCodeAt(4) % 4) + 1), passes: b.travellers.map((t, i) => ({ name: t.name, seat: b.extra.seats[i], seq: String(((b.ref.charCodeAt(5) * (i + 3)) % 180) + 10).padStart(3, '0') }))
  };
  notify(b.userId, 'Checked in ✈️', `You're checked in for ${b.title}. Boarding at ${b.checkin.boarding}, gate ${b.checkin.gate}.`, `/booking/${b.id}`);
  save();
  res.json(b);
});

r.get('/:id/track', (req, res) => {
  const b = own(req);
  if (!['cab', 'bus'].includes(b.type) || b.status !== 'confirmed') throw bad('Live tracking is available for confirmed cab and bus bookings');
  if (!b.trackStart) { b.trackStart = now(); save(); }
  const elapsed = (Date.now() - Date.parse(b.trackStart)) / 1000;
  const stages = b.type === 'cab'
    ? [['Driver assigned', 0], ['Driver on the way', 15], ['Driver arriving', 60], ['Driver arrived', 90], ['Trip started', 120], ['En route', 150], ['Reached destination', 300]]
    : [['Bus at depot', 0], ['Boarding started', 20], ['Departed boarding point', 60], ['On highway', 100], ['Halt for refreshments', 180], ['Approaching destination', 240], ['Reached destination', 300]];
  let idx = 0;
  stages.forEach(([, t], i) => { if (elapsed >= t) idx = i; });
  const progress = Math.min(100, Math.round((elapsed / 300) * 100));
  res.json({ stages: stages.map(([label, t], i) => ({ label, done: i <= idx, current: i === idx })), progress, eta: Math.max(0, Math.round((300 - elapsed) / 300 * (b.type === 'cab' ? (b.details.distance || 40) * 1.4 : 600))), driver: b.extra?.driver || null, speed: progress >= 100 ? 0 : 38 + Math.round(Math.sin(elapsed / 9) * 14) });
});

r.get('/:id/refund-preview', (req, res) => {
  const b = own(req);
  if (b.status !== 'confirmed' || !b.cancellable) throw bad('This booking cannot be cancelled');
  res.json(refundFor(b));
});

r.post('/:id/cancel', (req, res) => {
  const b = own(req);
  if (b.status !== 'confirmed') throw bad('Only confirmed bookings can be cancelled');
  if (!b.cancellable) throw bad('This booking is non-cancellable');
  const { fee, refund, note } = refundFor(b);
  const to = req.body.to === 'source' ? 'source' : 'wallet';
  b.status = 'cancelled';
  b.cancelledAt = now();
  b.refund = { amount: refund, fee, note, to, status: to === 'wallet' ? 'processed' : 'initiated', eta: to === 'wallet' ? 'Instant' : '5–7 working days', reason: req.body.reason || '' };
  const user = db.users.find((u) => u.id === b.userId);
  const walletPart = Math.min(refund, b.walletUsed || 0);
  const toWallet = to === 'wallet' ? refund : walletPart;
  if (toWallet > 0) {
    user.wallet += toWallet;
    txn(user.id, 'credit', toWallet, `Refund for ${b.ref}`, b.id);
  }
  if (to === 'source' && walletPart) b.refund.note += ` · ₹${walletPart} wallet portion refunded instantly`;
  const earned = Math.floor(b.amount / 100);
  user.points = Math.max(0, (user.points || 0) - earned);
  notify(user.id, 'Booking cancelled', `${b.title} (${b.ref}) has been cancelled. ₹${refund.toLocaleString('en-IN')} refund ${to === 'wallet' ? 'credited to your wallet' : 'initiated to your original payment method'}.`, `/booking/${b.id}`);
  save();
  res.json(b);
});

export default r;
