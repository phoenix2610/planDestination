import { u, CITY, HOTEL, VILLA, HOLIDAY, SCENIC, CRUISE, ACTIVITY } from '../../shared/photos.js';
export function hashStr(s) {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

export function rng(seed) {
  let a = typeof seed === 'number' ? seed : hashStr(String(seed));
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const between = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const round10 = (n) => Math.round(n / 10) * 10;
const shuffle = (r, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const CITIES = [
  { code: 'DEL', city: 'New Delhi', airport: 'Indira Gandhi International Airport', country: 'India', lat: 28.56, lon: 77.1, station: 'NDLS' },
  { code: 'BOM', city: 'Mumbai', airport: 'Chhatrapati Shivaji Maharaj International Airport', country: 'India', lat: 19.09, lon: 72.87, station: 'CSMT' },
  { code: 'BLR', city: 'Bengaluru', airport: 'Kempegowda International Airport', country: 'India', lat: 13.2, lon: 77.71, station: 'SBC' },
  { code: 'MAA', city: 'Chennai', airport: 'Chennai International Airport', country: 'India', lat: 12.99, lon: 80.17, station: 'MAS' },
  { code: 'CCU', city: 'Kolkata', airport: 'Netaji Subhas Chandra Bose International Airport', country: 'India', lat: 22.65, lon: 88.45, station: 'HWH' },
  { code: 'HYD', city: 'Hyderabad', airport: 'Rajiv Gandhi International Airport', country: 'India', lat: 17.24, lon: 78.43, station: 'SC' },
  { code: 'GOI', city: 'Goa', airport: 'Dabolim Airport', country: 'India', lat: 15.38, lon: 73.83, station: 'MAO' },
  { code: 'JAI', city: 'Jaipur', airport: 'Jaipur International Airport', country: 'India', lat: 26.82, lon: 75.81, station: 'JP' },
  { code: 'PNQ', city: 'Pune', airport: 'Pune Airport', country: 'India', lat: 18.58, lon: 73.92, station: 'PUNE' },
  { code: 'AMD', city: 'Ahmedabad', airport: 'Sardar Vallabhbhai Patel International Airport', country: 'India', lat: 23.07, lon: 72.63, station: 'ADI' },
  { code: 'COK', city: 'Kochi', airport: 'Cochin International Airport', country: 'India', lat: 10.15, lon: 76.4, station: 'ERS' },
  { code: 'IXL', city: 'Leh', airport: 'Kushok Bakula Rimpochee Airport', country: 'India', lat: 34.14, lon: 77.55, station: 'LEH' },
  { code: 'SXR', city: 'Srinagar', airport: 'Srinagar International Airport', country: 'India', lat: 33.99, lon: 74.77, station: 'SINA' },
  { code: 'UDR', city: 'Udaipur', airport: 'Maharana Pratap Airport', country: 'India', lat: 24.62, lon: 73.9, station: 'UDZ' },
  { code: 'VNS', city: 'Varanasi', airport: 'Lal Bahadur Shastri Airport', country: 'India', lat: 25.45, lon: 82.86, station: 'BSB' },
  { code: 'IXZ', city: 'Port Blair', airport: 'Veer Savarkar International Airport', country: 'India', lat: 11.64, lon: 92.73, station: 'PBL' },
  { code: 'LKO', city: 'Lucknow', airport: 'Chaudhary Charan Singh Airport', country: 'India', lat: 26.76, lon: 80.88, station: 'LKO' },
  { code: 'IXC', city: 'Chandigarh', airport: 'Chandigarh International Airport', country: 'India', lat: 30.67, lon: 76.79, station: 'CDG' },
  { code: 'DXB', city: 'Dubai', airport: 'Dubai International Airport', country: 'UAE', lat: 25.25, lon: 55.36 },
  { code: 'SIN', city: 'Singapore', airport: 'Changi Airport', country: 'Singapore', lat: 1.36, lon: 103.99 },
  { code: 'BKK', city: 'Bangkok', airport: 'Suvarnabhumi Airport', country: 'Thailand', lat: 13.69, lon: 100.75 },
  { code: 'LHR', city: 'London', airport: 'Heathrow Airport', country: 'United Kingdom', lat: 51.47, lon: -0.45 },
  { code: 'CDG', city: 'Paris', airport: 'Charles de Gaulle Airport', country: 'France', lat: 49.01, lon: 2.55 },
  { code: 'JFK', city: 'New York', airport: 'John F. Kennedy International Airport', country: 'USA', lat: 40.64, lon: -73.78 },
  { code: 'DPS', city: 'Bali', airport: 'Ngurah Rai International Airport', country: 'Indonesia', lat: -8.75, lon: 115.17 },
  { code: 'MLE', city: 'Malé', airport: 'Velana International Airport', country: 'Maldives', lat: 4.19, lon: 73.53 },
  { code: 'KUL', city: 'Kuala Lumpur', airport: 'Kuala Lumpur International Airport', country: 'Malaysia', lat: 2.74, lon: 101.7 },
  { code: 'ZRH', city: 'Zurich', airport: 'Zurich Airport', country: 'Switzerland', lat: 47.46, lon: 8.55 }
];

export const cityByCode = (c) => CITIES.find((x) => x.code === String(c).toUpperCase());

export function distanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)));
}

const pad = (n) => String(n).padStart(2, '0');
const hm = (mins) => `${pad(Math.floor((mins % 1440) / 60))}:${pad(Math.round(mins % 60))}`;
const dur = (mins) => `${Math.floor(mins / 60)}h ${pad(Math.round(mins % 60))}m`;

export const AIRLINES = [
  { code: 'AI', name: 'AeroIndus', color: '#c2410c' },
  { code: 'SK', name: 'SkyLark', color: '#1d4ed8' },
  { code: 'BJ', name: 'BlueJet', color: '#0891b2' },
  { code: 'SF', name: 'Saffron Air', color: '#ea580c' },
  { code: 'NM', name: 'Nimbus Airways', color: '#7c3aed' },
  { code: 'CR', name: 'Coral Wings', color: '#e11d48' },
  { code: 'GL', name: 'Gulf Lumina', color: '#a16207' }
];

const CABIN_MULT = { economy: 1, premium: 1.65, business: 3.1, first: 5.2 };

