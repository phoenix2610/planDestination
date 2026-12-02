import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.js';
import { COUPONS } from './catalog.js';

const dir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const file = path.join(dir, 'db.json');

export const uid = (prefix = '') => prefix + crypto.randomBytes(6).toString('hex').toUpperCase();
export const now = () => new Date().toISOString();
export const referralCode = (name) => (String(name).replace(/[^a-z]/gi, '').slice(0, 5).toUpperCase() || 'TRVL') + crypto.randomBytes(2).toString('hex').toUpperCase();
const defaultPrefs = () => ({ email: true, sms: true, whatsapp: false, deals: true, priceAlerts: true });

function seed() {
  const demo = { id: 'U-DEMO', name: 'Aditi Sharma', email: 'demo@plandestination.com', phone: '9876543210', password: hashPassword('demo1234'), role: 'user', wallet: 2500, points: 1200, tier: 'Gold', gender: 'Female', dob: '1994-06-12', city: 'Bengaluru', referralCode: 'ADITI2026', prefs: defaultPrefs(), travellers: [{ id: 'T1', name: 'Rahul Sharma', age: 33, gender: 'Male' }], savedCards: [], createdAt: now() };
  const admin = { id: 'U-ADMIN', name: 'Site Admin', email: 'admin@plandestination.com', phone: '9000000000', password: hashPassword('admin1234'), role: 'admin', wallet: 0, points: 0, tier: 'Platinum', referralCode: 'ADMIN0001', prefs: defaultPrefs(), travellers: [], savedCards: [], createdAt: now() };
  return {
    users: [demo, admin],
    bookings: [], intents: [], transactions: [{ id: uid('TX'), userId: 'U-DEMO', type: 'credit', amount: 2500, note: 'Welcome bonus', createdAt: now() }],
    notifications: [{ id: uid('N'), userId: 'U-DEMO', title: 'Welcome to PlanDestination', body: '₹2,500 welcome bonus has been added to your wallet.', read: false, createdAt: now() }],
    wishlist: [], tickets: [], reviews: [], giftcards: [], alerts: [], subscribers: [], trips: [], referrals: [], otps: [],
    coupons: COUPONS.map((c) => ({ ...c, active: true, uses: 0, createdAt: now() }))
  };
}

let data;
function load() {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(file)) {
    data = seed();
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
  } else {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const s = seed();
    for (const k of Object.keys(s)) if (!data[k]) data[k] = s[k];
    for (const u of data.users) {
      if (!u.referralCode) u.referralCode = referralCode(u.name);
      if (!u.prefs) u.prefs = defaultPrefs();
    }
  }
}
load();

let timer;
export function save() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const tmp = `${file}.tmp`;
    fs.writeFile(tmp, JSON.stringify(data), (err) => {
      if (!err) fs.rename(tmp, file, () => {});
    });
  }, 50);
}

export function reset() {
  data = seed();
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

export { defaultPrefs };
export const db = new Proxy({}, { get: (_, k) => data[k], set: (_, k, v) => { data[k] = v; return true; } });

export function notify(userId, title, body, link) {
  data.notifications.unshift({ id: uid('N'), userId, title, body, link, read: false, createdAt: now() });
  save();
}

export function txn(userId, type, amount, note, ref) {
  data.transactions.unshift({ id: uid('TX'), userId, type, amount, note, ref, createdAt: now() });
  save();
}
