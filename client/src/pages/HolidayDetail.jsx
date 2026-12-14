import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Check, X, MapPin, Moon, Hotel, ShieldCheck } from 'lucide-react';
import { Img, Rating, Skeleton, ErrorBox, Counter, Field, WishButton, Lightbox } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { addRecentView } from '../lib/recent.js';
import ShareButton from '../components/ShareButton.jsx';
import { inr, addDays, today } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';

export default function HolidayDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data: p, loading, error } = useApi(`/holidays/${id}`);
  useTitle(p?.name);
  useEffect(() => { if (p) addRecentView({ key: `holiday:${p.id}`, kind: 'holiday', title: p.name, subtitle: `${p.nights}N/${p.nights + 1}D · ${p.dest}`, image: p.image, price: p.price, link: `/holidays/${p.id}` }); }, [p?.id]);
  const [date, setDate] = useState(addDays(today(), 21));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [tier, setTier] = useState('standard');
  const [ins, setIns] = useState(true);
  const [tab, setTab] = useState('itinerary');
  const [lb, setLb] = useState(null);
  if (loading) return <div className="container section"><Skeleton h={380} /></div>;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  const mult = tier === 'luxury' ? 1.45 : tier === 'deluxe' ? 1.2 : 1;
  const base = Math.round((p.price * adults + p.price * 0.6 * children) * mult / 10) * 10;
  const gst = Math.round(base * 0.05);
  const insAmt = ins ? 199 * (adults + children) : 0;
  return (
    <>
      <section className="hero hero-sm" style={{ paddingBottom: 56 }}>
        <div className="hero-bg"><Img src={p.image} alt="" /></div>
        <div className="container">
          <div className="small" style={{ opacity: .8 }}><Link to="/holidays">Holidays</Link> / {p.dest}</div>
          <h1 style={{ marginTop: 10 }}>{p.name}</h1>
          <div className="row wrap" style={{ gap: 18 }}>
            <span className="row gap-sm"><Moon size={16} /> {p.nights}N / {p.nights + 1}D</span>
            <span className="row gap-sm"><MapPin size={16} /> {p.dest}, {p.country}</span>
            <span className="row gap-sm"><Hotel size={16} /> {p.hotelCategory}</span>
            <Rating value={p.rating} count={p.reviewsCount} />
          </div>
          <div className="row wrap gap-sm mt">{p.themes.map((t) => <span key={t} className="badge" style={{ background: 'rgba(255,255,255,.15)', color: '#fff' }}>{t}</span>)}</div>
        </div>
      </section>
      <div className="container">
        <div className="layout-r mt-lg">
          <div>
            <div className="grid g4 mb" style={{ gap: 10 }}>{p.gallery.map((g, i) => <div key={g} className="media" style={{ aspectRatio: '4/3', borderRadius: 2, cursor: 'zoom-in' }} onClick={() => setLb(i)}><Img src={g} alt="" /></div>)}</div>
            {lb != null && <Lightbox images={p.gallery} index={lb} onClose={() => setLb(null)} />}
            <div className="tabs">
              {[['itinerary', 'Itinerary'], ['incl', 'Inclusions'], ['highlights', 'Highlights'], ['policy', 'Policies']].map(([k, l]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>)}
            </div>
            <div className="card card-pad">
              {tab === 'itinerary' && (
                <div className="timeline-v">
                  {p.itinerary.map((d) => (
                    <div className="tv-item" key={d.day}>
                      <span className="badge badge-brand">Day {d.day}</span>
                      <h3 style={{ margin: '8px 0 4px' }}>{d.title}</h3>
                      <p className="small muted mb-0">{d.text}</p>
                    </div>
                  ))}
                </div>
              )}
              {tab === 'incl' && (
                <div className="grid g2">
                  <div><h3>Included</h3><div className="col">{p.inclusions.map((x) => <div key={x} className="row gap-sm small"><Check size={16} color="var(--green)" /> {x}</div>)}</div></div>
                  <div><h3>Not included</h3><div className="col">{p.exclusions.map((x) => <div key={x} className="row gap-sm small"><X size={16} color="var(--red)" /> {x}</div>)}</div></div>
                </div>
              )}
              {tab === 'highlights' && <div className="incl">{p.highlights.map((x) => <div key={x}><Check size={16} color="var(--brand)" /> {x}</div>)}</div>}
              {tab === 'policy' && (
                <div className="prose small">
                  <p><b>Cancellation:</b> 10% charge if cancelled 7+ days before departure, 30% within 7 days.</p>
                  <p><b>Payment:</b> Full payment at booking via PlanPay. EMI available on cards above ₹3,000.</p>
                  <p><b>Documents:</b> Valid photo ID for domestic trips; passport with 6+ months validity for international trips.</p>
                </div>
              )}
            </div>
          </div>
          <aside className="sticky">
            <div className="card summary">
              <div className="row-between"><div><span className="strike">{inr(p.originalPrice)}</span><div className="price">{inr(p.price)} <span className="tiny muted">/ person</span></div></div><div className="row gap-sm"><ShareButton title={p.name} text={`${p.name} · ${p.nights}N/${p.nights + 1}D from ₹${p.price.toLocaleString('en-IN')}`} /><WishButton item={{ key: `holiday:${p.id}`, kind: 'holiday', title: p.name, subtitle: `${p.nights}N/${p.nights + 1}D · ${p.dest}`, image: p.image, price: p.price, link: `/holidays/${p.id}` }} /></div></div>
              <hr className="divider" />
              <Field label="Departure date"><input className="input" type="date" min={addDays(today(), 3)} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <div className="pax-row" style={{ padding: '12px 0' }}><span className="small bold">Adults</span><Counter value={adults} min={1} max={12} onChange={setAdults} /></div>
              <div className="pax-row" style={{ padding: '12px 0' }}><span className="small bold">Children <span className="tiny muted">(40% off)</span></span><Counter value={children} min={0} max={6} onChange={setChildren} /></div>
              <div className="label mt mb" style={{ marginBottom: 8 }}>Stay category</div>
              <div className="row wrap gap-sm">{[['standard', 'Standard'], ['deluxe', 'Deluxe +20%'], ['luxury', 'Luxury +45%']].map(([k, l]) => <button key={k} className={`chip ${tier === k ? 'active' : ''}`} onClick={() => setTier(k)}>{l}</button>)}</div>
              <label className="check mt"><input type="checkbox" checked={ins} onChange={() => setIns(!ins)} /> <span className="small">Add trip insurance (₹199/person)</span></label>
              <div className="mt">
                <div className="sum-line"><span>Package ({adults + children} travellers)</span><span>{inr(base)}</span></div>
                <div className="sum-line"><span>GST (5%)</span><span>{inr(gst)}</span></div>
                {ins && <div className="sum-line"><span>Insurance</span><span>{inr(insAmt)}</span></div>}
                <div className="sum-total"><span>Total</span><span>{inr(base + gst + insAmt)}</span></div>
              </div>
              <button className="btn btn-primary btn-block btn-lg mt" onClick={() => startCheckout(nav, { type: 'holiday', ref: { pkgId: p.id, date, adults, children, tier, insurance: ins } })}>Book this holiday</button>
              <div className="tiny muted center mt row gap-sm" style={{ justifyContent: 'center' }}><ShieldCheck size={13} /> Use HOLIDAY5K for ₹5,000 off</div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