export function searchFlights({ from, to, date, cabin = 'economy' }) {
  const A = cityByCode(from);
  const B = cityByCode(to);
  if (!A || !B || A.code === B.code || !date) return [];
  const r = rng(`fl-${A.code}-${B.code}-${date}`);
  const dist = distanceKm(A, B);
  const intl = A.country !== B.country;
  const base = dist / 760 * 60 + 35;
  const day = new Date(date).getDay();
  const dayFactor = day === 5 || day === 0 ? 1.15 : 1;
  const count = between(r, 12, 18);
  const list = [];
  for (let i = 0; i < count; i++) {
    const airline = intl && r() < 0.35 ? AIRLINES[6] : pick(r, AIRLINES.slice(0, 6));
    const stops = dist < 700 ? (r() < 0.85 ? 0 : 1) : r() < 0.5 ? 0 : r() < 0.85 ? 1 : 2;
    const duration = Math.round(base + stops * (60 + r() * 110));
    const dep = (between(r, 0, 95) * 15) % 1440;
    const arr = dep + duration;
    const via = stops ? shuffle(r, CITIES.filter((c) => c.code !== A.code && c.code !== B.code && (intl || c.country === 'India'))).slice(0, stops).map((c) => c.code) : [];
    const price = round10((dist * (intl ? 5.4 : 4.4) + 2100) * (0.78 + r() * 0.62) * (stops ? 0.86 : 1) * dayFactor * (CABIN_MULT[cabin] || 1));
    list.push({
      id: `${A.code}_${B.code}_${date}_${cabin}_${i}`,
      airline: airline.name,
      airlineCode: airline.code,
      color: airline.color,
      flightNo: `${airline.code}-${between(r, 101, 989)}`,
      from: A.code, to: B.code, fromCity: A.city, toCity: B.city,
      date, cabin,
      depart: hm(dep), arrive: hm(arr), nextDay: arr >= 1440 ? Math.floor(arr / 1440) : 0,
      depMins: dep, duration, durationText: dur(duration), stops, via,
      aircraft: pick(r, ['A320neo', 'B737 MAX', 'A321', 'B787-9', 'A350-900', 'ATR 72']),
      seatsLeft: between(r, 2, 30),
      refundable: r() > 0.3,
      meal: r() > 0.5 || intl,
      price,
      fares: [
        { key: 'saver', name: 'Saver', price, baggage: '15 kg check-in, 7 kg cabin', cancel: 'Cancellation fee ₹3,500', change: 'Change fee ₹2,999', seat: 'Chargeable seats' },
        { key: 'flexi', name: 'Flexi', price: round10(price * 1.13), baggage: '20 kg check-in, 7 kg cabin', cancel: 'Cancellation fee ₹1,500', change: 'Free date change', seat: 'Free standard seat' },
        { key: 'premium', name: 'Super Flexi', price: round10(price * 1.3), baggage: '30 kg check-in, 10 kg cabin', cancel: 'Free cancellation', change: 'Free date change', seat: 'Free any seat + meal' }
      ]
    });
  }
  return list.sort((x, y) => x.price - y.price);
}

export function findFlight(id) {
  const [from, to, date, cabin] = String(id).split('_');
  return searchFlights({ from, to, date, cabin }).find((f) => f.id === id);
}

export function flightSeatMap(id) {
  const r = rng(`seat-${id}`);
  const rows = [];
  for (let row = 1; row <= 30; row++) {
    const seats = ['A', 'B', 'C', 'D', 'E', 'F'].map((l) => {
      const exit = row === 12 || row === 13;
      const front = row <= 4;
      const window = l === 'A' || l === 'F';
      let price = 0;
      if (front) price = 899;
      else if (exit) price = 699;
      else if (window || l === 'C' || l === 'D') price = 249;
      return { id: `${row}${l}`, booked: r() < 0.42, price, exit, window };
    });
    rows.push({ row, seats });
  }
  return rows;
}

export function flightStatus(flightNo, date) {
  const r = rng(`fs-${flightNo}-${date}`);
  const all = CITIES.filter((c) => c.country === 'India');
  const [a, b] = shuffle(r, all).slice(0, 2);
  const dep = between(r, 20, 90) * 15;
  const duration = Math.round(distanceKm(a, b) / 760 * 60 + 35);
  const delay = r() < 0.35 ? between(r, 1, 8) * 10 : 0;
  const statuses = ['Scheduled', 'Boarding', 'Departed', 'In Air', 'Landed'];
  const st = pick(r, statuses);
  return {
    flightNo: flightNo.toUpperCase(), date,
    airline: (AIRLINES.find((x) => flightNo.toUpperCase().startsWith(x.code)) || pick(r, AIRLINES)).name,
    from: a, to: b,
    scheduledDep: hm(dep), estimatedDep: hm(dep + delay),
    scheduledArr: hm(dep + duration), estimatedArr: hm(dep + duration + delay),
    terminal: `T${between(r, 1, 3)}`, gate: `${pick(r, ['A', 'B', 'C', 'D'])}${between(r, 1, 28)}`, belt: between(r, 1, 12),
    delay, status: delay && st === 'Scheduled' ? 'Delayed' : st,
    progress: { Scheduled: 0, Delayed: 0, Boarding: 8, Departed: 20, 'In Air': 60, Landed: 100 }[delay && st === 'Scheduled' ? 'Delayed' : st]
  };
}

const AREAS = ['City Centre', 'Old Town', 'Beachfront', 'Business District', 'Lakeside', 'Near Airport', 'Heritage Quarter', 'Hill View', 'Riverside', 'Marina'];
const HOTEL_A = ['The Grand', 'Azure', 'Royal', 'Imperial', 'Serene', 'The Oberon', 'Ivory', 'Emerald', 'Regal', 'Sapphire', 'Amber', 'The Palms', 'Monarch', 'Lotus', 'Velvet', 'Crescent'];
const HOTEL_B = ['Palace', 'Residency', 'Bay Resort', 'Suites', 'Retreat', 'Inn & Spa', 'Heritage Hotel', 'Grand Hotel', 'Boutique Stay', 'Towers', 'Courtyard', 'Sanctuary'];
const STAY_A = ['Villa', 'Cottage', 'The Nest', 'Casa', 'Farmhouse', 'Treehouse', 'Bungalow', 'Haveli', 'Chalet', 'Loft'];
const STAY_B = ['Serenity', 'Bougainvillea', 'Pinewood', 'Monsoon', 'Sunbeam', 'Wildflower', 'Coconut Grove', 'Mistral', 'Saffron', 'Driftwood', 'Juniper'];
export const AMENITIES = ['Free Wi-Fi', 'Swimming Pool', 'Spa', 'Gym', 'Restaurant', 'Bar', 'Airport Shuttle', 'Parking', 'Room Service', 'Kids Play Area', 'Beach Access', 'Breakfast', 'Pet Friendly', 'EV Charging', 'Business Centre', 'Kitchen', 'Bonfire', 'Garden'];
const REVIEWERS = ['Aarav', 'Ishita', 'Kabir', 'Meera', 'Rohan', 'Ananya', 'Vikram', 'Sara', 'Dev', 'Nisha', 'Arjun', 'Tara', 'Neil', 'Zoya'];
const REVIEW_TEXT = [
  'Spotless rooms and incredibly warm staff. Breakfast spread was excellent.',
  'Great location, walking distance to everything. Would stay again.',
  'The view from our room was breathtaking. Check-in was quick and smooth.',
  'Good value for money. Pool area could be cleaner but overall a lovely stay.',
  'Loved the ambience and the spa. Perfect for a weekend getaway.',
  'Service was a bit slow at dinner, but the rooms more than made up for it.',
  'Beautifully designed property with thoughtful touches everywhere.',
  'Ideal for families. Kids loved the play area and the pool.'
];

