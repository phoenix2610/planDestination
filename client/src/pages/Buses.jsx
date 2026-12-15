import { useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Bus, Star, MapPin, ShieldCheck, Armchair, Navigation, Wifi } from 'lucide-react';
import Landing from '../components/Landing.jsx';
import { BusSearch } from '../components/SearchForms.jsx';
import { Skeleton, Empty, Modal, ErrorBox, Spinner } from '../components/UI.jsx';
import { BusSeatMap } from '../components/SeatMaps.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inr, fmtDay } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';
import { useToast } from '../context/ToastContext.jsx';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

function SeatModal({ bus, onClose }) {
  const nav = useNavigate();
  const toast = useToast();
  const { data, loading } = useApi(bus ? `/buses/${bus.id}/seats` : null);
  const [sel, setSel] = useState([]);
  const [bp, setBp] = useState('');
  const [dp, setDp] = useState('');
  if (!bus) return null;
  const seats = data?.seats || [];
  const total = sel.reduce((a, id) => a + (seats.find((s) => s.id === id)?.price || 0), 0);
  const toggle = (s) => {
    if (sel.includes(s.id)) return setSel(sel.filter((x) => x !== s.id));
    if (sel.length >= 6) return toast.error('You can select up to 6 seats');
    setSel([...sel, s.id]);
  };
  return (
    <Modal open size="lg" onClose={onClose} title={`${bus.operator} · Select seats`}
      footer={<><span className="grow small">{sel.length ? <>Seats <b>{sel.join(', ')}</b> · <b>{inr(total)}</b></> : 'No seats selected'}</span><button className="btn btn-primary" disabled={!sel.length} onClick={() => startCheckout(nav, { type: 'bus', ref: { busId: bus.id, seats: sel, boarding: bp || bus.boarding[0].name, dropping: dp || bus.dropping[0].name } })}>Proceed to book</button></>}>
      {loading ? <div className="center"><Spinner dark /></div> : (
        <div className="seat-layout">
          <BusSeatMap seats={seats} selected={sel} onToggle={toggle} layout={bus.layout} />
          <div className="col">
            <div className="field"><label>Boarding point</label>
              {bus.boarding.map((p) => <label key={p.name} className="check small"><input type="radio" name="bp" checked={(bp || bus.boarding[0].name) === p.name} onChange={() => setBp(p.name)} /> <b>{p.time}</b> {p.name}</label>)}
            </div>
            <div className="field"><label>Dropping point</label>
              {bus.dropping.map((p) => <label key={p.name} className="check small"><input type="radio" name="dp" checked={(dp || bus.dropping[0].name) === p.name} onChange={() => setDp(p.name)} /> <b>{p.time}</b> {p.name}</label>)}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Results({ q }) {
  const { data, loading, error } = useApi('/buses', q);
  const [open, setOpen] = useState(null);
  const [f, setF] = useState({ ac: false, sleeper: false, seater: false, rating: false, evening: false });
  const [sort, setSort] = useState('depart');
  const list = useMemo(() => {
    let l = (data?.results || []).filter((b) =>
      (!f.ac || !b.type.startsWith('Non')) && (!f.sleeper || b.layout === 'sleeper') && (!f.seater || b.layout === 'seater') && (!f.rating || b.rating >= 4) && (!f.evening || b.depart >= '18:00'));
    return [...l].sort({ depart: (a, b) => a.depart.localeCompare(b.depart), price: (a, b) => a.fare - b.fare, rating: (a, b) => b.rating - a.rating }[sort]);
  }, [data, f, sort]);
  return (
    <div className="container section">
      <div className="row-between wrap mb">
        <h2 className="mb-0" style={{ fontSize: 22 }}>{list.length} buses · {fmtDay(q.date)}</h2>
        <div className="row wrap gap-sm">
          {[['ac', 'AC'], ['sleeper', 'Sleeper'], ['seater', 'Seater'], ['rating', '4★ & above'], ['evening', 'After 6 PM']].map(([k, l]) => <button key={k} className={`chip ${f[k] ? 'active' : ''}`} onClick={() => setF({ ...f, [k]: !f[k] })}>{l}</button>)}
          <select className="input" style={{ width: 'auto', padding: '8px 12px' }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort"><option value="depart">Departure</option><option value="price">Price</option><option value="rating">Rating</option></select>
        </div>
      </div>
      {error && <ErrorBox error={error} />}
      {loading ? <Skeleton h={140} count={4} /> : list.length ? (
        <div className="result-list">
          {list.map((b) => (
            <div key={b.id} className="card flight-card">
              <div className="fc-main bus">
                <div>
                  <div className="bold">{b.operator}</div>
                  <div className="tiny muted">{b.type}</div>
                  <div className="row gap-sm mt" style={{ marginTop: 8 }}><span className="rating"><Star size={11} fill="#fff" /> {b.rating}</span><span className="tiny muted">{b.ratings.toLocaleString('en-IN')} ratings</span></div>
                </div>
                <div className="timeline">
                  <div><div className="t">{b.depart}</div><div className="c">{b.fromCity}</div></div>
                  <div className="mid">{b.durationText}<div className="bar" /></div>
                  <div className="right"><div className="t">{b.arrive}{b.nextDay > 0 && <sup className="tiny red"> +{b.nextDay}</sup>}</div><div className="c">{b.toCity}</div></div>
                </div>
                <div className="right">
                  <div><div className="tiny muted">Starts from</div><div className="price">{inr(b.fare)}</div><div className={`tiny ${b.seatsLeft < 8 ? 'red' : 'muted'}`}>{b.seatsLeft} seats left</div></div>
                  <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => setOpen(b)}>Select seats</button>
                </div>
              </div>
              <div className="fc-foot">{b.amenities.map((a) => <span key={a} className="badge">{a}</span>)}<span className="tiny muted row gap-sm" style={{ marginLeft: 'auto' }}><MapPin size={12} /> {b.boarding.length} boarding points</span></div>
            </div>
          ))}
        </div>
      ) : <Empty icon={Bus} title="No buses on this route" text="Bus routes are available between Indian cities within ~2,000 km." />}
      {open && <SeatModal bus={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

export default function Buses() {
  const [sp] = useSearchParams();
  const q = Object.fromEntries(sp);
  useTitle('Bus Tickets');
  if (q.from && q.to && q.date) {
    return (
      <>
        <div className="page-head" style={{ paddingBottom: 64 }}><div className="container"><h2>Bus tickets</h2></div></div>
        <div className="container" style={{ marginTop: -52 }}><div className="search-shell"><div className="search-body"><BusSearch key={sp.toString()} initial={q} /></div></div></div>
        <Results q={q} />
      </>
    );
  }
  return (
    <Landing eyebrow="Buses" title={<>Overland, in <em>comfort</em>.</>} sub="Choose from top-rated operators, pick your exact seat and track your bus live."
      image={hero('buses')} search={<BusSearch />} category="Buses"
      features={[[Armchair, 'Pick your seat', 'Interactive sleeper and seater layouts.'], [Navigation, 'Live tracking', 'Share your bus location with family.'], [Wifi, 'Comfort amenities', 'Blankets, charging points and water on board.'], [ShieldCheck, 'Safe travel', 'Verified operators with CCTV and emergency contacts.']]}
      faqs={[['Can I choose my boarding point?', 'Yes, choose boarding and dropping points while selecting seats.'], ['What are ladies seats?', 'Seats marked in pink are reserved for female travellers.']]} />
  );
}
