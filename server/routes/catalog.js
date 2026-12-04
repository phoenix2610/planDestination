import { Router } from 'express';
import * as C from '../lib/catalog.js';
import { resolveItem } from '../lib/pricing.js';
import { db, save, uid, now } from '../lib/db.js';
import { bad, requireAuth } from './middleware.js';

const r = Router();

r.get('/cities', (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const scope = req.query.scope;
  let list = C.CITIES;
  if (scope === 'india') list = list.filter((c) => c.country === 'India');
  if (scope === 'rail') list = list.filter((c) => c.station);
  if (q) list = list.filter((c) => [c.city, c.code, c.airport, c.country, c.station].join(' ').toLowerCase().includes(q));
  res.json(list);
});

r.get('/flights', (req, res) => {
  const { from, to, date, ret, cabin } = req.query;
  res.json({
    outbound: C.searchFlights({ from, to, date, cabin }),
    inbound: ret ? C.searchFlights({ from: to, to: from, date: ret, cabin }) : [],
    from: C.cityByCode(from), to: C.cityByCode(to)
  });
});
r.get('/flights/:id', (req, res) => {
  const f = C.findFlight(req.params.id);
  if (!f) throw bad('Flight not found', 404);
  res.json(f);
});
r.get('/flights/:id/seats', (req, res) => res.json(C.flightSeatMap(req.params.id)));
r.get('/flight-status', (req, res) => {
  const { flightNo, date } = req.query;
  if (!/^[A-Za-z]{2}-?\d{2,4}$/.test(flightNo || '')) throw bad('Enter a valid flight number, e.g. SK-482');
  res.json(C.flightStatus(String(flightNo).replace(/^([A-Za-z]{2})(\d)/, '$1-$2'), date || new Date().toISOString().slice(0, 10)));
});

const withUserReviews = (s) => {
  const extra = db.reviews.filter((x) => x.stayId === s.id);
  const all = [...extra, ...s.reviews];
  const rating = extra.length ? Math.round(((s.rating * s.reviewsCount + extra.reduce((a, x) => a + x.rating, 0)) / (s.reviewsCount + extra.length)) * 10) / 10 : s.rating;
  return { ...s, reviews: all, rating, reviewsCount: s.reviewsCount + extra.length };
};
r.get('/hotels', (req, res) => res.json({ city: C.cityByCode(req.query.city), results: C.searchHotels(req.query.city).map(withUserReviews) }));
r.get('/homestays', (req, res) => res.json({ city: C.cityByCode(req.query.city), results: C.searchHomestays(req.query.city).map(withUserReviews) }));
r.get('/stays/:id', (req, res) => {
  const s = C.findStay(req.params.id);
  if (!s) throw bad('Property not found', 404);
  res.json(withUserReviews(s));
});
r.post('/stays/:id/reviews', requireAuth, (req, res) => {
  const s = C.findStay(req.params.id);
  if (!s) throw bad('Property not found', 404);
  const rating = Math.round(Number(req.body.rating));
  const text = String(req.body.text || '').trim();
  if (!(rating >= 1 && rating <= 5)) throw bad('Rating must be 1 to 5');
  if (text.length < 10) throw bad('Please write at least 10 characters');
  const review = { id: uid('R'), stayId: s.id, userId: req.user.id, name: req.user.name.split(' ')[0], rating, text: text.slice(0, 1000), trip: req.body.trip || 'Couple', date: now().slice(0, 10) };
  db.reviews.unshift(review);
  save();
  res.json(review);
});

r.get('/trains', (req, res) => res.json({ results: C.searchTrains(req.query), from: C.cityByCode(req.query.from), to: C.cityByCode(req.query.to) }));
r.get('/pnr/:pnr', (req, res) => {
  const b = db.bookings.find((x) => x.type === 'train' && x.pnr === req.params.pnr && x.status !== 'pending');
  if (!b) throw bad('No booking found for this PNR', 404);
  res.json({ pnr: b.pnr, status: b.status, train: b.details, passengers: b.travellers.map((t, i) => ({ name: t.name, seat: b.extra?.berths?.[i] })) });
});