function buildStays(cityCode, kind) {
  const C = cityByCode(cityCode);
  if (!C) return [];
  const r = rng(`${kind}-${C.code}`);
  const n = kind === 'hotel' ? 16 : 12;
  const list = [];
  const used = new Set();
  for (let i = 0; i < n; i++) {
    let name;
    do {
      name = kind === 'hotel' ? `${pick(r, HOTEL_A)} ${pick(r, HOTEL_B)}` : `${pick(r, STAY_A)} ${pick(r, STAY_B)}`;
    } while (used.has(name));
    used.add(name);
    const stars = kind === 'hotel' ? between(r, 3, 5) : between(r, 3, 4);
    const rating = Math.round((3.6 + r() * 1.35) * 10) / 10;
    const base = kind === 'hotel' ? round10((stars === 5 ? 7800 : stars === 4 ? 4200 : 2100) * (0.75 + r() * 0.9)) : round10(3200 + r() * 9000);
    const amenities = shuffle(r, AMENITIES).slice(0, between(r, 6, 11));
    const rooms = kind === 'hotel'
      ? [
          { key: 'deluxe', name: 'Deluxe Room', size: `${between(r, 240, 320)} sq ft`, bed: 'King or Twin', mult: 1, max: 2 },
          { key: 'premium', name: 'Premium Room with View', size: `${between(r, 330, 420)} sq ft`, bed: 'King bed', mult: 1.35, max: 3 },
          { key: 'suite', name: 'Executive Suite', size: `${between(r, 520, 780)} sq ft`, bed: 'King bed + Living area', mult: 2.1, max: 4 }
        ]
      : [
          { key: 'entire', name: `Entire ${between(r, 2, 5)}-Bedroom Home`, size: `${between(r, 1200, 3200)} sq ft`, bed: 'Multiple beds', mult: 1, max: between(r, 4, 10) },
          { key: 'private', name: 'Private Room', size: `${between(r, 220, 300)} sq ft`, bed: 'Queen bed', mult: 0.38, max: 2 }
        ];
    const plans = [
      { key: 'ro', name: 'Room Only', add: 0 },
      { key: 'bb', name: 'Breakfast Included', add: round10(base * 0.12) },
      { key: 'hb', name: 'Breakfast + Dinner', add: round10(base * 0.28) }
    ];
    const reviews = shuffle(r, REVIEW_TEXT).slice(0, 4).map((t, k) => ({
      id: `g${k}`, name: pick(r, REVIEWERS), rating: Math.min(5, Math.max(3, Math.round(rating + (r() - 0.5) * 1.5))), text: t,
      date: `2026-0${between(r, 1, 9)}-${pad(between(r, 1, 28))}`, trip: pick(r, ['Couple', 'Family', 'Solo', 'Business', 'Friends'])
    }));
    list.push({
      id: `${C.code}-${kind === 'hotel' ? 'h' : 's'}${i}`, kind, name, city: C.city, cityCode: C.code, area: pick(r, AREAS),
      stars, rating, reviewsCount: between(r, 80, 4200), price: base, originalPrice: round10(base * (1.15 + r() * 0.35)),
      amenities, rooms, plans, reviews,
      freeCancel: r() > 0.35, couplesFriendly: r() > 0.4,
      images: [0, 1, 2, 3, 4].map((k) => { const pool = kind === 'hotel' ? HOTEL : VILLA; return u(k === 4 && CITY[C.code] ? CITY[C.code] : pool[(i * 3 + k * 7 + C.code.charCodeAt(0)) % pool.length], 900, 600); }),
      description: `${name} is a ${stars}-star ${kind === 'hotel' ? 'property' : 'private stay'} in the ${pick(r, AREAS).toLowerCase()} of ${C.city}. Thoughtfully designed spaces, curated local experiences and warm hospitality make it a favourite among travellers looking for comfort and character.`,
      checkIn: '14:00', checkOut: '11:00',
      host: kind === 'homestay' ? { name: pick(r, REVIEWERS), since: between(r, 2014, 2023), superhost: r() > 0.5 } : null,
      lat: C.lat + (r() - 0.5) * 0.08, lon: C.lon + (r() - 0.5) * 0.08
    });
  }
  return list;
}

export const searchHotels = (city) => buildStays(city, 'hotel');
export const searchHomestays = (city) => buildStays(city, 'homestay');
export function findStay(id) {
  const [code, rest] = String(id).split('-');
  return (rest?.[0] === 'h' ? searchHotels(code) : searchHomestays(code)).find((h) => h.id === id);
}

const TRAIN_TYPES = ['Rajdhani Express', 'Shatabdi Express', 'Duronto Express', 'Superfast Express', 'Humsafar Express', 'Mail', 'Vande Bharat', 'Jan Shatabdi', 'Garib Rath'];
const TRAIN_CLASSES = { '1A': 3.1, '2A': 1.85, '3A': 1.3, SL: 0.48, CC: 1.15, EC: 2.4, '2S': 0.3 };
export function searchTrains({ from, to, date }) {
  const A = cityByCode(from);
  const B = cityByCode(to);
  if (!A || !B || !A.station || !B.station || A.code === B.code) return [];
  const r = rng(`tr-${A.code}-${B.code}-${date}`);
  const dist = Math.round(distanceKm(A, B) * 1.25);
  const n = between(r, 6, 10);
  const list = [];
  for (let i = 0; i < n; i++) {
    const type = pick(r, TRAIN_TYPES);
    const speed = type.includes('Vande') ? 85 : type.includes('Rajdhani') || type.includes('Shatabdi') || type.includes('Duronto') ? 72 : type === 'Mail' ? 48 : 58;
    const duration = Math.round(dist / speed * 60);
    const dep = (between(r, 0, 95) * 15) % 1440;
    const day = type.includes('Shatabdi') || type.includes('Vande');
    const classes = (day ? ['EC', 'CC', '2S'] : ['1A', '2A', '3A', 'SL']).map((c) => {
      const avl = r();
      const status = avl < 0.55 ? `AVL ${between(r, 4, 180)}` : avl < 0.75 ? `RAC ${between(r, 2, 40)}` : `WL ${between(r, 3, 90)}`;
      return { code: c, fare: round10(dist * TRAIN_CLASSES[c] + (c === 'SL' || c === '2S' ? 60 : 180)), status, available: avl < 0.75 };
    });
    list.push({
      id: `${A.code}_${B.code}_${date}_${i}`,
      number: String(between(r, 12001, 22999)), name: `${A.city.split(' ').pop()} ${B.city.split(' ').pop()} ${type}`,
      from: A.station, to: B.station, fromCity: A.city, toCity: B.city, date,
      depart: hm(dep), arrive: hm(dep + duration), nextDay: Math.floor((dep + duration) / 1440), duration, durationText: dur(duration), distance: dist,
      runsOn: ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => ({ d, on: r() > 0.25 })),
      pantry: r() > 0.4, classes
    });
  }
  return list.sort((x, y) => x.depart.localeCompare(y.depart));
}
export function findTrain(id) {
  const [from, to, date] = String(id).split('_');
  return searchTrains({ from, to, date }).find((t) => t.id === id);
}

