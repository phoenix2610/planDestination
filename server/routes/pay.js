import { Router } from 'express';
import crypto from 'node:crypto';
import { db, save, uid, now, notify, txn } from '../lib/db.js';
import { hmac } from '../lib/auth.js';
import { bad, requireAuth } from './middleware.js';
import { rng } from '../lib/catalog.js';

const r = Router();
const TTL = 15 * 60 * 1000;

export const BANKS = [
  { code: 'SBIN', name: 'State Bank of India' }, { code: 'HDFC', name: 'HDFC Bank' }, { code: 'ICIC', name: 'ICICI Bank' },
  { code: 'UTIB', name: 'Axis Bank' }, { code: 'KKBK', name: 'Kotak Mahindra Bank' }, { code: 'YESB', name: 'Yes Bank' },
  { code: 'PUNB', name: 'Punjab National Bank' }, { code: 'BARB', name: 'Bank of Baroda' }, { code: 'IDFB', name: 'IDFC First Bank' },
  { code: 'INDB', name: 'IndusInd Bank' }, { code: 'CNRB', name: 'Canara Bank' }, { code: 'UBIN', name: 'Union Bank of India' }
];
const PAYLATER = [{ code: 'pdlater', name: 'PlanDestination Later', limit: 60000 }, { code: 'simpl', name: 'FlexiPay Later', limit: 25000 }, { code: 'lazy', name: 'TravelNow PayLater', limit: 40000 }];

