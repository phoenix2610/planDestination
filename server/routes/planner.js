import { Router } from 'express';
import crypto from 'node:crypto';
import { db, save, uid, now } from '../lib/db.js';
import { requireAuth, bad } from './middleware.js';
import { cityByCode } from '../lib/catalog.js';
import { u, CITY, SCENIC } from '../../shared/photos.js';

const r = Router();
const KINDS = ['flight', 'stay', 'activity', 'food', 'transport', 'sightseeing', 'note'];
const clean = (s, n = 200) => String(s || '').trim().slice(0, n);

r.get('/shared/:shareId', (req, res) => {
  const t = db.trips.find((x) => x.shareId === req.params.shareId && x.shared);
  if (!t) throw bad('This plan is private or does not exist', 404);
  const owner = db.users.find((u) => u.id === t.userId);
  const { userId, ...rest } = t;
  res.json({ ...rest, owner: owner?.name.split(' ')[0] || 'A traveller' });
});

r.use(requireAuth);

const own = (req) => {
  const t = db.trips.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!t) throw bad('Trip not found', 404);
  return t;
};

const buildDays = (start, end, prev = []) => {
  const out = [];
  const a = new Date(start);
  const b = new Date(end);
  for (let d = new Date(a), i = 0; d <= b && i < 30; d.setDate(d.getDate() + 1), i++) {
    const date = d.toISOString().slice(0, 10);
    out.push(prev.find((x) => x.date === date) || { id: uid('D'), date, items: [] });
  }
  return out;
};

r.get('/', (req, res) => res.json(db.trips.filter((t) => t.userId === req.user.id).map(({ days, ...t }) => ({ ...t, items: days.reduce((a, d) => a + d.items.length, 0), spent: days.reduce((a, d) => a + d.items.reduce((s, i) => s + (i.cost || 0), 0), 0) }))));

r.post('/', (req, res) => {
  const { name, dest, start, end, budget, travellers } = req.body || {};
  if (clean(name).length < 2) throw bad('Give your trip a name');
  if (!start || !end || end < start) throw bad('Choose valid trip dates');
  if ((new Date(end) - new Date(start)) / 864e5 > 29) throw bad('Trips can be up to 30 days long');
  const city = cityByCode(dest);
  const t = {
    id: uid('TR'), userId: req.user.id, name: clean(name, 80), dest: city?.code || null, destName: city?.city || clean(dest, 60), start, end,
    budget: Math.max(0, Math.round(Number(budget) || 0)), travellers: Math.max(1, Math.min(20, Number(travellers) || 2)),
    cover: u(CITY[city?.code] || SCENIC[1], 1800), notes: '', checklist: [
      { id: uid('C'), text: 'Passport / ID', done: false }, { id: uid('C'), text: 'Travel insurance', done: false }, { id: uid('C'), text: 'Chargers & adapters', done: false }
    ],
    days: buildDays(start, end), shared: false, shareId: crypto.randomBytes(6).toString('hex'), createdAt: now(), updatedAt: now()
  };
  db.trips.unshift(t);
  save();
  res.json(t);
});

r.get('/:id', (req, res) => res.json(own(req)));

r.put('/:id', (req, res) => {
  const t = own(req);
  const { name, start, end, budget, travellers, notes, shared, checklist } = req.body || {};
  if (name !== undefined) t.name = clean(name, 80) || t.name;
  if (start && end) {
    if (end < start) throw bad('End date must be after start date');
    t.start = start;
    t.end = end;
    t.days = buildDays(start, end, t.days);
  }
  if (budget !== undefined) t.budget = Math.max(0, Math.round(Number(budget) || 0));
  if (travellers !== undefined) t.travellers = Math.max(1, Math.min(20, Number(travellers) || 1));
  if (notes !== undefined) t.notes = clean(notes, 5000);
  if (shared !== undefined) t.shared = !!shared;
  if (Array.isArray(checklist)) t.checklist = checklist.slice(0, 50).map((c) => ({ id: c.id || uid('C'), text: clean(c.text, 120), done: !!c.done })).filter((c) => c.text);
  t.updatedAt = now();
  save();
  res.json(t);
});

r.delete('/:id', (req, res) => {
  own(req);
  db.trips.splice(db.trips.findIndex((x) => x.id === req.params.id), 1);
  save();
  res.json({ ok: true });
});

r.post('/:id/days/:dayId/items', (req, res) => {
  const t = own(req);
  const d = t.days.find((x) => x.id === req.params.dayId);
  if (!d) throw bad('Day not found', 404);
  const { title, kind, time, cost, note, link } = req.body || {};
  if (clean(title).length < 2) throw bad('Add a title');
  if (d.items.length >= 30) throw bad('Too many items for one day');
  const item = { id: uid('I'), title: clean(title, 120), kind: KINDS.includes(kind) ? kind : 'sightseeing', time: /^\d{2}:\d{2}$/.test(time || '') ? time : '', cost: Math.max(0, Math.round(Number(cost) || 0)), note: clean(note, 500), link: String(link || '').startsWith('/') ? clean(link, 300) : '' };
  d.items.push(item);
  d.items.sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  t.updatedAt = now();
  save();
  res.json(t);
});

r.delete('/:id/days/:dayId/items/:itemId', (req, res) => {
  const t = own(req);
  const d = t.days.find((x) => x.id === req.params.dayId);
  if (d) d.items = d.items.filter((i) => i.id !== req.params.itemId);
  t.updatedAt = now();
  save();
  res.json(t);
});

r.post('/:id/import/:bookingId', (req, res) => {
  const t = own(req);
  const b = db.bookings.find((x) => x.id === req.params.bookingId && x.userId === req.user.id && x.status === 'confirmed');
  if (!b) throw bad('Booking not found', 404);
  const d = t.days.find((x) => x.date === b.serviceDate) || t.days[0];
  if (d.items.some((i) => i.link === `/booking/${b.id}`)) throw bad('This booking is already in your plan');
  const kind = { flight: 'flight', hotel: 'stay', homestay: 'stay', activity: 'activity', train: 'transport', bus: 'transport', cab: 'transport', cruise: 'stay' }[b.type] || 'note';
  const time = b.details?.legs?.[0]?.depart || b.details?.depart || b.details?.time || b.details?.slot || '';
  d.items.push({ id: uid('I'), title: b.title, kind, time, cost: b.amount, note: `Ref ${b.ref}`, link: `/booking/${b.id}` });
  d.items.sort((a, c) => (a.time || '99').localeCompare(c.time || '99'));
  t.updatedAt = now();
  save();
  res.json(t);
});

export default r;