const BUS_OPS = ['Blue Comet Travels', 'Highway King', 'Saffron Coaches', 'Nightrider Express', 'GreenLine Sleepers', 'Orbit Travels', 'Silverline Volvo', 'Monsoon Motors'];
const BUS_TYPES = [
  { name: 'A/C Sleeper (2+1)', layout: 'sleeper', mult: 1.45 },
  { name: 'Volvo Multi-Axle A/C Semi Sleeper (2+2)', layout: 'seater', mult: 1.15 },
  { name: 'Non A/C Seater (2+2)', layout: 'seater', mult: 0.75 },
  { name: 'Bharat Benz A/C Sleeper (2+1)', layout: 'sleeper', mult: 1.35 }
];
export function searchBuses({ from, to, date }) {
  const A = cityByCode(from);
  const B = cityByCode(to);
  if (!A || !B || A.code === B.code || A.country !== 'India' || B.country !== 'India') return [];
  const dist = Math.round(distanceKm(A, B) * 1.3);
  if (dist > 2200) return [];
  const r = rng(`bus-${A.code}-${B.code}-${date}`);
  const n = between(r, 7, 12);
  const list = [];
  for (let i = 0; i < n; i++) {
    const t = pick(r, BUS_TYPES);
    const duration = Math.round(dist / 52 * 60);
    const dep = (between(r, 64, 92) * 15) % 1440;
    list.push({
      id: `${A.code}_${B.code}_${date}_${i}`,
      operator: pick(r, BUS_OPS), type: t.name, layout: t.layout, fromCity: A.city, toCity: B.city, date,
      depart: hm(dep), arrive: hm(dep + duration), nextDay: Math.floor((dep + duration) / 1440), durationText: dur(duration),
      rating: Math.round((3.4 + r() * 1.5) * 10) / 10, ratings: between(r, 120, 5200),
      fare: round10(Math.max(450, dist * 1.6 * t.mult) * (0.85 + r() * 0.3)),
      amenities: shuffle(r, ['Water Bottle', 'Blanket', 'Charging Point', 'Reading Light', 'CCTV', 'Live Tracking', 'Snacks', 'Emergency Contact']).slice(0, between(r, 3, 6)),
      boarding: shuffle(r, ['Main Bus Stand', 'Railway Station', 'Airport Road', 'Ring Road Junction', 'Tech Park Gate', 'Central Mall']).slice(0, 3).map((p, k) => ({ name: p, time: hm(dep + k * 20) })),
      dropping: shuffle(r, ['Central Bus Depot', 'Railway Station', 'Highway Toll Plaza', 'City Square', 'University Gate']).slice(0, 3).map((p, k) => ({ name: p, time: hm(dep + duration + k * 15) }))
    });
  }
  return list.map((b) => ({ ...b, seatsLeft: busSeats(b).filter((s) => !s.booked).length })).sort((x, y) => x.depart.localeCompare(y.depart));
}
export function busSeats(bus) {
  const r = rng(`bs-${bus.id}`);
  const seats = [];
  if (bus.layout === 'sleeper') {
    for (const deck of ['L', 'U']) {
      for (let row = 1; row <= 6; row++) {
        for (const col of [1, 2, 3]) {
          seats.push({ id: `${deck}${(row - 1) * 3 + col}`, deck, row, col, kind: 'sleeper', booked: r() < 0.4, ladies: r() < 0.06, price: bus.fare + (deck === 'L' ? 100 : 0) });
        }
      }
    }
  } else {
    for (let row = 1; row <= 10; row++) {
      for (const col of [1, 2, 4, 5]) {
        seats.push({ id: `${row}${'ABxCD'[col - 1]}`, deck: 'L', row, col, kind: 'seater', booked: r() < 0.45, ladies: r() < 0.06, price: bus.fare + (col === 1 || col === 5 ? 50 : 0) });
      }
    }
  }
  return seats;
}
export function findBus(id) {
  const [from, to, date] = String(id).split('_');
  return searchBuses({ from, to, date }).find((b) => b.id === id);
}

export const CAB_TYPES = [
  { key: 'hatch', name: 'Hatchback', models: 'WagonR, Swift or similar', seats: 4, bags: 2, perKm: 11, base: 350, img: 'hatch' },
  { key: 'sedan', name: 'Sedan', models: 'Dzire, Etios or similar', seats: 4, bags: 3, perKm: 13, base: 450, img: 'sedan' },
  { key: 'suv', name: 'SUV', models: 'Ertiga, Innova or similar', seats: 6, bags: 4, perKm: 17, base: 650, img: 'suv' },
  { key: 'premium', name: 'Premium SUV', models: 'Innova Crysta or similar', seats: 7, bags: 5, perKm: 21, base: 900, img: 'premium' },
  { key: 'luxury', name: 'Luxury Sedan', models: 'Mercedes E-Class or similar', seats: 4, bags: 3, perKm: 38, base: 1800, img: 'luxury' }
];
export function searchCabs({ from, to, trip = 'oneway', hours = 8 }) {
  const A = cityByCode(from);
  const B = cityByCode(to) || A;
  if (!A || A.country !== 'India') return { distance: 0, cabs: [] };
  let distance;
  if (trip === 'airport') distance = 35;
  else if (trip === 'rental') distance = Number(hours) * 10;
  else distance = A.code === B.code ? 40 : Math.round(distanceKm(A, B) * 1.3);
  if (trip === 'round') distance *= 2;
  const cabs = CAB_TYPES.map((c) => {
    const fare = round10(c.base + distance * c.perKm + (trip === 'rental' ? Number(hours) * 120 : 0));
    return { ...c, id: `${trip}_${A.code}_${B.code}_${distance}_${c.key}`, fare, originalFare: round10(fare * 1.18), distance, toll: distance > 100 ? 'Included' : 'Extra if applicable', fromCity: A.city, toCity: trip === 'airport' ? `${A.city} Airport` : trip === 'rental' ? `${hours} hrs / ${distance} km` : B.city, trip };
  });
  return { distance, cabs };
}
export function findCab(id) {
  const [trip, from, to, distance, key] = String(id).split('_');
  const hours = trip === 'rental' ? Number(distance) / 10 : 8;
  return searchCabs({ from, to, trip, hours }).cabs.find((c) => c.key === key);
}

