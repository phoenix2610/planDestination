import * as C from './catalog.js';

const fail = (m) => { const e = new Error(m); e.status = 400; throw e; };
const int = (v, d = 0) => (Number.isFinite(Number(v)) ? Math.floor(Number(v)) : d);
const nightsBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function resolveItem(item = {}) {
  const t = item.type;
  const ref = item.ref || {};
  const lines = [];
  let title, subtitle, serviceDate, details = {}, cancellable = true;
  const travellerCount = { required: 1 };

  if (t === 'flight') {
    const pax = { adults: Math.max(1, int(ref.pax?.adults, 1)), children: Math.max(0, int(ref.pax?.children)), infants: Math.max(0, int(ref.pax?.infants)) };
    if (pax.adults + pax.children > 9) fail('Maximum 9 travellers allowed');
    if (pax.infants > pax.adults) fail('Infants cannot exceed adults');
    const legs = [ref.outId, ref.retId].filter(Boolean).map((id, i) => {
      const f = C.findFlight(id);
      if (!f) fail('Selected flight is no longer available');
      const fare = f.fares.find((x) => x.key === (i ? ref.retFare : ref.outFare)) || f.fares[0];
      return { ...f, fare };
    });
    if (!legs.length) fail('No flight selected');
    let base = 0;
    legs.forEach((l, i) => {
      const b = l.fare.price * (pax.adults + pax.children) + Math.round(l.fare.price * 0.1) * pax.infants;
      base += b;
      lines.push({ label: `${i ? 'Return' : 'Onward'} · ${l.airline} ${l.flightNo} (${l.fare.name})`, amount: b });
    });
    const seatSel = Array.isArray(ref.seats) ? ref.seats.slice(0, pax.adults + pax.children) : [];
    if (seatSel.length) {
      const map = C.flightSeatMap(legs[0].id).flatMap((r) => r.seats);
      let seatTotal = 0;
      for (const s of seatSel) {
        const seat = map.find((x) => x.id === s);
        if (!seat || seat.booked) fail(`Seat ${s} is not available`);
        seatTotal += seat.price;
      }
      if (seatTotal) lines.push({ label: `Seats (${seatSel.join(', ')})`, amount: seatTotal });
    }
    lines.push({ label: 'Taxes & airport fees', amount: Math.round(base * 0.11) });
    lines.push({ label: 'Convenience fee', amount: 249 });
    if (ref.insurance) lines.push({ label: 'Trip secure insurance', amount: 199 * (pax.adults + pax.children) });
    const o = legs[0];
    title = `${o.fromCity} → ${o.toCity}${legs[1] ? ' (Round trip)' : ''}`;
    subtitle = `${o.airline} ${o.flightNo} · ${o.depart} – ${o.arrive} · ${fmtDate(o.date)}`;
    serviceDate = o.date;
    details = { legs: legs.map((l) => ({ id: l.id, airline: l.airline, flightNo: l.flightNo, from: l.from, to: l.to, fromCity: l.fromCity, toCity: l.toCity, date: l.date, depart: l.depart, arrive: l.arrive, durationText: l.durationText, stops: l.stops, cabin: l.cabin, fare: l.fare, color: l.color })), pax, seats: seatSel };
    travellerCount.required = pax.adults + pax.children + pax.infants;
  } else if (t === 'hotel' || t === 'homestay') {
    const s = C.findStay(ref.stayId);
    if (!s || s.kind !== t) fail('Property not found');
    const room = s.rooms.find((r) => r.key === ref.room) || s.rooms[0];
    const plan = s.plans.find((p) => p.key === ref.plan) || s.plans[0];
    const nights = nightsBetween(ref.checkIn, ref.checkOut);
    if (!(nights >= 1 && nights <= 30)) fail('Choose a valid stay of 1 to 30 nights');
    const rooms = Math.max(1, Math.min(8, int(ref.rooms, 1)));
    const guests = Math.max(1, int(ref.guests, 2));
    if (guests > room.max * rooms) fail(`This room fits up to ${room.max} guests each. Add more rooms.`);
    const perNight = Math.round((s.price * room.mult + plan.add) / 10) * 10;
    const base = perNight * nights * rooms;
    lines.push({ label: `${room.name} · ${plan.name} · ${rooms} room × ${nights} night${nights > 1 ? 's' : ''}`, amount: base });
    lines.push({ label: 'Hotel taxes', amount: Math.round(base * (perNight > 7500 ? 0.18 : 0.12)) });
    title = s.name;
    subtitle = `${s.area}, ${s.city} · ${fmtDate(ref.checkIn)} – ${fmtDate(ref.checkOut)}`;
    serviceDate = ref.checkIn;
    details = { stayId: s.id, name: s.name, city: s.city, area: s.area, image: s.images[0], room: room.name, plan: plan.name, checkIn: ref.checkIn, checkOut: ref.checkOut, nights, rooms, guests, freeCancel: s.freeCancel, stars: s.stars };
  } else if (t === 'train') {
    const tr = C.findTrain(ref.trainId);
    if (!tr) fail('Train not found');
    const cls = tr.classes.find((c) => c.code === ref.cls);
    if (!cls) fail('Select a class');
    const pax = Math.max(1, Math.min(6, int(ref.pax, 1)));
    const base = cls.fare * pax;
    lines.push({ label: `${tr.number} ${tr.name} · ${cls.code} × ${pax}`, amount: base });
    if (['1A', '2A', '3A', 'CC', 'EC'].includes(cls.code)) lines.push({ label: 'GST (AC class)', amount: Math.round(base * 0.05) });
    lines.push({ label: 'Service & gateway fee', amount: 35 });
    title = `${tr.fromCity} → ${tr.toCity}`;
    subtitle = `${tr.number} ${tr.name} · ${cls.code} · ${tr.depart} · ${fmtDate(tr.date)}`;
    serviceDate = tr.date;
    details = { trainId: tr.id, number: tr.number, name: tr.name, from: tr.from, to: tr.to, fromCity: tr.fromCity, toCity: tr.toCity, depart: tr.depart, arrive: tr.arrive, date: tr.date, durationText: tr.durationText, cls: cls.code, status: cls.status, pax };
    travellerCount.required = pax;
  } else if (t === 'bus') {
    const b = C.findBus(ref.busId);
    if (!b) fail('Bus not found');
    const seats = C.busSeats(b);
    const chosen = (ref.seats || []).map((id) => seats.find((s) => s.id === id));
    if (!chosen.length || chosen.length > 6) fail('Select 1 to 6 seats');
    if (chosen.some((s) => !s || s.booked)) fail('One of the selected seats is no longer available');
    const base = chosen.reduce((a, s) => a + s.price, 0);
    lines.push({ label: `${b.operator} · Seats ${chosen.map((s) => s.id).join(', ')}`, amount: base });
    lines.push({ label: 'GST', amount: Math.round(base * 0.05) });
    lines.push({ label: 'Convenience fee', amount: 49 });
    title = `${b.fromCity} → ${b.toCity}`;
    subtitle = `${b.operator} · ${b.type} · ${b.depart} · ${fmtDate(b.date)}`;
    serviceDate = b.date;
    const boarding = b.boarding.find((p) => p.name === ref.boarding) || b.boarding[0];
    const dropping = b.dropping.find((p) => p.name === ref.dropping) || b.dropping[0];
    details = { busId: b.id, operator: b.operator, busType: b.type, fromCity: b.fromCity, toCity: b.toCity, depart: b.depart, arrive: b.arrive, date: b.date, seats: chosen.map((s) => s.id), boarding, dropping };
    travellerCount.required = chosen.length;
  } else if (t === 'cab') {
    const c = C.findCab(ref.cabId);
    if (!c) fail('Cab not available');
    if (!ref.date) fail('Pickup date required');
    lines.push({ label: `${c.name} · ${c.distance} km`, amount: c.fare });
    lines.push({ label: 'GST', amount: Math.round(c.fare * 0.05) });
    title = `${c.fromCity} → ${c.toCity}`;
    subtitle = `${c.name} (${c.models}) · ${fmtDate(ref.date)} ${ref.time || ''}`;
    serviceDate = ref.date;
    details = { cabId: c.id, cab: c.name, models: c.models, fromCity: c.fromCity, toCity: c.toCity, distance: c.distance, trip: c.trip, date: ref.date, time: ref.time || '09:00', pickup: ref.pickup || '', seats: c.seats };
  } else if (t === 'holiday') {
    const p = C.HOLIDAYS.find((x) => x.id === ref.pkgId);
    if (!p) fail('Package not found');
    if (!ref.date) fail('Choose a travel date');
    const adults = Math.max(1, Math.min(12, int(ref.adults, 2)));
    const children = Math.max(0, Math.min(6, int(ref.children)));
    const mult = ref.tier === 'luxury' ? 1.45 : ref.tier === 'deluxe' ? 1.2 : 1;
    const base = Math.round((p.price * adults + p.price * 0.6 * children) * mult / 10) * 10;
    lines.push({ label: `${p.name} · ${adults} adult${adults > 1 ? 's' : ''}${children ? ` + ${children} child` : ''} · ${ref.tier || 'standard'}`, amount: base });
    lines.push({ label: 'GST (5%)', amount: Math.round(base * 0.05) });
    if (ref.insurance) lines.push({ label: 'Trip secure insurance', amount: 199 * (adults + children) });
    title = p.name;
    subtitle = `${p.nights}N/${p.nights + 1}D · ${p.dest} · from ${fmtDate(ref.date)}`;
    serviceDate = ref.date;
    details = { pkgId: p.id, name: p.name, dest: p.dest, nights: p.nights, image: p.image, date: ref.date, adults, children, tier: ref.tier || 'standard', inclusions: p.inclusions };
    travellerCount.required = adults + children;
  } else if (t === 'cruise') {
    const c = C.CRUISES.find((x) => x.id === ref.cruiseId);
    if (!c) fail('Cruise not found');
    const cabin = c.cabins.find((k) => k.key === ref.cabin) || c.cabins[0];
    if (!c.departures.includes(ref.date)) fail('Choose an available sailing date');
    const guests = Math.max(1, Math.min(4, int(ref.guests, 2)));
    const base = cabin.price * guests;
    lines.push({ label: `${cabin.name} × ${guests} guest${guests > 1 ? 's' : ''}`, amount: base });
    lines.push({ label: 'Port charges & taxes', amount: Math.round(base * 0.12) });
    title = `${c.name} Cruise`;
    subtitle = `${c.route} · ${c.nights} nights · ${fmtDate(ref.date)}`;
    serviceDate = ref.date;
    details = { cruiseId: c.id, name: c.name, line: c.line, route: c.route, nights: c.nights, cabin: cabin.name, guests, date: ref.date, image: c.image };
    travellerCount.required = guests;
  } else if (t === 'activity') {
    const a = C.findActivity(ref.actId);
    if (!a) fail('Activity not found');
    if (!ref.date) fail('Choose a date');
    const qty = Math.max(1, Math.min(10, int(ref.qty, 1)));
    const base = a.price * qty;
    lines.push({ label: `${a.name} × ${qty}`, amount: base });
    lines.push({ label: 'Taxes', amount: Math.round(base * 0.18) });
    title = a.name;
    subtitle = `${a.city} · ${fmtDate(ref.date)} · ${ref.slot || a.slots[0]}`;
    serviceDate = ref.date;
    details = { actId: a.id, name: a.name, city: a.city, date: ref.date, slot: ref.slot || a.slots[0], qty, image: a.image, hours: a.hours };
  } else if (t === 'visa') {
    const v = C.VISAS.find((x) => x.slug === ref.slug);
    if (!v) fail('Visa not found');
    const n = Math.max(1, Math.min(9, int(ref.travellers, 1)));
    lines.push({ label: `${v.country} · ${v.type} × ${n}`, amount: v.fee * n });
    lines.push({ label: 'Service charge + GST', amount: 499 * n });
    title = `${v.flag} ${v.country} Visa`;
    subtitle = `${v.type} · Processing ${v.days}`;
    serviceDate = ref.date;
    details = { slug: v.slug, country: v.country, type: v.type, travellers: n, date: ref.date, processing: v.days, status: 'Documents pending' };
    travellerCount.required = n;
  } else if (t === 'insurance') {
    const q = C.insuranceQuote(ref);
    lines.push({ label: `${q.plan.name} plan · ${q.travellers} traveller(s) × ${q.days} day(s)`, amount: q.premium });
    lines.push({ label: 'GST (18%)', amount: Math.round(q.premium * 0.18) });
    title = `Travel Insurance – ${q.plan.name}`;
    subtitle = `${q.region === 'domestic' ? 'Domestic' : 'International'} · ${q.days} days · Cover ${q.plan.cover}`;
    serviceDate = ref.start;
    details = { plan: q.plan.name, cover: q.plan.cover, region: q.region, days: q.days, travellers: q.travellers, start: ref.start, policyNo: null };
    travellerCount.required = q.travellers;
  } else if (t === 'forex') {
    const q = C.forexQuote(ref);
    lines.push({ label: `${q.amount.toLocaleString('en-IN')} ${q.currency.code} @ ₹${q.rate}`, amount: q.inr });
    lines.push({ label: q.product === 'card' ? 'Card issuance fee' : 'Doorstep delivery', amount: q.fee });
    lines.push({ label: 'GST on currency conversion', amount: q.gst });
    title = `Forex ${q.product === 'card' ? 'Card' : 'Cash'} – ${q.currency.code}`;
    subtitle = `${q.currency.flag} ${q.amount.toLocaleString('en-IN')} ${q.currency.name}`;
    serviceDate = ref.date;
    details = { currency: q.currency.code, amount: q.amount, rate: q.rate, product: q.product, address: ref.address || '', date: ref.date };
    cancellable = false;
  } else if (t === 'giftcard') {
    const d = C.GIFT_DESIGNS.find((x) => x.key === ref.design) || C.GIFT_DESIGNS[0];
    const amount = int(ref.amount);
    if (amount < 500 || amount > 50000) fail('Gift card value must be between ₹500 and ₹50,000');
    const qty = Math.max(1, Math.min(10, int(ref.qty, 1)));
    lines.push({ label: `${d.name} gift card ₹${amount.toLocaleString('en-IN')} × ${qty}`, amount: amount * qty });
    title = `${d.name} Gift Card`;
    subtitle = `For ${ref.recipientName || 'recipient'} · ${ref.recipientEmail || ''}`;
    serviceDate = new Date().toISOString().slice(0, 10);
    details = { design: d.key, gradient: d.gradient, amount, qty, recipientName: ref.recipientName || '', recipientEmail: ref.recipientEmail || '', message: ref.message || '' };
    cancellable = false;
    travellerCount.required = 0;
  } else if (t === 'wallet') {
    const amount = int(ref.amount);
    if (amount < 100 || amount > 100000) fail('Top-up amount must be between ₹100 and ₹1,00,000');
    lines.push({ label: 'Wallet top-up', amount });
    title = 'PlanDestination Wallet Top-up';
    subtitle = `Add ₹${amount.toLocaleString('en-IN')} to wallet`;
    serviceDate = new Date().toISOString().slice(0, 10);
    details = { amount };
    cancellable = false;
    travellerCount.required = 0;
  } else {
    fail('Unsupported booking type');
  }

  const subtotal = lines.reduce((a, l) => a + l.amount, 0);
  return { type: t, ref, title, subtitle, serviceDate, details, lines, subtotal, cancellable, travellersRequired: travellerCount.required };
}