export function cardBrand(num) {
  const n = String(num).replace(/\D/g, '');
  if (/^3[47]/.test(n)) return 'amex';
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'mastercard';
  if (/^4/.test(n)) return 'visa';
  if (/^(60|65|81|82|508)/.test(n)) return 'rupay';
  if (/^3(0[0-5]|[68])/.test(n)) return 'diners';
  return 'unknown';
}
export function luhn(num) {
  const n = String(num).replace(/\D/g, '');
  if (n.length < 12 || n.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = n.length - 1; i >= 0; i--) {
    let d = +n[i];
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function createIntent(booking) {
  const intent = {
    id: 'pi_' + crypto.randomBytes(10).toString('hex'), bookingId: booking.id, userId: booking.userId, amount: booking.amount - (booking.walletUsed || 0), walletUsed: booking.walletUsed || 0, currency: 'INR',
    status: 'requires_payment_method', method: null, methodLabel: null, attempts: 0,
    createdAt: now(), expiresAt: new Date(Date.now() + TTL).toISOString(), events: [{ at: now(), type: 'created' }]
  };
  db.intents.unshift(intent);
  if (intent.amount === 0) {
    intent.methodLabel = intent.walletUsed ? 'PlanDestination Wallet' : 'Coupon';
    if (!finalize(intent, intent.walletUsed ? 'wallet' : 'coupon')) intent.status = 'failed';
  }
  return intent;
}

function view(intent) {
  const b = db.bookings.find((x) => x.id === intent.bookingId);
  const user = db.users.find((u) => u.id === intent.userId);
  const { otpHash, events, ...rest } = intent;
  return {
    ...rest,
    merchant: { name: 'PlanDestination Travels Pvt. Ltd.', id: 'mid_PLANDEST01' },
    booking: b && { id: b.id, ref: b.ref, type: b.type, title: b.title, subtitle: b.subtitle, lines: b.lines, coupon: b.coupon, amount: b.amount, walletUsed: b.walletUsed || 0, contact: b.contact },
    walletBalance: user?.wallet || 0,
    savedCards: user?.savedCards || [],
    banks: BANKS, paylater: PAYLATER
  };
}

function load(req) {
  const intent = db.intents.find((x) => x.id === req.params.id);
  if (!intent || (intent.userId !== req.user.id)) throw bad('Payment session not found', 404);
  if (['requires_payment_method', 'requires_otp', 'awaiting_upi', 'failed'].includes(intent.status) && Date.parse(intent.expiresAt) < Date.now()) {
    intent.status = 'expired';
    intent.error = 'Payment session expired. Please start again.';
    const b = db.bookings.find((x) => x.id === intent.bookingId);
    if (b && b.status === 'pending') b.status = 'failed';
    save();
  }
  return intent;
}

function finalize(intent, method) {
  const b = db.bookings.find((x) => x.id === intent.bookingId);
  const user = db.users.find((u) => u.id === intent.userId);
  if (intent.walletUsed) {
    if (user.wallet < intent.walletUsed) {
      fail(intent, `Wallet balance changed. ₹${intent.walletUsed} no longer available — please start again`);
      return false;
    }
    user.wallet -= intent.walletUsed;
    txn(user.id, 'debit', intent.walletUsed, `Wallet part-payment for ${b.ref}`, b.id);
  }
  if (b.coupon) {
    const c = db.coupons.find((x) => x.code === b.coupon.code);
    if (c) c.uses = (c.uses || 0) + 1;
  }
  intent.status = 'succeeded';
  intent.paidAt = now();
  intent.paymentId = 'pay_' + crypto.randomBytes(8).toString('hex');
  intent.events.push({ at: now(), type: 'succeeded' });
  b.status = 'confirmed';
  b.payment = { intentId: intent.id, paymentId: intent.paymentId, method: method || intent.method, label: (intent.methodLabel || 'Coupon') + (intent.walletUsed && method !== 'wallet' ? ` + Wallet ₹${intent.walletUsed}` : ''), paidAt: intent.paidAt, walletUsed: intent.walletUsed || 0 };
  const r2 = rng(b.id);
  const alnum = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(r2() * 32)]).join('');
  b.pnr = b.type === 'train' ? String(Math.floor(r2() * 9e9) + 1e9) : alnum();
  b.extra = {};
  if (b.type === 'flight') {
    const rows = 'ABCDEF';
    b.extra.seats = b.travellers.map((t, i) => b.details.seats[i] || `${Math.floor(r2() * 25) + 5}${rows[Math.floor(r2() * 6)]}`);
    b.extra.eticket = b.travellers.map(() => String(Math.floor(r2() * 9e12) + 1e12));
    b.extra.terminal = `T${Math.floor(r2() * 3) + 1}`;
  }
  if (b.type === 'train') {
    const ok = b.details.status.startsWith('AVL');
    b.extra.berths = b.travellers.map(() => ok ? `${b.details.cls === 'SL' ? 'S' : b.details.cls === '3A' ? 'B' : b.details.cls === '2A' ? 'A' : b.details.cls === '1A' ? 'H' : 'C'}${Math.floor(r2() * 9) + 1}/${Math.floor(r2() * 70) + 1} ${['LB', 'MB', 'UB', 'SL', 'SU'][Math.floor(r2() * 5)]}` : b.details.status);
  }
  if (b.type === 'cab') {
    b.extra.driver = { name: ['Ramesh Kumar', 'Suresh Yadav', 'Imran Khan', 'Gurpreet Singh', 'Manoj Pillai'][Math.floor(r2() * 5)], phone: `98${Math.floor(r2() * 9e7 + 1e7)}`, vehicle: `KA ${Math.floor(r2() * 89 + 10)} ${'ABCDEFGHJK'[Math.floor(r2() * 10)]}${'ABCDEFGHJK'[Math.floor(r2() * 10)]} ${Math.floor(r2() * 8999 + 1000)}`, rating: (4.5 + r2() * 0.5).toFixed(1), otp: String(Math.floor(r2() * 9000 + 1000)) };
  }
  if (b.type === 'hotel' || b.type === 'homestay') b.extra.confirmation = 'HC' + Math.floor(r2() * 9e7 + 1e7);
  if (b.type === 'insurance') b.extra.policyNo = 'POL/' + new Date().getFullYear() + '/' + Math.floor(r2() * 9e8 + 1e8);
  if (b.type === 'visa') b.extra.applicationNo = 'VA' + Math.floor(r2() * 9e8 + 1e8);
  if (b.type === 'forex') b.extra.orderNo = 'FX' + Math.floor(r2() * 9e8 + 1e8);
  if (b.type === 'giftcard') {
    b.extra.codes = Array.from({ length: b.details.qty }, () => {
      const code = 'GIFT-' + crypto.randomBytes(2).toString('hex').toUpperCase() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
      const pin = String(Math.floor(Math.random() * 900000 + 100000));
      db.giftcards.push({ code, pin, amount: b.details.amount, purchaserId: user.id, recipientEmail: b.details.recipientEmail, redeemedBy: null, createdAt: now() });
      return { code, pin };
    });
  }
  if (b.type === 'wallet') {
    user.wallet += b.details.amount;
    txn(user.id, 'credit', b.details.amount, `Added via ${intent.methodLabel}`, b.id);
    notify(user.id, 'Money added to wallet', `₹${b.details.amount.toLocaleString('en-IN')} has been added to your wallet.`, '/wallet');
  } else {
    const pts = Math.floor(b.amount / 100);
    user.points = (user.points || 0) + pts;
    user.tier = user.points > 10000 ? 'Platinum' : user.points > 3000 ? 'Gold' : 'Silver';
    if (user.referredBy && !db.bookings.some((x) => x.userId === user.id && x.id !== b.id && x.status === 'confirmed' && x.type !== 'wallet')) {
      const ref = db.users.find((u) => u.id === user.referredBy);
      if (ref) {
        ref.points = (ref.points || 0) + 500;
        notify(ref.id, 'Referral milestone', `${user.name.split(' ')[0]} made their first booking — you earned 500 bonus points.`, '/refer');
      }
    }
    notify(user.id, 'Booking confirmed 🎉', `${b.title} is confirmed. Ref ${b.ref}. You earned ${pts} reward points.`, `/booking/${b.id}`);
  }
  save();
  return true;
}