r.get('/buses', (req, res) => res.json({ results: C.searchBuses(req.query) }));
r.get('/buses/:id/seats', (req, res) => {
  const b = C.findBus(req.params.id);
  if (!b) throw bad('Bus not found', 404);
  res.json({ bus: b, seats: C.busSeats(b) });
});

r.get('/cabs', (req, res) => res.json(C.searchCabs(req.query)));

r.get('/holidays', (req, res) => {
  const { theme, q, region } = req.query;
  let list = C.HOLIDAYS;
  if (theme) list = list.filter((p) => p.themes.includes(theme));
  if (region === 'india') list = list.filter((p) => p.country === 'India');
  if (region === 'intl') list = list.filter((p) => p.country !== 'India');
  if (q) list = list.filter((p) => `${p.name} ${p.dest} ${p.country}`.toLowerCase().includes(String(q).toLowerCase()));
  res.json(list);
});
r.get('/holidays/:id', (req, res) => {
  const p = C.HOLIDAYS.find((x) => x.id === req.params.id);
  if (!p) throw bad('Package not found', 404);
  res.json(p);
});

r.get('/cruises', (req, res) => res.json(C.CRUISES));
r.get('/cruises/:id', (req, res) => {
  const c = C.CRUISES.find((x) => x.id === req.params.id);
  if (!c) throw bad('Cruise not found', 404);
  res.json(c);
});

r.get('/activities', (req, res) => res.json({ city: C.cityByCode(req.query.city), results: C.searchActivities(req.query.city) }));
r.get('/activities/:id', (req, res) => {
  const a = C.findActivity(req.params.id);
  if (!a) throw bad('Activity not found', 404);
  res.json(a);
});

r.get('/visas', (req, res) => res.json(C.VISAS));
r.get('/visas/:slug', (req, res) => {
  const v = C.VISAS.find((x) => x.slug === req.params.slug);
  if (!v) throw bad('Visa not found', 404);
  res.json(v);
});

r.get('/insurance/plans', (req, res) => res.json(C.INSURANCE_PLANS));
r.get('/insurance/quote', (req, res) => res.json(C.insuranceQuote(req.query)));
r.get('/forex', (req, res) => res.json(C.FOREX));
r.get('/forex/quote', (req, res) => res.json(C.forexQuote(req.query)));
r.get('/giftcards/designs', (req, res) => res.json(C.GIFT_DESIGNS));

const today = () => new Date().toISOString().slice(0, 10);
r.get('/offers', (req, res) => res.json(db.coupons.filter((c) => c.active !== false && (!c.expires || c.expires >= today())).map(({ uses, ...c }) => c)));
r.post('/coupons/apply', (req, res) => {
  const q = resolveItem(req.body.item);
  const out = C.applyCoupon(req.body.code, q.type, q.subtotal, db.coupons);
  if (out.error) throw bad(out.error);
  res.json({ code: out.coupon.code, title: out.coupon.title, discount: out.discount });
});
r.post('/quote', (req, res) => res.json(resolveItem(req.body)));

r.get('/fare-calendar', (req, res) => res.json(C.fareCalendar(req.query)));
r.get('/explore', (req, res) => res.json(C.explore(req.query)));
r.get('/train-status', (req, res) => {
  const n = String(req.query.number || '').trim();
  if (!/^\d{5}$/.test(n)) throw bad('Enter a valid 5-digit train number');
  res.json(C.trainStatus(n, req.query.date || new Date().toISOString().slice(0, 10)));
});