export const HOLIDAYS = [
  { id: 'kerala-backwaters', name: 'Kerala Backwaters & Hills', dest: 'Kerala', country: 'India', nights: 5, price: 24999, themes: ['Family', 'Honeymoon', 'Nature'], highlights: ['Houseboat stay in Alleppey', 'Tea gardens of Munnar', 'Kathakali performance', 'Spice plantation walk', 'Ayurvedic massage'] },
  { id: 'goa-beaches', name: 'Goa Sun, Sand & Shacks', dest: 'Goa', country: 'India', nights: 3, price: 14999, themes: ['Friends', 'Beach'], highlights: ['North Goa beach hopping', 'Sunset cruise on Mandovi', 'Old Goa churches', 'Dudhsagar falls jeep safari', 'Spice farm lunch'] },
  { id: 'kashmir-paradise', name: 'Kashmir – Paradise on Earth', dest: 'Kashmir', country: 'India', nights: 6, price: 32999, themes: ['Honeymoon', 'Family', 'Mountains'], highlights: ['Shikara ride on Dal Lake', 'Gondola at Gulmarg', 'Pahalgam valleys', 'Mughal gardens', 'Houseboat night'] },
  { id: 'ladakh-adventure', name: 'Ladakh Road Trip', dest: 'Ladakh', country: 'India', nights: 6, price: 38999, themes: ['Adventure', 'Friends', 'Mountains'], highlights: ['Pangong Tso lake camp', 'Khardung La pass', 'Nubra Valley dunes', 'Thiksey monastery', 'Magnetic hill'] },
  { id: 'royal-rajasthan', name: 'Royal Rajasthan', dest: 'Rajasthan', country: 'India', nights: 7, price: 36999, themes: ['Heritage', 'Family'], highlights: ['Amber Fort elephant ride', 'Lake Pichola boat ride', 'Desert camp in Jaisalmer', 'Mehrangarh Fort', 'Folk dinner'] },
  { id: 'andaman-escape', name: 'Andaman Island Escape', dest: 'Andaman', country: 'India', nights: 5, price: 34999, themes: ['Honeymoon', 'Beach', 'Adventure'], highlights: ['Radhanagar beach', 'Scuba diving at Havelock', 'Cellular Jail light show', 'Glass-bottom boat', 'Neil Island cycling'] },
  { id: 'himachal-hills', name: 'Shimla Manali Delight', dest: 'Himachal', country: 'India', nights: 6, price: 21999, themes: ['Family', 'Mountains'], highlights: ['Mall Road walk', 'Solang valley', 'Rohtang pass', 'Hadimba temple', 'Kufri snow point'] },
  { id: 'sikkim-darjeeling', name: 'Gangtok & Darjeeling', dest: 'Sikkim', country: 'India', nights: 6, price: 27999, themes: ['Nature', 'Family'], highlights: ['Tsomgo lake', 'Toy train ride', 'Tiger Hill sunrise', 'Rumtek monastery', 'Tea estate tour'] },
  { id: 'bali-bliss', name: 'Bali Bliss', dest: 'Bali', country: 'Indonesia', nights: 6, price: 54999, themes: ['Honeymoon', 'Beach'], highlights: ['Private pool villa', 'Ubud rice terraces', 'Tanah Lot sunset', 'Nusa Penida day trip', 'Balinese spa'] },
  { id: 'thailand-trails', name: 'Thailand – Bangkok & Phuket', dest: 'Thailand', country: 'Thailand', nights: 6, price: 46999, themes: ['Friends', 'Beach'], highlights: ['Phi Phi island speedboat', 'Bangkok temples', 'Floating market', 'Phuket night life', 'Safari world'] },
  { id: 'dubai-delights', name: 'Dubai Delights', dest: 'Dubai', country: 'UAE', nights: 4, price: 49999, themes: ['Family', 'Luxury'], highlights: ['Burj Khalifa at the top', 'Desert safari with BBQ', 'Dhow cruise dinner', 'Dubai Mall & fountain', 'Miracle garden'] },
  { id: 'maldives-overwater', name: 'Maldives Overwater Luxe', dest: 'Maldives', country: 'Maldives', nights: 4, price: 119999, themes: ['Honeymoon', 'Luxury', 'Beach'], highlights: ['Overwater villa', 'Seaplane transfer', 'Snorkelling with mantas', 'Sandbank dinner', 'Sunset dolphin cruise'] },
  { id: 'singapore-fun', name: 'Singapore Family Fun', dest: 'Singapore', country: 'Singapore', nights: 5, price: 64999, themes: ['Family'], highlights: ['Universal Studios', 'Gardens by the Bay', 'Sentosa island', 'Night safari', 'Marina Bay skypark'] },
  { id: 'swiss-alps', name: 'Swiss Alps Panorama', dest: 'Switzerland', country: 'Switzerland', nights: 7, price: 189999, themes: ['Luxury', 'Mountains', 'Honeymoon'], highlights: ['Jungfraujoch', 'Glacier Express', 'Lake Lucerne cruise', 'Mt Titlis rotair', 'Interlaken stay'] },
  { id: 'paris-romance', name: 'Paris & the Riviera', dest: 'France', country: 'France', nights: 7, price: 174999, themes: ['Honeymoon', 'Luxury', 'Heritage'], highlights: ['Eiffel tower summit', 'Seine dinner cruise', 'Louvre guided tour', 'Nice promenade', 'Versailles palace'] },
  { id: 'vietnam-voyage', name: 'Vietnam Voyage', dest: 'Vietnam', country: 'Vietnam', nights: 7, price: 69999, themes: ['Adventure', 'Nature', 'Friends'], highlights: ['Ha Long Bay cruise', 'Hoi An lantern town', 'Cu Chi tunnels', 'Mekong delta', 'Hanoi street food'] }
].map((p, i) => {
  const r = rng(`hol-${p.id}`);
  const inclusions = ['Hotel stay', 'Daily breakfast', 'Airport transfers', 'Sightseeing', p.country === 'India' ? 'Private cab' : 'Visa assistance', 'Travel insurance'];
  const days = [];
  for (let d = 1; d <= p.nights + 1; d++) {
    days.push({
      day: d,
      title: d === 1 ? `Arrive in ${p.dest}` : d === p.nights + 1 ? 'Departure' : p.highlights[(d - 2) % p.highlights.length],
      text: d === 1
        ? `Arrive and get transferred to your hotel. Evening at leisure to explore nearby markets and local cafés.`
        : d === p.nights + 1
          ? `After breakfast, check out and transfer to the airport for your onward journey with beautiful memories.`
          : `Today is all about ${p.highlights[(d - 2) % p.highlights.length].toLowerCase()}. Enjoy a guided experience followed by free time and dinner at a handpicked local restaurant.`
    });
  }
  return {
    ...p, inclusions, itinerary: days, rating: Math.round((4.2 + r() * 0.75) * 10) / 10, reviewsCount: between(r, 60, 1800),
    originalPrice: round10(p.price * 1.22), image: u(HOLIDAY[p.id] || SCENIC[i % SCENIC.length], 1400),
    gallery: [u(HOLIDAY[p.id] || SCENIC[0], 900, 600), u(HOTEL[(i * 2) % HOTEL.length], 900, 600), u(SCENIC[(i + 3) % SCENIC.length], 900, 600), u(HOTEL[(i * 2 + 5) % HOTEL.length], 900, 600)],
    hotelCategory: p.price > 100000 ? '5★ Luxury' : p.price > 40000 ? '4★ Premium' : '3★/4★ Standard',
    exclusions: ['Airfare unless mentioned', 'Personal expenses', 'Lunch & dinner unless mentioned', 'Entry tickets not in itinerary']
  };
});