function fail(intent, message) {
  intent.status = 'failed';
  intent.error = message;
  intent.events.push({ at: now(), type: 'failed', message });
  save();
}

function startOtp(intent) {
  const otp = String(crypto.randomInt(100000, 999999));
  intent.otpHash = hmac(intent.id + otp);
  intent.otpAttempts = 0;
  intent.status = 'requires_otp';
  intent.error = null;
  save();
  return otp;
}

r.use(requireAuth);

r.get('/intents/:id', (req, res) => {
  const intent = load(req);
  if (intent.status === 'awaiting_upi' && Date.now() - Date.parse(intent.upiStartedAt) > 7000) {
    if (/^fail/i.test(intent.upiVpa || '')) fail(intent, 'UPI request was declined by the customer');
    else finalize(intent, 'upi');
  }
  res.json(view(intent));
});

r.post('/intents/:id/method', (req, res) => {
  const intent = load(req);
  if (!['requires_payment_method', 'failed', 'requires_otp'].includes(intent.status)) throw bad(`Payment is ${intent.status.replace(/_/g, ' ')}`);
  if (intent.attempts >= 5) throw bad('Too many attempts. Please start a new booking.');
  intent.attempts++;
  const user = req.user;
  const b = db.bookings.find((x) => x.id === intent.bookingId);
  const { method } = req.body || {};
  intent.method = method;
  intent.events.push({ at: now(), type: 'method', method });

  if (method === 'card' || method === 'emi') {
    let { number, name, expiry, cvv, save: saveCard, savedCardId, tenure } = req.body.card || {};
    let brand, last4;
    if (savedCardId) {
      const sc = user.savedCards.find((c) => c.id === savedCardId);
      if (!sc) throw bad('Saved card not found');
      brand = sc.brand; last4 = sc.last4; expiry = sc.expiry; name = sc.name;
      if (!/^\d{3,4}$/.test(cvv || '')) throw bad('Enter CVV');
      if (sc.last4 === '0002') { fail(intent, 'Card declined by issuing bank'); return res.json(view(intent)); }
    } else {
      const n = String(number || '').replace(/\D/g, '');
      brand = cardBrand(n);
      last4 = n.slice(-4);
      if (!luhn(n)) throw bad('Invalid card number');
      if (!name || name.trim().length < 2) throw bad('Enter the name on card');
      const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(expiry || '');
      if (!m || +m[1] < 1 || +m[1] > 12) throw bad('Enter expiry as MM/YY');
      const exp = new Date(2000 + +m[2], +m[1], 0, 23, 59);
      if (exp < new Date()) throw bad('This card has expired');
      if (!(brand === 'amex' ? /^\d{4}$/ : /^\d{3}$/).test(cvv || '')) throw bad(`Enter a valid ${brand === 'amex' ? '4' : '3'}-digit CVV`);
      if (n.endsWith('0002')) { fail(intent, 'Card declined by issuing bank'); return res.json(view(intent)); }
      if (n.endsWith('9995')) { fail(intent, 'Insufficient funds on card'); return res.json(view(intent)); }
      if (saveCard && !user.savedCards.some((c) => c.last4 === last4 && c.brand === brand)) {
        user.savedCards.push({ id: uid('card_'), brand, last4, expiry, name: name.trim(), addedAt: now() });
      }
    }
    if (method === 'emi') {
      const t = [3, 6, 9, 12].includes(Number(tenure)) ? Number(tenure) : 3;
      if (intent.amount < 3000) throw bad('EMI is available on amounts above ₹3,000');
      intent.emi = { tenure: t, monthly: Math.ceil(intent.amount * (1 + 0.14 * t / 12) / t) };
    }
    intent.methodLabel = `${brand.toUpperCase()} •••• ${last4}${intent.emi ? ` · EMI ${intent.emi.tenure}m` : ''}`;
    const otp = startOtp(intent);
    return res.json({ ...view(intent), challenge: { kind: 'otp', channel: `+91 ••••• ${String(user.phone || '00000').slice(-5)}`, devOtp: otp, bank: brand === 'amex' ? 'SafeKey' : brand === 'visa' ? 'Visa Secure' : brand === 'mastercard' ? 'Mastercard ID Check' : 'RuPay PaySecure' } });
  }

  if (method === 'upi') {
    const { vpa, app } = req.body.upi || {};
    if (app) {
      intent.upiVpa = `${app}@app`;
      intent.methodLabel = `UPI · ${app}`;
    } else {
      if (!/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(vpa || '')) throw bad('Enter a valid UPI ID, e.g. name@okbank');
      intent.upiVpa = vpa;
      intent.methodLabel = `UPI · ${vpa}`;
    }
    intent.status = 'awaiting_upi';
    intent.upiStartedAt = now();
    intent.error = null;
    save();
    return res.json(view(intent));
  }

  if (method === 'netbanking') {
    const bank = BANKS.find((x) => x.code === req.body.bank);
    if (!bank) throw bad('Select your bank');
    intent.methodLabel = `Net Banking · ${bank.name}`;
    const otp = startOtp(intent);
    return res.json({ ...view(intent), challenge: { kind: 'otp', channel: `registered mobile with ${bank.name}`, devOtp: otp, bank: bank.name } });
  }

  if (method === 'wallet') {
    if (b.type === 'wallet' || b.type === 'giftcard') throw bad('Wallet balance cannot be used for this purchase');
    if (user.wallet < intent.amount + (intent.walletUsed || 0)) throw bad(`Insufficient wallet balance (₹${user.wallet.toLocaleString('en-IN')})`);
    user.wallet -= intent.amount;
    txn(user.id, 'debit', intent.amount, `Payment for ${b.ref}`, b.id);
    intent.methodLabel = 'PlanDestination Wallet';
    finalize(intent, 'wallet');
    return res.json(view(intent));
  }

  if (method === 'paylater') {
    const p = PAYLATER.find((x) => x.code === req.body.provider);
    if (!p) throw bad('Select a Pay Later provider');
    if (intent.amount > p.limit) throw bad(`Amount exceeds your ${p.name} limit of ₹${p.limit.toLocaleString('en-IN')}`);
    intent.methodLabel = `Pay Later · ${p.name}`;
    const otp = startOtp(intent);
    return res.json({ ...view(intent), challenge: { kind: 'otp', channel: `+91 ••••• ${String(user.phone || '00000').slice(-5)}`, devOtp: otp, bank: p.name } });
  }

  throw bad('Unsupported payment method');
});

