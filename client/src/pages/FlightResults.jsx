import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Plane, BellRing, Utensils, Luggage, ChevronDown, Check, X, Sunrise, Sun, Sunset, Moon, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Modal, Spinner } from '../components/UI.jsx';
import { addRecentSearch } from '../lib/recent.js';
import { FlightSearch } from '../components/SearchForms.jsx';
import { Skeleton, Empty, ErrorBox } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inr, inrShort, fmtDay, addDays, today } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const SLOTS = [['early', 'Before 6 AM', Sunrise, 0, 360], ['morning', '6 AM – 12 PM', Sun, 360, 720], ['afternoon', '12 PM – 6 PM', Sunset, 720, 1080], ['night', 'After 6 PM', Moon, 1080, 1440]];

function FlightCard({ f, selectedFare, onPick, rt, active }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card flight-card" style={active ? { borderColor: 'var(--blue)', boxShadow: '0 0 0 2px var(--blue)' } : undefined}>
      <div className="fc-main">
        <div className="airline">
          <span className="al-logo" style={{ background: f.color }}>{f.airlineCode}</span>
          <div><div className="bold small">{f.airline}</div><div className="tiny muted">{f.flightNo} · {f.aircraft}</div></div>
        </div>
        <div className="timeline">
          <div><div className="t">{f.depart}</div><div className="c">{f.from}</div></div>
          <div className="mid">
            {f.durationText}
            <div className="bar">{f.stops > 0 && <i />}</div>
            <span style={{ color: f.stops ? 'var(--amber)' : 'var(--green)', fontWeight: 700 }}>{f.stops ? `${f.stops} stop${f.stops > 1 ? 's' : ''} · ${f.via.join(', ')}` : 'Non-stop'}</span>
          </div>
          <div className="right"><div className="t">{f.arrive}{f.nextDay > 0 && <sup className="tiny red"> +{f.nextDay}</sup>}</div><div className="c">{f.to}</div></div>
        </div>
        <div className="right">
          <div>
            <div className="price">{inr(f.price)}</div>
            <div className="tiny muted">per adult</div>
          </div>
          <button className={`btn ${active ? 'btn-dark' : 'btn-outline'} btn-sm mt`} style={{ marginTop: 8 }} onClick={() => setOpen(!open)}>
            {active ? <><Check size={14} /> Selected</> : 'View fares'} <ChevronDown size={14} style={{ transform: open ? 'rotate(180deg)' : 'none' }} />
          </button>
        </div>
      </div>
      <div className="fc-foot">
        {f.seatsLeft < 8 && <span className="badge badge-red">Only {f.seatsLeft} seats left</span>}
        {f.refundable ? <span className="badge badge-green">Partially refundable</span> : <span className="badge">Non-refundable</span>}
        {f.meal && <span className="badge badge-amber"><Utensils size={11} /> Free meal</span>}
        <span className="badge badge-blue"><Luggage size={11} /> 15 kg</span>
        <span className="tiny muted" style={{ marginLeft: 'auto' }}>Use FLYHIGH for ₹800 off</span>
      </div>
      {open && (
        <div className="fare-options">
          {f.fares.map((fare) => (
            <div key={fare.key} className={`fare-opt ${active && selectedFare === fare.key ? 'active' : ''}`} onClick={() => onPick(f, fare.key)}>
              <div className="row-between"><b>{fare.name}</b><b>{inr(fare.price)}</b></div>
              <ul><li>{fare.baggage}</li><li>{fare.cancel}</li><li>{fare.change}</li><li>{fare.seat}</li></ul>
              <button className="btn btn-primary btn-sm mt" style={{ marginTop: 8 }}>{rt ? 'Select' : 'Book now'}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FareCalendar({ open, onClose, q, onPick }) {
  const [month, setMonth] = useState(q.date.slice(0, 7));
  const [data, setData] = useState(null);
  useEffect(() => { if (open) setMonth(q.date.slice(0, 7)); }, [open]);
  useEffect(() => {
    if (!open) return;
    setData(null);
    api('/fare-calendar', { query: { from: q.from, to: q.to, month, cabin: q.cabin } }).then(setData).catch(() => setData([]));
  }, [open, month]);
  const shift = (n) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const prices = (data || []).map((d) => d.price).filter(Boolean).sort((a, b) => a - b);
  const lo = prices[Math.floor(prices.length * 0.25)] || 0;
  const hi = prices[Math.floor(prices.length * 0.75)] || 0;
  const first = new Date(`${month}-01`).getDay();
  const label = new Date(`${month}-01`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const canBack = month > today().slice(0, 7);
  return (
    <Modal open={open} onClose={onClose} title={`Fare calendar · ${q.from} → ${q.to}`}>
      <div className="row-between mb">
        <button className="btn-icon" style={{ display: 'grid', placeItems: 'center' }} disabled={!canBack} onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={16} /></button>
        <b>{label}</b>
        <button className="btn-icon" style={{ display: 'grid', placeItems: 'center' }} onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={16} /></button>
      </div>
      {!data ? <div className="center" style={{ padding: 40 }}><Spinner dark /></div> : (
        <div className="cal">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="cal-h">{d}</span>)}
          {Array.from({ length: first }).map((_, i) => <span key={`e${i}`} />)}
          {data.map((d) => (
            <button key={d.date} disabled={!d.price} className={`cal-d ${d.date === q.date ? 'sel' : ''} ${d.price && d.price <= lo ? 'lo' : d.price >= hi ? 'hi' : ''}`} onClick={() => onPick(d.date)}>
              <span>{+d.date.slice(8)}</span>
              {d.price && <small>{inrShort(d.price)}</small>}
            </button>
          ))}
        </div>
      )}
      <div className="seat-legend mt"><span><i style={{ background: 'var(--green-soft)', borderColor: 'var(--green)' }} /> Cheapest days</span><span><i style={{ background: 'var(--red-soft)', borderColor: 'var(--red)' }} /> Pricier days</span><span className="muted">Lowest one-way fare per adult</span></div>
    </Modal>
  );
}

function Filters({ list, f, setF, onClose }) {
  const airlines = [...new Set(list.map((x) => x.airline))];
  const max = Math.max(0, ...list.map((x) => x.price));
  const min = Math.min(...list.map((x) => x.price));
  const toggle = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  return (
    <div className="card filters">
      <div className="row-between mb"><h3 className="mb-0">Filters</h3><div className="row gap-sm"><button className="link small" onClick={() => setF({ stops: [], airlines: [], slots: [], maxPrice: null, refundable: false })}>Clear all</button>{onClose && <button className="btn-icon only-sm" onClick={onClose} style={{ placeItems: 'center' }}><X size={16} /></button>}</div></div>
      <h4>Stops</h4>
      {[[0, 'Non-stop'], [1, '1 stop'], [2, '2+ stops']].map(([v, l]) => (
        <label className="check" key={v}><input type="checkbox" checked={f.stops.includes(v)} onChange={() => toggle('stops', v)} /><span className="grow"><span>{l}</span><span className="muted small">{list.filter((x) => (v === 2 ? x.stops >= 2 : x.stops === v)).length}</span></span></label>
      ))}
      <h4>Departure time</h4>
      <div className="grid g2" style={{ gap: 8 }}>
        {SLOTS.map(([k, l, I]) => (
          <button key={k} className={`chip ${f.slots.includes(k) ? 'active' : ''}`} style={{ flexDirection: 'column', fontSize: 11 }} onClick={() => toggle('slots', k)}><I size={16} />{l}</button>
        ))}
      </div>
      <h4>Max price · {inr(f.maxPrice || max)}</h4>
      {list.length > 0 && <input type="range" min={min} max={max} step={50} value={f.maxPrice || max} onChange={(e) => setF({ ...f, maxPrice: +e.target.value })} />}
      <h4>Airlines</h4>
      {airlines.map((a) => (
        <label className="check" key={a}><input type="checkbox" checked={f.airlines.includes(a)} onChange={() => toggle('airlines', a)} /><span className="grow"><span>{a}</span><span className="muted small">{inr(Math.min(...list.filter((x) => x.airline === a).map((x) => x.price)))}</span></span></label>
      ))}
      <h4>More</h4>
      <label className="check"><input type="checkbox" checked={f.refundable} onChange={() => setF({ ...f, refundable: !f.refundable })} /> Refundable fares only</label>
    </div>
  );
}

const applyFilters = (list, f, sort) => {
  let out = list.filter((x) =>
    (!f.stops.length || f.stops.some((s) => (s === 2 ? x.stops >= 2 : x.stops === s))) &&
    (!f.airlines.length || f.airlines.includes(x.airline)) &&
    (!f.slots.length || f.slots.some((k) => { const s = SLOTS.find((z) => z[0] === k); return x.depMins >= s[3] && x.depMins < s[4]; })) &&
    (!f.maxPrice || x.price <= f.maxPrice) &&
    (!f.refundable || x.refundable)
  );
  const by = { cheap: (a, b) => a.price - b.price, fast: (a, b) => a.duration - b.duration, early: (a, b) => a.depMins - b.depMins, late: (a, b) => b.depMins - a.depMins };
  return [...out].sort(by[sort]);
};

export default function FlightResults() {
  const [sp, setSp] = useSearchParams();
  const q = Object.fromEntries(sp);
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  useTitle(`${q.from} → ${q.to} flights`);
  const { data, loading, error, reload } = useApi('/flights', { from: q.from, to: q.to, date: q.date, ret: q.ret, cabin: q.cabin });
  const [modify, setModify] = useState(false);
  const [sort, setSort] = useState('cheap');
  const [leg, setLeg] = useState('out');
  const [showF, setShowF] = useState(false);
  const blank = { stops: [], airlines: [], slots: [], maxPrice: null, refundable: false };
  const [fo, setFo] = useState(blank);
  const [fi, setFi] = useState(blank);
  const [sel, setSel] = useState({ out: null, outFare: 'saver', ret: null, retFare: 'saver' });
  const [strip, setStrip] = useState([]);
  const [cal, setCal] = useState(sp.get('cal') === '1');
  const rt = !!q.ret;
  const pax = { adults: +q.adults || 1, children: +q.children || 0, infants: +q.infants || 0 };
  const totalPax = pax.adults + pax.children + pax.infants;

  useEffect(() => {
    setModify(false);
    setSel({ out: null, outFare: 'saver', ret: null, retFare: 'saver' });
    setFo(blank);
    setFi(blank);
    setLeg('out');
    const days = [-3, -2, -1, 0, 1, 2, 3].map((n) => addDays(q.date, n)).filter((d) => d >= today());
    Promise.all(days.map((d) => api('/flights', { query: { from: q.from, to: q.to, date: d, cabin: q.cabin } }).then((r) => ({ d, p: Math.min(...r.outbound.map((x) => x.price)) })))).then(setStrip).catch(() => {});
  }, [sp.toString()]);

  useEffect(() => {
    if (data?.from) addRecentSearch({ title: `${data.from.city} → ${data.to.city}`, sub: `Flights · ${fmtDay(q.date)}${q.ret ? ` – ${fmtDay(q.ret)}` : ''}`, to: `/flights/search?${sp.toString().replace(/&?cal=1/, '')}`, kind: 'flight' });
  }, [data]);
  const outList = useMemo(() => applyFilters(data?.outbound || [], fo, sort), [data, fo, sort]);
  const inList = useMemo(() => applyFilters(data?.inbound || [], fi, sort), [data, fi, sort]);
  const current = leg === 'out' ? outList : inList;
  const raw = leg === 'out' ? data?.outbound || [] : data?.inbound || [];
  const sortStats = (list) => ({
    cheap: list.length ? Math.min(...list.map((x) => x.price)) : 0,
    fast: list.length ? [...list].sort((a, b) => a.duration - b.duration)[0] : null
  });
  const st = sortStats(current);

  const book = (outF, outFare, retF, retFare) => {
    startCheckout(nav, { type: 'flight', ref: { outId: outF.id, outFare, retId: retF?.id, retFare, pax } });
  };
  const pick = (f, fareKey) => {
    if (!rt) return book(f, fareKey);
    if (leg === 'out') {
      setSel((s) => ({ ...s, out: f, outFare: fareKey }));
      setLeg('ret');
      window.scrollTo({ top: 200, behavior: 'smooth' });
    } else setSel((s) => ({ ...s, ret: f, retFare: fareKey }));
  };
  const fareOf = (f, k) => f?.fares.find((x) => x.key === k)?.price || 0;
  const alert = async () => {
    if (!user) return nav(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
    try {
      await api('/me/alerts', { method: 'POST', body: { from: q.from, to: q.to, date: q.date, target: st.cheap ? Math.round(st.cheap * 0.9) : null } });
      toast.success('Price alert created. We’ll notify you when fares drop.');
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <div className="page-head">
        <div className="container">
          {!modify ? (
            <div className="modify-bar">
              <div className="mb-item"><small>Trip</small><b>{rt ? 'Round trip' : 'One way'}</b></div>
              <div className="mb-item"><small>From</small><b>{data?.from?.city || q.from}</b></div>
              <div className="mb-item"><small>To</small><b>{data?.to?.city || q.to}</b></div>
              <div className="mb-item"><small>Depart</small><b>{fmtDay(q.date)}</b></div>
              {rt && <div className="mb-item"><small>Return</small><b>{fmtDay(q.ret)}</b></div>}
              <div className="mb-item"><small>Travellers</small><b>{totalPax}, {q.cabin}</b></div>
              <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setModify(true)}>Modify search</button>
            </div>
          ) : (
            <div className="search-shell"><div className="search-body"><FlightSearch initial={q} /></div></div>
          )}
        </div>
      </div>
      <div className="container">
        <div className="layout" style={modify ? { paddingTop: 48 } : undefined}>
          <aside className={`filters-wrap sticky ${showF ? 'open' : ''}`}>
            <Filters list={raw} f={leg === 'out' ? fo : fi} setF={leg === 'out' ? setFo : setFi} onClose={() => setShowF(false)} />
            <button className="card card-pad mt btn-block row" style={{ border: 0, textAlign: 'left' }} onClick={alert}>
              <BellRing size={20} color="var(--brand)" /><span><b className="small">Track prices</b><br /><span className="tiny muted">Get alerts when this fare drops</span></span>
            </button>
          </aside>
          <div>
            {rt && (
              <div className="tabs" style={{ marginBottom: 14 }}>
                <button className={leg === 'out' ? 'active' : ''} onClick={() => setLeg('out')}>Onward · {q.from} → {q.to} · {fmtDay(q.date)} {sel.out && '✓'}</button>
                <button className={leg === 'ret' ? 'active' : ''} onClick={() => setLeg('ret')}>Return · {q.to} → {q.from} · {fmtDay(q.ret)} {sel.ret && '✓'}</button>
              </div>
            )}
            {!rt && strip.length > 0 && (
              <div className="date-strip">
                {strip.map(({ d, p }) => (
                  <button key={d} className={d === q.date ? 'active' : ''} onClick={() => { sp.set('date', d); setSp(sp); }}>
                    {fmtDay(d)}<b>{inr(p)}</b>
                  </button>
                ))}
              </div>
            )}
            <div className="sortbar">
              <button className="btn btn-outline btn-sm only-sm" onClick={() => setShowF(!showF)}><SlidersHorizontal size={14} /> Filters</button>
              {!rt && <button onClick={() => setCal(true)}><span className="row gap-sm"><CalendarDays size={15} /> Fare calendar</span><small>Find cheaper days</small></button>}
              {[['cheap', 'Cheapest', st.cheap ? inr(st.cheap) : ''], ['fast', 'Fastest', st.fast?.durationText || ''], ['early', 'Early departure', ''], ['late', 'Late departure', '']].map(([k, l, s]) => (
                <button key={k} className={sort === k ? 'active' : ''} onClick={() => setSort(k)}>{l}{s && <small>{s}</small>}</button>
              ))}
              <span className="small muted" style={{ marginLeft: 'auto' }}>{current.length} flights</span>
            </div>
            {error && <ErrorBox error={error} retry={reload} />}
            {loading ? <Skeleton h={130} count={5} /> : current.length ? (
              <div className="result-list">
                {current.map((f) => (
                  <FlightCard key={f.id} f={f} rt={rt} onPick={pick}
                    active={rt && (leg === 'out' ? sel.out?.id === f.id : sel.ret?.id === f.id)}
                    selectedFare={leg === 'out' ? sel.outFare : sel.retFare} />
                ))}
              </div>
            ) : (
              <Empty icon={Plane} title="No flights match" text="Try removing some filters or changing your travel date." action={<button className="btn btn-outline" onClick={() => (leg === 'out' ? setFo(blank) : setFi(blank))}>Clear filters</button>} />
            )}
          </div>
        </div>
      </div>
      <FareCalendar open={cal} onClose={() => setCal(false)} q={q} onPick={(d) => { setCal(false); sp.set('date', d); sp.delete('cal'); setSp(sp); }} />
      {rt && (sel.out || sel.ret) && (
        <div className="rt-bar">
          <div className="container row-between wrap">
            <div className="row wrap" style={{ gap: 24 }}>
              {[['Onward', sel.out, sel.outFare], ['Return', sel.ret, sel.retFare]].map(([l, f, k]) => (
                <div key={l} className="small">
                  <div style={{ color: '#9fb0d8', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em' }}>{l}</div>
                  {f ? <b>{f.airline} · {f.depart} → {f.arrive} · {inr(fareOf(f, k))}</b> : <span style={{ color: '#9fb0d8' }}>Select a flight</span>}
                </div>
              ))}
            </div>
            <div className="row">
              <div className="right"><div className="price" style={{ color: '#fff' }}>{inr(fareOf(sel.out, sel.outFare) + fareOf(sel.ret, sel.retFare))}</div><div className="tiny" style={{ color: '#9fb0d8' }}>per adult, before taxes</div></div>
              <button className="btn btn-primary" disabled={!sel.out || !sel.ret} onClick={() => book(sel.out, sel.outFare, sel.ret, sel.retFare)}>Book now</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