export const CRUISES = [
  { id: 'arabian-pearl', name: 'Arabian Pearl', line: 'Ocean Pearl Cruises', route: 'Mumbai → Goa → Mumbai', nights: 3, from: 'Mumbai', price: 21999 },
  { id: 'lakshadweep-dream', name: 'Lakshadweep Dream', line: 'Ocean Pearl Cruises', route: 'Kochi → Lakshadweep → Kochi', nights: 4, from: 'Kochi', price: 32999 },
  { id: 'straits-explorer', name: 'Straits Explorer', line: 'Equator Line', route: 'Singapore → Penang → Phuket → Singapore', nights: 4, from: 'Singapore', price: 45999 },
  { id: 'gulf-majesty', name: 'Gulf Majesty', line: 'Desert Star Cruises', route: 'Dubai → Abu Dhabi → Muscat → Dubai', nights: 5, from: 'Dubai', price: 58999 },
  { id: 'mediterranean-muse', name: 'Mediterranean Muse', line: 'Azure Seas', route: 'Barcelona → Marseille → Rome → Barcelona', nights: 7, from: 'Barcelona', price: 139999 },
  { id: 'norwegian-fjords', name: 'Norwegian Fjords', line: 'Nordic Crown', route: 'Copenhagen → Geiranger → Bergen → Copenhagen', nights: 7, from: 'Copenhagen', price: 164999 },
  { id: 'chennai-sri-lanka', name: 'Emerald Isle Voyage', line: 'Ocean Pearl Cruises', route: 'Chennai → Trincomalee → Hambantota → Chennai', nights: 5, from: 'Chennai', price: 38999 },
  { id: 'alaska-glaciers', name: 'Alaska Glaciers', line: 'Polar Horizon', route: 'Seattle → Juneau → Glacier Bay → Seattle', nights: 7, from: 'Seattle', price: 189999 }
].map((c, i) => {
  const r = rng(`cr-${c.id}`);
  return {
    ...c, rating: Math.round((4.1 + r() * 0.8) * 10) / 10, image: u(CRUISE[i % CRUISE.length], 1400),
    cabins: [
      { key: 'interior', name: 'Interior Stateroom', mult: 1 },
      { key: 'ocean', name: 'Ocean View', mult: 1.3 },
      { key: 'balcony', name: 'Balcony Stateroom', mult: 1.65 },
      { key: 'suite', name: 'Grand Suite', mult: 2.6 }
    ].map((k) => ({ ...k, price: round10(c.price * k.mult) })),
    departures: [0, 1, 2, 3, 4, 5].map((k) => {
      const d = new Date(Date.now() + (k * 14 + between(r, 7, 13)) * 86400000);
      return d.toISOString().slice(0, 10);
    }),
    onboard: shuffle(r, ['Infinity pool', 'Casino', 'Broadway-style shows', 'Kids club', 'Rock climbing', 'Spa & salon', 'Fine dining', 'Silent disco', 'Fitness centre', 'Water slides']).slice(0, 6)
  };
});

const ACT_TPL = [
  ['Heritage Walk with Local Historian', 'Culture', 3, 899],
  ['Sunset Boat Cruise', 'Leisure', 2, 1499],
  ['Street Food Trail', 'Food', 3, 1199],
  ['Scuba Diving for Beginners', 'Adventure', 4, 4999],
  ['Hot Air Balloon Ride', 'Adventure', 3, 9999],
  ['Cooking Class with a Chef', 'Food', 3, 2499],
  ['Paragliding Tandem Flight', 'Adventure', 2, 3499],
  ['Theme Park Day Pass', 'Family', 8, 2999],
  ['Spa & Wellness Session', 'Wellness', 2, 3299],
  ['Night Market & Rooftop Tour', 'Leisure', 4, 1799],
  ['Photography Walk', 'Culture', 3, 1299],
  ['Kayaking Expedition', 'Adventure', 3, 1999]
];
export function searchActivities(city) {
  const C = cityByCode(city);
  if (!C) return [];
  const r = rng(`act-${C.code}`);
  return shuffle(r, ACT_TPL).slice(0, 9).map(([name, cat, hours, price], i) => ({
    id: `${C.code}-a${i}`, name: `${C.city} ${name}`, category: cat, hours, city: C.city, cityCode: C.code,
    price: round10(price * (C.country === 'India' ? 1 : 2.4) * (0.85 + r() * 0.35)),
    rating: Math.round((4 + r() * 0.95) * 10) / 10, reviews: between(r, 30, 2400),
    image: u((ACTIVITY[cat] || SCENIC)[i % (ACTIVITY[cat] || SCENIC).length], 900, 620),
    slots: ['07:00', '10:00', '14:00', '17:30'].filter(() => r() > 0.2),
    includes: shuffle(r, ['Expert guide', 'Hotel pickup', 'Refreshments', 'Equipment', 'Entry tickets', 'Photos', 'Insurance']).slice(0, 4),
    instant: r() > 0.4, freeCancel: r() > 0.3
  }));
}
export function findActivity(id) {
  return searchActivities(String(id).split('-')[0]).find((a) => a.id === id);
}

export const VISAS = [
  { country: 'United Arab Emirates', slug: 'uae', flag: '🇦🇪', type: 'Tourist e-Visa (30 days)', fee: 6999, days: '3–4 working days', validity: '58 days', stay: '30 days' },
  { country: 'Singapore', slug: 'singapore', flag: '🇸🇬', type: 'Tourist e-Visa', fee: 3499, days: '4–5 working days', validity: '63 days', stay: '30 days' },
  { country: 'Thailand', slug: 'thailand', flag: '🇹🇭', type: 'e-Visa on Arrival', fee: 2999, days: '2–3 working days', validity: '90 days', stay: '15 days' },
  { country: 'United Kingdom', slug: 'uk', flag: '🇬🇧', type: 'Standard Visitor Visa', fee: 14999, days: '15 working days', validity: '6 months', stay: '180 days' },
  { country: 'Schengen (Europe)', slug: 'schengen', flag: '🇪🇺', type: 'Short Stay Type C', fee: 11999, days: '15–20 working days', validity: '90 days', stay: '90 days' },
  { country: 'United States', slug: 'usa', flag: '🇺🇸', type: 'B1/B2 Visitor', fee: 18999, days: 'Interview based', validity: '10 years', stay: '180 days' },
  { country: 'Japan', slug: 'japan', flag: '🇯🇵', type: 'Single Entry Tourist', fee: 2499, days: '5–7 working days', validity: '90 days', stay: '15 days' },
  { country: 'Australia', slug: 'australia', flag: '🇦🇺', type: 'Visitor (Subclass 600)', fee: 13999, days: '20–25 working days', validity: '1 year', stay: '90 days' },
  { country: 'Indonesia', slug: 'indonesia', flag: '🇮🇩', type: 'e-Visa on Arrival', fee: 3299, days: '2–3 working days', validity: '90 days', stay: '30 days' },
  { country: 'Vietnam', slug: 'vietnam', flag: '🇻🇳', type: 'Tourist e-Visa', fee: 2799, days: '4–5 working days', validity: '90 days', stay: '90 days' },
  { country: 'Malaysia', slug: 'malaysia', flag: '🇲🇾', type: 'eNTRI / eVisa', fee: 2299, days: '2–3 working days', validity: '3 months', stay: '30 days' },
  { country: 'Turkey', slug: 'turkey', flag: '🇹🇷', type: 'Sticker Tourist Visa', fee: 8999, days: '10–12 working days', validity: '180 days', stay: '30 days' }
].map((v) => ({
  ...v,
  documents: ['Passport valid for 6+ months', 'Recent passport-size photograph (white background)', 'Confirmed return flight tickets', 'Hotel booking confirmation', 'Last 3 months bank statement', ...(v.fee > 8000 ? ['Income tax returns (2 years)', 'Employment / business proof', 'Cover letter'] : [])],
  steps: ['Fill the application online', 'Upload documents', 'Pay securely via PlanPay', 'Our experts review & submit', 'Receive visa on email / passport']
}));