r.post('/intents/:id/confirm', (req, res) => {
  const intent = load(req);
  if (intent.status !== 'requires_otp') throw bad('No OTP verification pending');
  const otp = String(req.body.otp || '');
  if (hmac(intent.id + otp) !== intent.otpHash) {
    intent.otpAttempts = (intent.otpAttempts || 0) + 1;
    if (intent.otpAttempts >= 3) {
      fail(intent, 'Too many incorrect OTP attempts. Transaction declined.');
      return res.json(view(intent));
    }
    save();
    throw bad(`Incorrect OTP. ${3 - intent.otpAttempts} attempt(s) left.`);
  }
  finalize(intent, intent.method);
  res.json(view(intent));
});

r.post('/intents/:id/resend', (req, res) => {
  const intent = load(req);
  if (intent.status !== 'requires_otp') throw bad('No OTP verification pending');
  const otp = startOtp(intent);
  res.json({ ...view(intent), challenge: { kind: 'otp', devOtp: otp, channel: 'your registered mobile' } });
});

r.post('/intents/:id/cancel', (req, res) => {
  const intent = load(req);
  if (intent.status === 'succeeded') throw bad('Payment already completed');
  intent.status = 'canceled';
  intent.events.push({ at: now(), type: 'canceled' });
  const b = db.bookings.find((x) => x.id === intent.bookingId);
  if (b && b.status === 'pending') b.status = 'failed';
  save();
  res.json(view(intent));
});

r.post('/intents/:id/retry', (req, res) => {
  const old = load(req);
  const b = db.bookings.find((x) => x.id === old.bookingId);
  if (!b || b.status === 'confirmed' || b.status === 'cancelled') throw bad('This booking cannot be paid again');
  b.status = 'pending';
  const intent = createIntent(b);
  b.intentId = intent.id;
  save();
  res.json({ id: intent.id });
});

r.get('/methods', (req, res) => res.json({ banks: BANKS, paylater: PAYLATER }));

export default r;
