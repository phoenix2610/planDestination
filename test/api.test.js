import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pd-test-'));
process.env.DATA_DIR = dir;
process.env.NODE_ENV = 'test';
const { default: app } = await import('../server/app.js');

let server;
let base;
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const call = async (p, { method = 'GET', body, token } = {}) => {
  const res = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
};
const contact = { email: 'test@example.com', phone: '9876543210' };
let token;

before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
  token = (await call('/auth/login', { method: 'POST', body: { email: 'demo@plandestination.com', password: 'demo1234' } })).data.token;
});
after(() => {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('health and catalog', async () => {
  assert.equal((await call('/health')).data.ok, true);
  const f = await call(`/flights?from=DEL&to=BOM&date=${day(10)}`);
  assert.ok(f.data.outbound.length > 5);
  assert.ok((await call('/hotels?city=GOI')).data.results.length > 5);
  assert.ok((await call('/search?q=goa')).data.length > 0);
  assert.equal((await call(`/fare-calendar?from=DEL&to=BOM&month=${day(30).slice(0, 7)}`)).data.length >= 28, true);
});

test('auth rejects bad credentials and protects routes', async () => {
  assert.equal((await call('/auth/login', { method: 'POST', body: { email: 'demo@plandestination.com', password: 'nope' } })).status, 401);
  assert.equal((await call('/bookings')).status, 401);
  assert.equal((await call('/admin/stats', { token })).status, 403);
});

test('signup with referral credits both users', async () => {
  const r = await call('/auth/signup', { method: 'POST', body: { name: 'Test User', email: 'new@example.com', phone: '9123456789', password: 'secret12', referral: 'ADITI2026' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.user.wallet, 750);
  const refs = await call('/me/referrals', { token });
  assert.equal(refs.data.list.length, 1);
});

test('otp login', async () => {
  const r = await call('/auth/otp/request', { method: 'POST', body: { identifier: '9876543210' } });
  assert.equal((await call('/auth/otp/verify', { method: 'POST', body: { identifier: '9876543210', otp: '000000' } })).status, 401);
  const v = await call('/auth/otp/verify', { method: 'POST', body: { identifier: '9876543210', otp: r.data.devOtp } });
  assert.ok(v.data.token);
});

test('server recomputes prices and rejects tampering', async () => {
  const id = (await call(`/flights?from=DEL&to=BOM&date=${day(10)}`)).data.outbound[0].id;
  const r = await call('/bookings', { method: 'POST', token, body: { item: { type: 'flight', ref: { outId: id, outFare: 'saver', pax: { adults: 1 } }, price: 1 }, travellers: [{ name: 'A B', age: 30 }], contact } });
  assert.ok(r.data.booking.amount > 1000);
  const past = await call('/bookings', { method: 'POST', token, body: { item: { type: 'activity', ref: { actId: 'GOI-a0', date: day(-3), qty: 1 } }, travellers: [{ name: 'A B', age: 30 }], contact } });
  assert.equal(past.status, 400);
});

test('card payment: decline, OTP, success, check-in, cancel with refund', async () => {
  const id = (await call(`/flights?from=DEL&to=GOI&date=${day(5)}`)).data.outbound[0].id;
  const b = await call('/bookings', { method: 'POST', token, body: { item: { type: 'flight', ref: { outId: id, outFare: 'flexi', pax: { adults: 1 } } }, travellers: [{ name: 'A B', age: 30 }], contact, coupon: 'FLYHIGH' } });
  assert.equal(b.data.booking.coupon.discount, 800);
  const pi = b.data.intent.id;
  const dec = await call(`/pay/intents/${pi}/method`, { method: 'POST', token, body: { method: 'card', card: { number: '4000000000000002', name: 'A B', expiry: '12/30', cvv: '123' } } });
  assert.equal(dec.data.status, 'failed');
  const bad = await call(`/pay/intents/${pi}/method`, { method: 'POST', token, body: { method: 'card', card: { number: '4111111111111112', name: 'A B', expiry: '12/30', cvv: '123' } } });
  assert.equal(bad.status, 400);
  const ok = await call(`/pay/intents/${pi}/method`, { method: 'POST', token, body: { method: 'card', card: { number: '4111111111111111', name: 'A B', expiry: '12/30', cvv: '123' } } });
  assert.equal(ok.data.status, 'requires_otp');
  assert.equal((await call(`/pay/intents/${pi}/confirm`, { method: 'POST', token, body: { otp: '111111' } })).status, 400);
  const done = await call(`/pay/intents/${pi}/confirm`, { method: 'POST', token, body: { otp: ok.data.challenge.devOtp } });
  assert.equal(done.data.status, 'succeeded');
  const bid = b.data.booking.id;
  const ci = await call(`/bookings/${bid}/checkin`, { method: 'POST', token, body: {} });
  assert.ok(ci.data.checkin.passes.length === 1);
  const ics = await call(`/bookings/${bid}/ics`, { token });
  assert.match(ics.data, /BEGIN:VCALENDAR/);
  const c = await call(`/bookings/${bid}/cancel`, { method: 'POST', token, body: { to: 'wallet' } });
  assert.equal(c.data.status, 'cancelled');
  assert.equal(c.data.refund.amount, c.data.amount - 1500);
});

test('wallet split payment covers part of the amount', async () => {
  const before = (await call('/me/wallet', { token })).data.balance;
  const b = await call('/bookings', { method: 'POST', token, body: { item: { type: 'activity', ref: { actId: 'GOI-a1', date: day(4), qty: 4 } }, travellers: [{ name: 'A B', age: 30 }], contact, useWallet: true } });
  const walletUsed = b.data.booking.walletUsed;
  assert.ok(walletUsed > 0);
  assert.equal(b.data.intent.amount, b.data.booking.amount - walletUsed);
  if (b.data.intent.status !== 'succeeded') {
    const r = await call(`/pay/intents/${b.data.intent.id}/method`, { method: 'POST', token, body: { method: 'netbanking', bank: 'HDFC' } });
    await call(`/pay/intents/${b.data.intent.id}/confirm`, { method: 'POST', token, body: { otp: r.data.challenge.devOtp } });
  }
  const after = (await call('/me/wallet', { token })).data.balance;
  assert.equal(after, before - walletUsed);
});

test('trip planner and sharing', async () => {
  const t = await call('/planner', { method: 'POST', token, body: { name: 'Goa long weekend', dest: 'GOI', start: day(20), end: day(23), budget: 40000 } });
  assert.equal(t.data.days.length, 4);
  const withItem = await call(`/planner/${t.data.id}/days/${t.data.days[0].id}/items`, { method: 'POST', token, body: { title: 'Beach shack dinner', kind: 'food', time: '20:00', cost: 2500 } });
  assert.equal(withItem.data.days[0].items.length, 1);
  assert.equal((await call(`/planner/shared/${t.data.shareId}`)).status, 404);
  await call(`/planner/${t.data.id}`, { method: 'PUT', token, body: { shared: true } });
  assert.equal((await call(`/planner/shared/${t.data.shareId}`)).data.name, 'Goa long weekend');
});

test('assistant understands intents', async () => {
  const r = await call('/assistant', { method: 'POST', body: { message: 'cheap flights from delhi to goa' } });
  assert.ok(r.data.actions[0].to.includes('/flights/search?from=DEL&to=GOI'));
  const h = await call('/assistant', { method: 'POST', body: { message: 'honeymoon under 60k' } });
  assert.ok(h.data.actions.length > 0);
});