r.get('/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q.length < 2) return res.json([]);
  const has = (s) => String(s).toLowerCase().includes(q);
  const out = [];
  const d = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const d2 = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
  for (const c of C.CITIES.filter((c) => has(c.city) || has(c.code) || has(c.country)).slice(0, 4)) {
    out.push({ group: 'Hotels', title: `Hotels in ${c.city}`, sub: c.country, to: `/hotels/search?city=${c.code}&in=${d}&out=${d2}&rooms=1&guests=2` });
    out.push({ group: 'Flights', title: `Flights to ${c.city}`, sub: `${c.code} · ${c.airport}`, to: `/flights/search?from=${c.code === 'DEL' ? 'BOM' : 'DEL'}&to=${c.code}&date=${d}&cabin=economy&adults=1&children=0&infants=0` });
    out.push({ group: 'Activities', title: `Things to do in ${c.city}`, sub: 'Tours & experiences', to: `/activities?city=${c.code}` });
  }
  C.HOLIDAYS.filter((h) => has(h.name) || has(h.dest) || has(h.country) || h.themes.some(has)).slice(0, 5).forEach((h) => out.push({ group: 'Holidays', title: h.name, sub: `${h.nights}N/${h.nights + 1}D · from ₹${h.price.toLocaleString('en-IN')}`, to: `/holidays/${h.id}` }));
  C.CRUISES.filter((c) => has(c.name) || has(c.route)).slice(0, 3).forEach((c) => out.push({ group: 'Cruises', title: `${c.name} Cruise`, sub: c.route, to: `/cruises/${c.id}` }));
  C.VISAS.filter((v) => has(v.country)).slice(0, 3).forEach((v) => out.push({ group: 'Visa', title: `${v.flag} ${v.country} visa`, sub: v.type, to: `/visa/${v.slug}` }));
  C.GUIDES.filter((g) => has(g.title) || has(g.tag)).slice(0, 3).forEach((g) => out.push({ group: 'Guides', title: g.title, sub: `${g.read} min read`, to: `/guides/${g.slug}` }));
  const pages = [['Wallet', '/wallet'], ['My Trips', '/trips'], ['Trip Planner', '/planner'], ['Explore by budget', '/explore'], ['Refer & earn', '/refer'], ['Rewards', '/rewards'], ['Flight status', '/flight-status'], ['Train running status', '/trains?tab=status'], ['Group bookings', '/group-booking'], ['Help & support', '/support'], ['Offers', '/offers'], ['Gift cards', '/gift-cards'], ['Forex', '/forex'], ['Insurance', '/insurance']];
  pages.filter(([t]) => has(t)).forEach(([t, to]) => out.push({ group: 'Pages', title: t, sub: 'Go to page', to }));
  res.json(out.slice(0, 24));
});

r.post('/group-requests', (req, res) => {
  const { name, email, phone, type, from, to, date, size, budget, notes } = req.body || {};
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email || '')) throw bad('Enter your name and a valid email');
  if (!/^[6-9]\d{9}$/.test(phone || '')) throw bad('Enter a valid 10-digit mobile number');
  const n = Number(size);
  if (!(n >= 10 && n <= 500)) throw bad('Group size must be between 10 and 500');
  const t = { id: uid('TK'), userId: req.user?.id || null, email, subject: `Group ${type || 'travel'} request · ${n} travellers`, category: 'Group Booking', bookingId: null, status: 'open', priority: 'high',
    messages: [{ from: 'user', text: `${name} (${phone}) requests a group ${type || 'trip'} for ${n} people${from ? ` from ${from}` : ''}${to ? ` to ${to}` : ''}${date ? ` on ${date}` : ''}. Budget: ${budget || 'flexible'}. ${notes || ''}`, at: now() },
      { from: 'agent', name: 'Groups Desk', text: 'Thank you! A group travel specialist will share a custom quote within 24 hours. Groups of 10+ get up to 18% off published fares.', at: now() }],
    createdAt: now(), updatedAt: now() };
  db.tickets.unshift(t);
  save();
  res.json({ ok: true, id: t.id });
});

r.post('/assistant', (req, res) => res.json(assistant(String(req.body.message || ''), req.user)));

r.get('/guides', (req, res) => res.json(C.GUIDES.map(({ body, ...g }) => g)));
r.get('/guides/:slug', (req, res) => {
  const g = C.GUIDES.find((x) => x.slug === req.params.slug);
  if (!g) throw bad('Article not found', 404);
  res.json(g);
});

r.post('/newsletter', (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw bad('Enter a valid email');
  if (!db.subscribers.includes(email)) db.subscribers.push(email);
  save();
  res.json({ ok: true });
});

r.post('/contact', (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name || !email || !message) throw bad('All fields are required');
  db.tickets.unshift({ id: uid('TK'), userId: req.user?.id || null, subject: `Contact form: ${name}`, category: 'General', bookingId: null, status: 'open', priority: 'normal', email, messages: [{ from: 'user', text: message, at: now() }], createdAt: now(), updatedAt: now() });
  save();
  res.json({ ok: true });
});

