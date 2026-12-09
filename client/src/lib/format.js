export const CURRENCIES = {
  INR: { symbol: '₹', rate: 1, locale: 'en-IN', name: 'Indian Rupee' },
  USD: { symbol: '$', rate: 84.12, locale: 'en-US', name: 'US Dollar' },
  EUR: { symbol: '€', rate: 91.38, locale: 'de-DE', name: 'Euro' },
  GBP: { symbol: '£', rate: 109.64, locale: 'en-GB', name: 'British Pound' },
  AED: { symbol: 'AED ', rate: 22.91, locale: 'en-AE', name: 'UAE Dirham' },
  SGD: { symbol: 'S$', rate: 63.48, locale: 'en-SG', name: 'Singapore Dollar' }
};
let currency = 'INR';
try { currency = CURRENCIES[localStorage.getItem('pd_cur')] ? localStorage.getItem('pd_cur') : 'INR'; } catch {}
export const getCurrency = () => currency;
export const setCurrency = (c) => {
  currency = CURRENCIES[c] ? c : 'INR';
  try { localStorage.setItem('pd_cur', currency); } catch {}
};
export const inrBase = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
export const inr = (n) => {
  if (currency === 'INR') return inrBase(n);
  const c = CURRENCIES[currency];
  const v = (Number(n) || 0) / c.rate;
  return c.symbol + v.toLocaleString(c.locale, { maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0, minimumFractionDigits: 0 });
};
export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => (d ? new Date(d).toLocaleDateString('en-IN', opts) : '');
export const fmtDay = (d) => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
export const iso = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return iso(x);
};
export const today = () => iso(new Date());
export const nightsBetween = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / 86400000));
export const timeAgo = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};
export const TYPE_LABEL = { flight: 'Flight', hotel: 'Hotel', homestay: 'Homestay', train: 'Train', bus: 'Bus', cab: 'Cab', holiday: 'Holiday', cruise: 'Cruise', activity: 'Activity', visa: 'Visa', insurance: 'Insurance', forex: 'Forex', giftcard: 'Gift Card', wallet: 'Wallet' };
export const inrShort = (n) => {
  const c = CURRENCIES[currency];
  const v = (Number(n) || 0) / c.rate;
  if (v < 1000) return inr(n);
  return `${c.symbol}${(v / 1000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, '')}k`;
};