export const INSURANCE_PLANS = [
  { key: 'essential', name: 'Essential', domestic: 39, intl: 149, cover: '₹5 Lakh / $50,000', features: ['Medical emergencies', 'Trip cancellation', 'Baggage loss', '24×7 assistance'] },
  { key: 'plus', name: 'Plus', domestic: 69, intl: 249, cover: '₹10 Lakh / $100,000', features: ['Everything in Essential', 'Flight delay compensation', 'Passport loss', 'Adventure sports cover', 'Personal liability'] },
  { key: 'elite', name: 'Elite', domestic: 119, intl: 449, cover: '₹25 Lakh / $500,000', features: ['Everything in Plus', 'Pre-existing illness (emergency)', 'Home burglary cover', 'Trip curtailment', 'Zero deductible', 'Cashless worldwide'] }
];
export function insuranceQuote({ plan, region = 'domestic', days = 5, travellers = 1, seniors = 0 }) {
  const p = INSURANCE_PLANS.find((x) => x.key === plan) || INSURANCE_PLANS[0];
  const per = region === 'domestic' ? p.domestic : p.intl;
  const d = Math.max(1, Math.min(180, Number(days)));
  const t = Math.max(1, Math.min(9, Number(travellers)));
  const s = Math.max(0, Math.min(t, Number(seniors)));
  return { plan: p, days: d, travellers: t, seniors: s, region, premium: round10(per * d * (t - s) + per * d * s * 1.8) };
}

export const FOREX = [
  { code: 'USD', name: 'US Dollar', flag: '🇺🇸', rate: 84.12 },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺', rate: 91.38 },
  { code: 'GBP', name: 'British Pound', flag: '🇬🇧', rate: 109.64 },
  { code: 'AED', name: 'UAE Dirham', flag: '🇦🇪', rate: 22.91 },
  { code: 'SGD', name: 'Singapore Dollar', flag: '🇸🇬', rate: 63.48 },
  { code: 'THB', name: 'Thai Baht', flag: '🇹🇭', rate: 2.48 },
  { code: 'JPY', name: 'Japanese Yen', flag: '🇯🇵', rate: 0.562 },
  { code: 'AUD', name: 'Australian Dollar', flag: '🇦🇺', rate: 55.71 },
  { code: 'CHF', name: 'Swiss Franc', flag: '🇨🇭', rate: 97.2 },
  { code: 'MYR', name: 'Malaysian Ringgit', flag: '🇲🇾', rate: 19.05 }
];
export function forexQuote({ currency, amount, product = 'card' }) {
  const c = FOREX.find((x) => x.code === currency) || FOREX[0];
  const a = Math.max(1, Number(amount) || 0);
  const rate = Math.round(c.rate * (product === 'cash' ? 1.012 : 1.004) * 1000) / 1000;
  const inr = Math.round(a * rate);
  const fee = product === 'card' ? 199 : 99;
  const gst = Math.round(Math.max(45, inr * 0.0018));
  return { currency: c, amount: a, product, rate, inr, fee, gst, total: inr + fee + gst };
}

export const GIFT_DESIGNS = [
  { key: 'wanderlust', name: 'Wanderlust', gradient: 'linear-gradient(140deg,#13231f,#2a4038)' },
  { key: 'birthday', name: 'Celebration', gradient: 'linear-gradient(140deg,#5a2a2a,#8a4a3e)' },
  { key: 'wedding', name: 'Wedding', gradient: 'linear-gradient(140deg,#8a6a43,#c4a173)' },
  { key: 'thanks', name: 'Gratitude', gradient: 'linear-gradient(140deg,#3d4a3a,#6b7a60)' },
  { key: 'festive', name: 'Festive', gradient: 'linear-gradient(140deg,#2a2440,#4a3f63)' },
  { key: 'corporate', name: 'Corporate', gradient: 'linear-gradient(140deg,#1d1c19,#45413a)' }
];

export const COUPONS = [
  { code: 'WELCOME10', title: '10% off your first booking', desc: 'Up to ₹1,500 off on any booking above ₹3,000.', type: 'percent', value: 10, max: 1500, min: 3000, applies: 'all', category: 'All' },
  { code: 'FLYHIGH', title: 'Flat ₹800 off on flights', desc: 'Valid on domestic & international flights above ₹5,000.', type: 'flat', value: 800, min: 5000, applies: 'flight', category: 'Flights' },
  { code: 'STAYCATION', title: '15% off hotels', desc: 'Up to ₹3,000 off on hotel bookings above ₹4,000.', type: 'percent', value: 15, max: 3000, min: 4000, applies: 'hotel', category: 'Hotels' },
  { code: 'VILLAVIBES', title: '12% off homestays & villas', desc: 'Up to ₹2,500 off on homestays above ₹5,000.', type: 'percent', value: 12, max: 2500, min: 5000, applies: 'homestay', category: 'Homestays' },
  { code: 'HOLIDAY5K', title: '₹5,000 off holiday packages', desc: 'On packages above ₹40,000.', type: 'flat', value: 5000, min: 40000, applies: 'holiday', category: 'Holidays' },
  { code: 'RAILRIDE', title: 'Flat ₹75 off trains', desc: 'On train bookings above ₹500.', type: 'flat', value: 75, min: 500, applies: 'train', category: 'Trains' },
  { code: 'BUSFEST', title: '12% off bus tickets', desc: 'Up to ₹300 off on bus bookings above ₹600.', type: 'percent', value: 12, max: 300, min: 600, applies: 'bus', category: 'Buses' },
  { code: 'CABGO', title: '₹250 off outstation cabs', desc: 'On cab bookings above ₹2,000.', type: 'flat', value: 250, min: 2000, applies: 'cab', category: 'Cabs' },
  { code: 'SAILAWAY', title: '8% off cruises', desc: 'Up to ₹6,000 off on cruise bookings.', type: 'percent', value: 8, max: 6000, min: 15000, applies: 'cruise', category: 'Cruises' },
  { code: 'EXPLORE20', title: '20% off activities', desc: 'Up to ₹1,000 off on experiences above ₹1,000.', type: 'percent', value: 20, max: 1000, min: 1000, applies: 'activity', category: 'Activities' },
  { code: 'PLANPAY5', title: '5% instant discount with PlanPay', desc: 'Up to ₹750 off on any booking above ₹2,000.', type: 'percent', value: 5, max: 750, min: 2000, applies: 'all', category: 'All' }
];