export default r;

function assistant(msg, user) {
  const m = msg.toLowerCase();
  const d = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const d2 = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
  const found = C.CITIES.map((c) => ({ c, i: Math.min(...[c.city.toLowerCase(), c.code.toLowerCase()].map((k) => { const x = m.search(new RegExp(`\\b${k.replace(/[^a-z ]/g, '')}\\b`)); return x < 0 ? Infinity : x; })) })).filter((x) => x.i < Infinity).sort((a, b) => a.i - b.i).map((x) => x.c);
  const budget = Number((m.match(/(?:₹|rs\.?|inr|under|below|budget)\s*([\d,]+)\s*(k|l|lakh)?/) || [])[1]?.replace(/,/g, '')) * ((m.match(/(?:₹|rs\.?|inr|under|below|budget)\s*[\d,]+\s*(k|l|lakh)/) || [])[1] === 'k' ? 1000 : /lakh|\dl\b/.test(m) ? 100000 : 1) || null;
  const reply = (text, actions = []) => ({ reply: text, actions });
  if (/^(hi|hello|hey|namaste)\b/.test(m)) return reply(`Hi${user ? ` ${user.name.split(' ')[0]}` : ''}! I can find flights, hotels, holidays and trains, or help with refunds, cancellations and payments. Try “flights from Delhi to Goa” or “hotels in Jaipur”.`, [{ label: 'Explore by budget', to: '/explore' }, { label: 'Today’s offers', to: '/offers' }]);
  if (/refund|money back/.test(m)) return reply('Wallet refunds are instant and card/bank refunds take 5–7 working days. You can see the exact refund before cancelling from My Trips.', [{ label: 'My Trips', to: '/trips' }, { label: 'Raise a ticket', to: '/support' }]);
  if (/cancel/.test(m)) return reply('Open the booking in My Trips and tap “Cancel booking”. You’ll see the charges and refund before confirming.', [{ label: 'My Trips', to: '/trips' }]);
  if (/pay|card|upi|otp|declin|failed/.test(m)) return reply('PlanPay supports cards, UPI, net banking, wallet, EMI and Pay Later. If money was debited but the booking failed, it’s auto-refunded within 48 hours.', [{ label: 'Payment help', to: '/support' }, { label: 'Wallet', to: '/wallet' }]);
  if (/check.?in|boarding/.test(m)) return reply('Web check-in is available from your flight booking page. You’ll get a boarding pass with QR code.', [{ label: 'My Trips', to: '/trips' }]);
  if (/pnr|running status|where is my train|train status/.test(m)) return reply('You can check PNR or live running status on the Trains page.', [{ label: 'Train status', to: '/trains?tab=status' }]);
  if (/flight status|delayed|gate/.test(m)) return reply('Track any flight in real time.', [{ label: 'Flight status', to: '/flight-status' }]);
  if (/visa/.test(m)) {
    const v = C.VISAS.find((x) => m.includes(x.country.toLowerCase().split(' ')[0]) || m.includes(x.slug));
    return v ? reply(`${v.flag} ${v.country}: ${v.type}, fee ₹${v.fee.toLocaleString('en-IN')}, processing ${v.days}.`, [{ label: `Apply for ${v.country} visa`, to: `/visa/${v.slug}` }]) : reply('We process visas for 12 countries including UAE, Singapore, Schengen, UK and USA.', [{ label: 'All visas', to: '/visa' }]);
  }
  if (/train/.test(m) && found.length >= 2) return reply(`Here are trains from ${found[0].city} to ${found[1].city}.`, [{ label: `Trains ${found[0].city} → ${found[1].city}`, to: `/trains?from=${found[0].code}&to=${found[1].code}&date=${d}` }]);
  if (/bus/.test(m) && found.length >= 2) return reply(`Showing buses from ${found[0].city} to ${found[1].city}.`, [{ label: `Buses ${found[0].city} → ${found[1].city}`, to: `/buses?from=${found[0].code}&to=${found[1].code}&date=${d}` }]);
  if (/cab|taxi/.test(m) && found.length) return reply('Book outstation cabs, airport transfers or hourly rentals.', [{ label: 'Book a cab', to: `/cabs?trip=${found[1] ? 'oneway' : 'airport'}&from=${found[0].code}&to=${(found[1] || found[0]).code}&date=${d}&time=09:00&hours=8` }]);
  if (/(flight|fly|ticket)/.test(m) && found.length) {
    const [a, b] = found.length >= 2 ? found : [C.cityByCode(user?.city === 'Bengaluru' ? 'BLR' : 'DEL'), found[0]];
    const list = C.searchFlights({ from: a.code, to: b.code, date: d });
    return reply(list.length ? `Flights from ${a.city} to ${b.city} start at ₹${list[0].price.toLocaleString('en-IN')} on ${d}. The cheapest is ${list[0].airline} at ${list[0].depart}.` : 'No flights found for that route.', [{ label: `See flights ${a.code} → ${b.code}`, to: `/flights/search?from=${a.code}&to=${b.code}&date=${d}&cabin=economy&adults=1&children=0&infants=0` }, { label: 'Fare calendar', to: `/flights/search?from=${a.code}&to=${b.code}&date=${d}&cabin=economy&adults=1&children=0&infants=0&cal=1` }]);
  }
  if (/(hotel|stay|room|resort|villa|homestay)/.test(m) && found.length) {
    const kind = /villa|homestay/.test(m) ? 'homestays' : 'hotels';
    const list = kind === 'hotels' ? C.searchHotels(found[0].code) : C.searchHomestays(found[0].code);
    const best = [...list].sort((a, b) => b.rating - a.rating)[0];
    return reply(`${list.length} ${kind} in ${found[0].city}, from ₹${Math.min(...list.map((h) => h.price)).toLocaleString('en-IN')}/night. Top rated: ${best.name} (${best.rating}★).`, [{ label: `${kind === 'hotels' ? 'Hotels' : 'Homestays'} in ${found[0].city}`, to: `/${kind}/search?city=${found[0].code}&in=${d}&out=${d2}&rooms=1&guests=2` }, { label: best.name, to: `/${kind}/${best.id}?in=${d}&out=${d2}&rooms=1&guests=2` }]);
  }
  if (/holiday|package|honeymoon|trip|vacation|getaway|weekend/.test(m) || budget) {
    const theme = ['honeymoon', 'family', 'adventure', 'beach', 'mountains', 'luxury'].find((t) => m.includes(t));
    let list = C.HOLIDAYS.filter((h) => (!theme || h.themes.map((x) => x.toLowerCase()).includes(theme)) && (!budget || h.price <= budget) && (!found.length || found.some((c) => h.dest.toLowerCase().includes(c.city.toLowerCase()) || h.country === c.country)));
    if (!list.length) list = C.HOLIDAYS.filter((h) => !budget || h.price <= budget);
    return reply(list.length ? `I found ${list.length} package${list.length > 1 ? 's' : ''}${theme ? ` for ${theme}` : ''}${budget ? ` under ₹${budget.toLocaleString('en-IN')}` : ''}. Top picks:` : 'Nothing matches that budget — try Explore to see what fits.', list.slice(0, 3).map((h) => ({ label: `${h.name} · ₹${h.price.toLocaleString('en-IN')}`, to: `/holidays/${h.id}` })).concat([{ label: 'Explore by budget', to: `/explore${budget ? `?budget=${budget}` : ''}` }]));
  }
  if (found.length) return reply(`What would you like in ${found[0].city}?`, [{ label: 'Hotels', to: `/hotels/search?city=${found[0].code}&in=${d}&out=${d2}&rooms=1&guests=2` }, { label: 'Flights', to: `/flights/search?from=${found[0].code === 'DEL' ? 'BOM' : 'DEL'}&to=${found[0].code}&date=${d}&cabin=economy&adults=1&children=0&infants=0` }, { label: 'Things to do', to: `/activities?city=${found[0].code}` }]);
  return reply('I didn’t quite get that. I can help with flights, hotels, holidays, trains, buses, visas, refunds and payments.', [{ label: 'Talk to support', to: '/support' }, { label: 'Search everything', to: '/?search=1' }]);
}
