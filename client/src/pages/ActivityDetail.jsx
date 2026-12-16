import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Check, Clock, Zap, MapPin } from 'lucide-react';
import { Img, Skeleton, ErrorBox, Counter, Rating, Field } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { addRecentView } from '../lib/recent.js';
import ShareButton from '../components/ShareButton.jsx';
import { inr, addDays, today } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';

export default function ActivityDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data: a, loading, error } = useApi(`/activities/${id}`);
  useTitle(a?.name);
  useEffect(() => { if (a) addRecentView({ key: `act:${a.id}`, kind: 'activity', title: a.name, subtitle: a.city, image: a.image, price: a.price, link: `/activities/${a.id}` }); }, [a?.id]);
  const [date, setDate] = useState(addDays(today(), 3));
  const [slot, setSlot] = useState('');
  const [qty, setQty] = useState(2);
  useEffect(() => { if (a) setSlot(a.slots[0] || '10:00'); }, [a]);
  if (loading) return <div className="container section"><Skeleton h={360} /></div>;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <div className="small muted mb"><Link to={`/activities?city=${a.cityCode}`}>Activities in {a.city}</Link> / {a.name}</div>
      <div className="layout-r">
        <div>
          <div className="media" style={{ aspectRatio: '16/8', borderRadius: 2 }}><Img src={a.image.replace('800/550', '1400/700')} alt={a.name} /></div>
          <h1 style={{ fontSize: 'clamp(24px,3vw,34px)', marginTop: 20 }}>{a.name}</h1>
          <div className="row wrap small muted" style={{ gap: 14 }}><Rating value={a.rating} count={a.reviews} /><span className="row gap-sm"><Clock size={14} /> {a.hours} hours</span><span className="row gap-sm"><MapPin size={14} /> {a.city}</span>{a.instant && <span className="row gap-sm green"><Zap size={14} /> Instant confirmation</span>}</div>
          <div className="card card-pad mt">
            <h3>About the experience</h3>
            <p className="muted">Discover {a.city} like a local on this {a.hours}-hour {a.category.toLowerCase()} experience. Small groups, expert hosts and memorable moments — perfect for first-timers and seasoned travellers alike.</p>
            <h3>What’s included</h3>
            <div className="incl">{a.includes.map((x) => <div key={x}><Check size={16} color="var(--green)" /> {x}</div>)}</div>
            <hr className="divider" />
            <p className="small muted mb-0">{a.freeCancel ? 'Free cancellation up to 24 hours before the start time.' : 'Non-refundable within 7 days of the experience.'}</p>
          </div>
        </div>
        <aside className="sticky">
          <div className="card summary">
            <div className="price">{inr(a.price)} <span className="tiny muted">/ person</span></div>
            <hr className="divider" />
            <Field label="Date"><input className="input" type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value)} /></Field>
            <div className="label mt" style={{ marginBottom: 8 }}>Time slot</div>
            <div className="row wrap gap-sm">{(a.slots.length ? a.slots : ['10:00']).map((s) => <button key={s} className={`chip ${slot === s ? 'active' : ''}`} onClick={() => setSlot(s)}>{s}</button>)}</div>
            <div className="pax-row" style={{ padding: '14px 0' }}><span className="small bold">Participants</span><Counter value={qty} min={1} max={10} onChange={setQty} /></div>
            <div className="sum-line"><span>{inr(a.price)} × {qty}</span><span>{inr(a.price * qty)}</span></div>
            <div className="sum-line"><span>Taxes</span><span>{inr(Math.round(a.price * qty * 0.18))}</span></div>
            <div className="sum-total"><span>Total</span><span>{inr(Math.round(a.price * qty * 1.18))}</span></div>
            <button className="btn btn-primary btn-block btn-lg mt" onClick={() => startCheckout(nav, { type: 'activity', ref: { actId: a.id, date, slot, qty } })}>Book experience</button>
          </div>
        </aside>
      </div>
    </div>
  );
}