export function applyCoupon(code, type, amount, list = COUPONS) {
  const c = list.find((x) => x.code === String(code || '').trim().toUpperCase());
  if (!c || c.active === false) return { error: 'Invalid coupon code' };
  if (c.expires && c.expires < new Date().toISOString().slice(0, 10)) return { error: 'This coupon has expired' };
  if (c.applies !== 'all' && c.applies !== type) return { error: `${c.code} is valid only on ${c.category}` };
  if (amount < c.min) return { error: `Minimum booking amount ₹${c.min.toLocaleString('en-IN')} required` };
  const discount = c.type === 'flat' ? c.value : Math.min(c.max || Infinity, Math.round(amount * c.value / 100));
  return { coupon: c, discount };
}

export const GUIDES = [
  { slug: 'monsoon-getaways', title: '10 Monsoon Getaways That Look Better in the Rain', tag: 'Inspiration', read: 6 },
  { slug: 'first-time-europe', title: 'Planning Your First Trip to Europe: The Complete Checklist', tag: 'Guides', read: 9 },
  { slug: 'ladakh-acclimatise', title: 'How to Acclimatise in Ladakh Like a Pro', tag: 'Tips', read: 5 },
  { slug: 'budget-southeast-asia', title: 'Southeast Asia on ₹1 Lakh: A 2-Week Itinerary', tag: 'Budget', read: 8 },
  { slug: 'kerala-food', title: 'A Food Lover’s Map of Kerala', tag: 'Food', read: 7 },
  { slug: 'honeymoon-islands', title: 'Island Honeymoons: Maldives vs Bali vs Andaman', tag: 'Honeymoon', read: 6 },
  { slug: 'train-journeys', title: 'The Most Scenic Train Journeys in India', tag: 'Inspiration', read: 7 },
  { slug: 'packing-light', title: 'The Art of Packing Light: One Bag, Any Trip', tag: 'Tips', read: 4 }
].map((g, i) => ({
  ...g,
  image: u(SCENIC[(i * 3 + 1) % SCENIC.length], 1400),
  author: ['Ira Menon', 'Kabir Sethi', 'Leela Rao', 'Arjun Nair'][i % 4],
  date: `2026-${pad((i % 9) + 1)}-${pad(10 + i)}`,
  excerpt: 'Handpicked insights from our travel editors to help you plan smarter, spend less and experience more.',
  body: [
    'Every great trip starts long before you board. The right timing, a flexible plan and a little local knowledge can transform an ordinary holiday into something you will talk about for years.',
    'Start with the season. Shoulder months often bring lower fares, quieter streets and better hotel availability, while still offering the weather you are after. Use fare calendars and set price alerts so you can pounce when deals drop.',
    'Next, think in neighbourhoods rather than landmarks. Staying in a characterful area with good transit connections saves both time and money, and you will find better food where locals actually eat.',
    'Build your itinerary around one or two anchor experiences per day and leave space for serendipity. Some of the best travel moments happen when you wander without a schedule.',
    'Finally, protect your trip. A good travel insurance plan, digital copies of documents and a little emergency cash go a long way. Then, relax — you have planned well.'
  ]
}));

export function fareCalendar({ from, to, month, cabin = 'economy' }) {
  const [y, m] = String(month).split('-').map(Number);
  if (!y || !m) return [];
  const days = new Date(y, m, 0).getDate();
  const today = new Date().toISOString().slice(0, 10);
  const out = [];
  for (let d = 1; d <= days; d++) {
    const date = `${y}-${pad(m)}-${pad(d)}`;
    if (date < today) { out.push({ date, price: null }); continue; }
    const list = searchFlights({ from, to, date, cabin });
    out.push({ date, price: list.length ? list[0].price : null });
  }
  return out;
}

export function trainStatus(number, date) {
  const r = rng(`ts-${number}-${date}`);
  const india = CITIES.filter((c) => c.station);
  const stops = shuffle(r, india).slice(0, between(r, 5, 8));
  let t = between(r, 20, 80) * 15;
  const delayBase = r() < 0.5 ? between(r, 0, 45) : 0;
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const isToday = date === now.toISOString().slice(0, 10);
  const stations = stops.map((c, i) => {
    if (i) t += between(r, 90, 260);
    const delay = Math.max(0, delayBase + between(r, -10, 15));
    return { code: c.station, name: c.city, sched: hm(t), expected: hm(t + delay), delay, platform: between(r, 1, 9), mins: t + delay, day: Math.floor(t / 1440) + 1 };
  });
  let current = -1;
  if (isToday) stations.forEach((s, i) => { if (s.mins % 1440 <= nowMins && s.day === 1) current = i; });
  else if (date < now.toISOString().slice(0, 10)) current = stations.length - 1;
  return {
    number, date, name: `${stations[0].name.split(' ').pop()} ${stations[stations.length - 1].name.split(' ').pop()} ${pick(r, TRAIN_TYPES)}`,
    stations: stations.map((s, i) => ({ ...s, status: i < current ? 'departed' : i === current ? 'current' : 'upcoming' })),
    current, delay: stations[Math.max(0, current)].delay,
    summary: current < 0 ? 'Yet to start from source' : current === stations.length - 1 ? `Reached ${stations[current].name}` : `Departed ${stations[current].name}, running ${stations[current].delay ? `${stations[current].delay} min late` : 'on time'}`
  };
}

export const EXPLORE_DESTS = ['GOI', 'JAI', 'UDR', 'IXL', 'SXR', 'COK', 'VNS', 'IXZ', 'IXC', 'DXB', 'SIN', 'BKK', 'DPS', 'MLE', 'KUL', 'LHR', 'CDG', 'ZRH', 'JFK'];
export function explore({ origin = 'DEL', budget = 50000, nights = 3, month, travellers = 2 }) {
  const O = cityByCode(origin);
  if (!O) return [];
  const n = Math.max(1, Math.min(14, Number(nights) || 3));
  const t = Math.max(1, Math.min(6, Number(travellers) || 2));
  const base = month ? `${month}-15` : new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  return EXPLORE_DESTS.filter((c) => c !== O.code).map((code) => {
    const C = cityByCode(code);
    const out = searchFlights({ from: O.code, to: code, date: base });
    const flight = out.length ? out[0].price * 2 : 0;
    const hotels = searchHotels(code);
    const hotel = Math.round(hotels.reduce((a, h) => a + h.price, 0) / hotels.length / 10) * 10;
    const rooms = Math.ceil(t / 2);
    const total = flight * t + hotel * n * rooms;
    const r = rng(`ex-${code}-${base}`);
    return {
      code, city: C.city, country: C.country, intl: C.country !== 'India', flightPerPerson: flight, hotelPerNight: hotel, total,
      image: u(CITY[code] || SCENIC[0], 700, 900), temp: between(r, 14, 33), vibe: pick(r, ['Beaches', 'Culture', 'Mountains', 'Food', 'Nightlife', 'Nature', 'Shopping', 'Romance']),
      distance: distanceKm(O, C)
    };
  }).filter((d) => d.total <= Number(budget)).sort((a, b) => a.total - b.total);
}
