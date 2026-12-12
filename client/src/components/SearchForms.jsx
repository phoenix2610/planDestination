import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, MapPin, Calendar, Users, Search, Clock } from 'lucide-react';
import { api } from '../lib/api.js';
import { useClickOutside } from '../lib/hooks.js';
import { addDays, fmtDay, today } from '../lib/format.js';
import { Counter } from './UI.jsx';
import { MODULES } from '../lib/modules.js';

let cityCache = null;
export function useCities() {
  const [list, setList] = useState(cityCache || []);
  useEffect(() => {
    if (cityCache) return;
    api('/cities').then((c) => {
      cityCache = c;
      setList(c);
    }).catch(() => {});
  }, []);
  return list;
}

export function CityPicker({ label, value, onChange, scope, placeholder = 'Select city' }) {
  const cities = useCities();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hl, setHl] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close);
  const inputRef = useRef(null);
  const pool = useMemo(() => cities.filter((c) => (scope === 'india' ? c.country === 'India' : scope === 'rail' ? c.station : true)), [cities, scope]);
  const filtered = useMemo(() => {
    const s = q.toLowerCase();
    return pool.filter((c) => !s || `${c.city} ${c.code} ${c.airport} ${c.country}`.toLowerCase().includes(s)).slice(0, 12);
  }, [pool, q]);
  const sel = cities.find((c) => c.code === value);
  useEffect(() => {
    if (open) {
      setQ('');
      setHl(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);
  const choose = (c) => {
    onChange(c.code);
    setOpen(false);
  };
  return (
    <div className="sfield" ref={ref} onClick={() => !open && setOpen(true)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && !open && setOpen(true)}>
      <div className="label"><MapPin size={13} /> {label}</div>
      <div className="big">{sel ? sel.city : <span className="muted" style={{ fontWeight: 600, fontSize: 17 }}>{placeholder}</span>}</div>
      <div className="sub">{sel ? (scope === 'rail' ? `${sel.station} · ${sel.country}` : `${sel.code}, ${sel.airport}`) : '—'}</div>
      {open && (
        <div className="dropdown" onClick={(e) => e.stopPropagation()}>
          <input
            ref={inputRef}
            className="search-in"
            placeholder="Search city, airport or code"
            value={q}
            onChange={(e) => { setQ(e.target.value); setHl(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setHl((h) => Math.min(h + 1, filtered.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setHl((h) => Math.max(h - 1, 0)); }
              if (e.key === 'Enter' && filtered[hl]) { e.preventDefault(); choose(filtered[hl]); }
              if (e.key === 'Escape') setOpen(false);
            }}
          />
          <div className="opt-list">
            {!q && <div className="tiny muted bold" style={{ padding: '6px 10px', textTransform: 'uppercase', letterSpacing: '.08em' }}>Popular</div>}
            {filtered.map((c, i) => (
              <div key={c.code} className={`opt ${i === hl ? 'hl' : ''}`} onMouseEnter={() => setHl(i)} onClick={() => choose(c)}>
                <MapPin size={16} color="#9aa2b6" />
                <div style={{ minWidth: 0 }}>
                  <div className="bold small">{c.city}, {c.country}</div>
                  <div className="tiny muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 240 }}>{scope === 'rail' ? `Station code ${c.station}` : c.airport}</div>
                </div>
                <span className="code">{scope === 'rail' ? c.station : c.code}</span>
              </div>
            ))}
            {!filtered.length && <div className="small muted" style={{ padding: 12 }}>No matching cities</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export function DateField({ label, value, onChange, min, optional, onClear }) {
  return (
    <label className="sfield">
      <div className="label"><Calendar size={13} /> {label}</div>
      {optional && !value ? (
        <div onClick={() => onChange(addDays(min || today(), 2))}>
          <div className="big muted" style={{ fontSize: 15, fontWeight: 600, paddingTop: 6 }}>Tap to add a return date</div>
          <div className="sub">for bigger discounts</div>
        </div>
      ) : (
        <>
          <input type="date" value={value} min={min || today()} onChange={(e) => e.target.value && onChange(e.target.value)} />
          <div className="sub row-between">
            {fmtDay(value)}
            {optional && <button type="button" className="link tiny" onClick={(e) => { e.preventDefault(); onClear(); }}>Remove</button>}
          </div>
        </>
      )}
    </label>
  );
}

function Popover({ label, display, sub, children, icon: Icon = Users }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close);
  return (
    <div className="sfield" ref={ref} onClick={() => setOpen(true)}>
      <div className="label"><Icon size={13} /> {label}</div>
      <div className="big" style={{ fontSize: 19 }}>{display}</div>
      <div className="sub">{sub}</div>
      {open && (
        <div className="dropdown" style={{ left: 'auto', right: 0, minWidth: 300 }} onClick={(e) => e.stopPropagation()}>
          {children}
          <div className="right" style={{ padding: 8 }}><button type="button" className="btn btn-dark btn-sm" onClick={close}>Done</button></div>
        </div>
      )}
    </div>
  );
}

function SearchShell({ children, onSubmit, cta = 'Search' }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      {children}
      <div className="search-cta"><button className="btn btn-primary" type="submit"><Search size={18} /> {cta}</button></div>
    </form>
  );
}

const CABINS = [['economy', 'Economy'], ['premium', 'Premium Economy'], ['business', 'Business'], ['first', 'First Class']];

export function FlightSearch({ initial = {} }) {
  const nav = useNavigate();
  const [trip, setTrip] = useState(initial.ret ? 'round' : 'oneway');
  const [from, setFrom] = useState(initial.from || 'DEL');
  const [to, setTo] = useState(initial.to || 'BOM');
  const [date, setDate] = useState(initial.date || addDays(today(), 7));
  const [ret, setRet] = useState(initial.ret || '');
  const [pax, setPax] = useState({ adults: +initial.adults || 1, children: +initial.children || 0, infants: +initial.infants || 0 });
  const [cabin, setCabin] = useState(initial.cabin || 'economy');
  const total = pax.adults + pax.children + pax.infants;
  const submit = () => {
    if (from === to) return alert('Origin and destination cannot be the same');
    const q = new URLSearchParams({ from, to, date, cabin, adults: pax.adults, children: pax.children, infants: pax.infants });
    if (trip === 'round' && ret) q.set('ret', ret < date ? addDays(date, 1) : ret);
    nav(`/flights/search?${q}`);
  };
  return (
    <SearchShell onSubmit={submit}>
      <div className="trip-type" role="radiogroup">
        {[['oneway', 'One Way'], ['round', 'Round Trip']].map(([k, l]) => (
          <label key={k} className={trip === k ? 'on' : ''}>
            <input type="radio" name="trip" checked={trip === k} onChange={() => { setTrip(k); if (k === 'round' && !ret) setRet(addDays(date, 3)); }} /> {l}
          </label>
        ))}
        <span className="small muted" style={{ alignSelf: 'center' }}>Book international & domestic flights</span>
      </div>
      <div className="search-row" style={{ gridTemplateColumns: '1.3fr 1.3fr 1fr 1fr 1.2fr' }}>
        <div style={{ position: 'relative' }}>
          <CityPicker label="From" value={from} onChange={setFrom} />
          <button type="button" className="swap" onClick={() => { setFrom(to); setTo(from); }} aria-label="Swap cities"><ArrowLeftRight size={16} /></button>
        </div>
        <CityPicker label="To" value={to} onChange={setTo} />
        <DateField label="Departure" value={date} onChange={(d) => { setDate(d); if (ret && ret < d) setRet(addDays(d, 1)); }} />
        <DateField label="Return" value={trip === 'round' ? ret : ''} min={date} optional onChange={(d) => { setTrip('round'); setRet(d); }} onClear={() => { setTrip('oneway'); setRet(''); }} />
        <Popover label="Travellers & Class" display={`${total} Traveller${total > 1 ? 's' : ''}`} sub={CABINS.find((c) => c[0] === cabin)[1]}>
          {[['adults', 'Adults', '12+ years', 1, 9], ['children', 'Children', '2–12 years', 0, 8], ['infants', 'Infants', 'Under 2 years', 0, pax.adults]].map(([k, l, s, mn, mx]) => (
            <div className="pax-row" key={k}>
              <div><div className="bold">{l}</div><div className="tiny muted">{s}</div></div>
              <Counter value={pax[k]} min={mn} max={k === 'infants' ? mx : Math.min(mx, 9 - (k === 'adults' ? pax.children : pax.adults) + pax[k])} onChange={(v) => setPax({ ...pax, [k]: v, ...(k === 'adults' && pax.infants > v ? { infants: v } : {}) })} />
            </div>
          ))}
          <div style={{ padding: '12px 8px 4px' }}>
            <div className="label" style={{ marginBottom: 8 }}>Cabin class</div>
            <div className="row wrap gap-sm">{CABINS.map(([k, l]) => <button type="button" key={k} className={`chip ${cabin === k ? 'active' : ''}`} onClick={() => setCabin(k)}>{l}</button>)}</div>
          </div>
        </Popover>
      </div>
      <div className="row wrap mt small" style={{ gap: 8 }}>
        <span className="muted bold tiny" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>Special fares</span>
        {['Regular', 'Student', 'Senior Citizen', 'Armed Forces', 'Doctors & Nurses'].map((f, i) => <span key={f} className={`chip ${i === 0 ? 'active' : ''}`} style={{ padding: '5px 12px', fontSize: 12 }}>{f}</span>)}
      </div>
    </SearchShell>
  );
}

export function StaySearch({ kind = 'hotel', initial = {} }) {
  const nav = useNavigate();
  const [city, setCity] = useState(initial.city || (kind === 'hotel' ? 'GOI' : 'GOI'));
  const [cin, setCin] = useState(initial.in || addDays(today(), 7));
  const [cout, setCout] = useState(initial.out || addDays(today(), 9));
  const [rooms, setRooms] = useState(+initial.rooms || 1);
  const [guests, setGuests] = useState(+initial.guests || 2);
  const submit = () => {
    const q = new URLSearchParams({ city, in: cin, out: cout <= cin ? addDays(cin, 1) : cout, rooms, guests });
    nav(`/${kind === 'hotel' ? 'hotels' : 'homestays'}/search?${q}`);
  };
  return (
    <SearchShell onSubmit={submit}>
      <div className="search-row" style={{ gridTemplateColumns: '1.6fr 1fr 1fr 1.2fr' }}>
        <CityPicker label={kind === 'hotel' ? 'City, area or property' : 'Where to?'} value={city} onChange={setCity} />
        <DateField label="Check-in" value={cin} onChange={(d) => { setCin(d); if (cout <= d) setCout(addDays(d, 1)); }} />
        <DateField label="Check-out" value={cout} min={addDays(cin, 1)} onChange={setCout} />
        <Popover label="Rooms & Guests" display={`${rooms} Room${rooms > 1 ? 's' : ''} · ${guests} Guest${guests > 1 ? 's' : ''}`} sub={kind === 'hotel' ? 'Add more if travelling in a group' : 'Entire homes & private rooms'}>
          <div className="pax-row"><div className="bold">Rooms</div><Counter value={rooms} min={1} max={8} onChange={(v) => { setRooms(v); if (guests < v) setGuests(v); }} /></div>
          <div className="pax-row"><div className="bold">Guests</div><Counter value={guests} min={rooms} max={rooms * 4} onChange={setGuests} /></div>
        </Popover>
      </div>
      <div className="row wrap mt small gap-sm">
        <span className="muted bold tiny" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>Trending</span>
        {['GOI', 'JAI', 'UDR', 'DXB', 'SIN', 'IXL'].map((c) => <button type="button" key={c} className={`chip ${city === c ? 'active' : ''}`} style={{ padding: '5px 12px', fontSize: 12 }} onClick={() => setCity(c)}>{cityCache?.find((x) => x.code === c)?.city || c}</button>)}
      </div>
    </SearchShell>
  );
}

export function TrainSearch({ initial = {} }) {
  const nav = useNavigate();
  const [from, setFrom] = useState(initial.from || 'DEL');
  const [to, setTo] = useState(initial.to || 'BOM');
  const [date, setDate] = useState(initial.date || addDays(today(), 5));
  const submit = () => nav(`/trains?${new URLSearchParams({ from, to, date })}`);
  return (
    <SearchShell onSubmit={submit} cta="Search Trains">
      <div className="search-row" style={{ gridTemplateColumns: '1.4fr 1.4fr 1fr' }}>
        <div style={{ position: 'relative' }}>
          <CityPicker label="From station" value={from} onChange={setFrom} scope="rail" />
          <button type="button" className="swap" onClick={() => { setFrom(to); setTo(from); }} aria-label="Swap"><ArrowLeftRight size={16} /></button>
        </div>
        <CityPicker label="To station" value={to} onChange={setTo} scope="rail" />
        <DateField label="Travel date" value={date} onChange={setDate} />
      </div>
    </SearchShell>
  );
}

export function BusSearch({ initial = {} }) {
  const nav = useNavigate();
  const [from, setFrom] = useState(initial.from || 'BLR');
  const [to, setTo] = useState(initial.to || 'GOI');
  const [date, setDate] = useState(initial.date || addDays(today(), 2));
  const submit = () => nav(`/buses?${new URLSearchParams({ from, to, date })}`);
  return (
    <SearchShell onSubmit={submit} cta="Search Buses">
      <div className="search-row" style={{ gridTemplateColumns: '1.4fr 1.4fr 1fr' }}>
        <div style={{ position: 'relative' }}>
          <CityPicker label="From" value={from} onChange={setFrom} scope="india" />
          <button type="button" className="swap" onClick={() => { setFrom(to); setTo(from); }} aria-label="Swap"><ArrowLeftRight size={16} /></button>
        </div>
        <CityPicker label="To" value={to} onChange={setTo} scope="india" />
        <DateField label="Travel date" value={date} onChange={setDate} />
      </div>
      <div className="row wrap mt gap-sm">
        <button type="button" className="chip" onClick={() => setDate(today())}>Today</button>
        <button type="button" className="chip" onClick={() => setDate(addDays(today(), 1))}>Tomorrow</button>
      </div>
    </SearchShell>
  );
}

export function CabSearch({ initial = {} }) {
  const nav = useNavigate();
  const [trip, setTrip] = useState(initial.trip || 'oneway');
  const [from, setFrom] = useState(initial.from || 'BOM');
  const [to, setTo] = useState(initial.to || 'PNQ');
  const [date, setDate] = useState(initial.date || addDays(today(), 1));
  const [time, setTime] = useState(initial.time || '09:00');
  const [hours, setHours] = useState(+initial.hours || 8);
  const submit = () => nav(`/cabs?${new URLSearchParams({ trip, from, to: trip === 'oneway' || trip === 'round' ? to : from, date, time, hours })}`);
  const cols = trip === 'oneway' || trip === 'round' ? '1.3fr 1.3fr 1fr 0.9fr' : '1.6fr 1fr 0.9fr 1fr';
  return (
    <SearchShell onSubmit={submit} cta="Search Cabs">
      <div className="trip-type">
        {[['oneway', 'Outstation One-way'], ['round', 'Outstation Round-trip'], ['airport', 'Airport Transfers'], ['rental', 'Hourly Rentals']].map(([k, l]) => (
          <label key={k} className={trip === k ? 'on' : ''}><input type="radio" checked={trip === k} onChange={() => setTrip(k)} /> {l}</label>
        ))}
      </div>
      <div className="search-row" style={{ gridTemplateColumns: cols }}>
        <CityPicker label={trip === 'airport' ? 'City (pickup/drop at airport)' : 'From'} value={from} onChange={setFrom} scope="india" />
        {(trip === 'oneway' || trip === 'round') && <CityPicker label="To" value={to} onChange={setTo} scope="india" />}
        <DateField label="Pickup date" value={date} onChange={setDate} />
        <label className="sfield">
          <div className="label"><Clock size={13} /> Pickup time</div>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <div className="sub">Local time</div>
        </label>
        {trip === 'rental' && (
          <label className="sfield">
            <div className="label">Package</div>
            <select value={hours} onChange={(e) => setHours(e.target.value)}>
              {[2, 4, 6, 8, 10, 12].map((h) => <option key={h} value={h}>{h} hrs · {h * 10} km</option>)}
            </select>
            <div className="sub">Extra km billed separately</div>
          </label>
        )}
      </div>
    </SearchShell>
  );
}

export function HolidaySearch() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [theme, setTheme] = useState('');
  return (
    <SearchShell onSubmit={() => nav(`/holidays?${new URLSearchParams({ q, theme })}`)} cta="Search Packages">
      <div className="search-row" style={{ gridTemplateColumns: '2fr 1fr' }}>
        <label className="sfield">
          <div className="label"><MapPin size={13} /> Destination</div>
          <input className="plain" placeholder="Kerala, Bali, Dubai…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="sub">Search 16+ curated packages</div>
        </label>
        <label className="sfield">
          <div className="label">Theme</div>
          <select value={theme} onChange={(e) => setTheme(e.target.value)}>
            <option value="">Any theme</option>
            {['Honeymoon', 'Family', 'Adventure', 'Beach', 'Mountains', 'Luxury', 'Heritage', 'Nature', 'Friends'].map((t) => <option key={t}>{t}</option>)}
          </select>
          <div className="sub">Curated for every traveller</div>
        </label>
      </div>
    </SearchShell>
  );
}

export function ActivitySearch({ initial = {} }) {
  const nav = useNavigate();
  const [city, setCity] = useState(initial.city || 'GOI');
  return (
    <SearchShell onSubmit={() => nav(`/activities?city=${city}`)} cta="Find Experiences">
      <div className="search-row" style={{ gridTemplateColumns: '1fr' }}>
        <CityPicker label="Where are you going?" value={city} onChange={setCity} />
      </div>
    </SearchShell>
  );
}

const TABS = [
  ['flight', FlightSearch], ['hotel', (p) => <StaySearch kind="hotel" {...p} />], ['homestay', (p) => <StaySearch kind="homestay" {...p} />],
  ['holiday', HolidaySearch], ['train', TrainSearch], ['bus', BusSearch], ['cab', CabSearch], ['activity', ActivitySearch]
];

export function SearchWidget({ initialTab = 'flight' }) {
  const [tab, setTab] = useState(initialTab);
  const nav = useNavigate();
  const Comp = TABS.find((t) => t[0] === tab)[1];
  const extra = MODULES.filter((m) => ['cruise', 'visa', 'insurance', 'forex', 'giftcard'].includes(m.key));
  return (
    <div className="search-shell">
      <div className="search-tabs" role="tablist">
        {TABS.map(([k]) => {
          const m = MODULES.find((x) => x.key === k);
          return (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
              <m.icon size={22} strokeWidth={1.7} /> {m.label}
            </button>
          );
        })}
        {extra.map((m) => (
          <button key={m.key} type="button" onClick={() => nav(m.path)}>
            <m.icon size={22} strokeWidth={1.7} /> {m.label}
          </button>
        ))}
      </div>
      <div className="search-body"><Comp key={tab} /></div>
    </div>
  );
}