export function refundFor(booking) {
  const total = booking.amount;
  const t = booking.type;
  const d = booking.details;
  const hoursLeft = (new Date(booking.serviceDate) - Date.now()) / 3600000;
  let fee = 0;
  let note = '';
  if (t === 'flight') {
    const pax = d.pax.adults + d.pax.children;
    const key = d.legs[0].fare.key;
    fee = key === 'premium' ? 249 : (key === 'flexi' ? 1500 : 3500) * pax;
    note = `${d.legs[0].fare.name} fare cancellation charges`;
  } else if (t === 'hotel' || t === 'homestay') {
    if (d.freeCancel && hoursLeft > 24) { fee = 0; note = 'Free cancellation'; } else { fee = Math.round(total * 0.5); note = 'Non-refundable window: 50% charged'; }
  } else if (t === 'train') {
    fee = Math.round(total * (hoursLeft > 48 ? 0.1 : 0.25)) + 60;
    note = 'Railway cancellation charges';
  } else if (t === 'bus') {
    fee = Math.round(total * (hoursLeft > 24 ? 0.15 : 0.5));
    note = 'Operator cancellation policy';
  } else if (t === 'cab') {
    fee = hoursLeft > 6 ? 0 : Math.round(total * 0.25);
    note = hoursLeft > 6 ? 'Free cancellation (6+ hours before pickup)' : 'Late cancellation fee';
  } else {
    fee = Math.round(total * (hoursLeft > 168 ? 0.1 : 0.3));
    note = 'Standard cancellation policy';
  }
  fee = Math.min(total, fee);
  return { fee, refund: Math.max(0, total - fee), note };
}
