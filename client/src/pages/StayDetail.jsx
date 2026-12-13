import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { MapPin, Check, Wifi, Clock, Star, Users, BedDouble, Maximize, ShieldCheck, Award } from 'lucide-react';
import { Img, Stars, Rating, Lightbox, Skeleton, ErrorBox, WishButton, Counter, Field } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { addRecentView } from '../lib/recent.js';
import ShareButton from '../components/ShareButton.jsx';
import { api } from '../lib/api.js';
import { inr, addDays, today, nightsBetween, fmtDate } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function StayDetail() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { data: h, loading, error, reload, setData } = useApi(`/stays/${id}`);
  useTitle(h?.name);
  useEffect(() => { if (h) addRecentView({ key: `stay:${h.id}`, kind: h.kind, title: h.name, subtitle: `${h.area}, ${h.city}`, image: h.images[0], price: h.price, link: `/${h.kind === 'hotel' ? 'hotels' : 'homestays'}/${h.id}` }); }, [h?.id]);
  const [lb, setLb] = useState(null);
  const [cin, setCin] = useState(sp.get('in') || addDays(today(), 7));
  const [cout, setCout] = useState(sp.get('out') || addDays(today(), 9));
  const [rooms, setRooms] = useState(+sp.get('rooms') || 1);
  const [guests, setGuests] = useState(+sp.get('guests') || 2);
  const [room, setRoom] = useState(null);
  const [plan, setPlan] = useState('ro');
  const [tab, setTab] = useState('overview');
  const [rv, setRv] = useState({ rating: 5, text: '', trip: 'Couple' });
  useEffect(() => { if (h && !room) setRoom(h.rooms[0].key); }, [h]);

  if (loading) return <div className="container section"><Skeleton h={400} /><Skeleton h={200} /></div>;
  if (error) return <div className="container section"><ErrorBox error={error} retry={reload} /></div>;
  const nights = Math.max(1, nightsBetween(cin, cout));
  const R = h.rooms.find((r) => r.key === room) || h.rooms[0];
  const P = h.plans.find((p) => p.key === plan);
  const perNight = Math.round((h.price * R.mult + P.add) / 10) * 10;
  const base = perNight * nights * rooms;
  const tax = Math.round(base * (perNight > 7500 ? 0.18 : 0.12));
  const kind = h.kind;
  const tooMany = guests > R.max * rooms;

  const reserve = () => {
    if (tooMany) return toast.error(`${R.name} fits ${R.max} guests per room. Add rooms or choose a bigger room.`);
    startCheckout(nav, { type: kind, ref: { stayId: h.id, room: R.key, plan: P.key, checkIn: cin, checkOut: cout, rooms, guests } });
  };
  const submitReview = async (e) => {
    e.preventDefault();
    try {
      const r = await api(`/stays/${h.id}/reviews`, { method: 'POST', body: rv });
      setData({ ...h, reviews: [r, ...h.reviews], reviewsCount: h.reviewsCount + 1 });
      setRv({ rating: 5, text: '', trip: 'Couple' });
      toast.success('Thanks for your review!');
    } catch (err) {
      toast.error(err.message);
    }
  };
  const bbox = `${h.lon - 0.02},${h.lat - 0.012},${h.lon + 0.02},${h.lat + 0.012}`;
  const breakdown = [5, 4, 3, 2, 1].map((s) => ({ s, n: h.reviews.filter((r) => r.rating === s).length }));

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <div className="small muted mb"><Link to="/">Home</Link> / <Link to={`/${kind === 'hotel' ? 'hotels' : 'homestays'}/search?city=${h.cityCode}&in=${cin}&out=${cout}&rooms=${rooms}&guests=${guests}`}>{h.city}</Link> / {h.name}</div>
      <div className="row-between wrap mb">
        <div>
          <div className="row gap-sm"><Stars n={h.stars} />{h.host?.superhost && <span className="badge badge-gold"><Award size={12} /> Superhost</span>}{h.freeCancel && <span className="badge badge-green">Free cancellation</span>}</div>
          <h1 style={{ fontSize: 'clamp(24px,3vw,36px)', margin: '8px 0 4px' }}>{h.name}</h1>
          <div className="row wrap small muted"><span className="row gap-sm"><MapPin size={14} /> {h.area}, {h.city}</span><Rating value={h.rating} count={h.reviewsCount} /></div>
        </div>
        <div className="row gap-sm"><ShareButton title={h.name} text={`${h.name}, ${h.city} — ${h.rating}★ on PlanDestination`} />
        <WishButton item={{ key: `stay:${h.id}`, kind, title: h.name, subtitle: `${h.area}, ${h.city}`, image: h.images[0], price: h.price, link: `/${kind === 'hotel' ? 'hotels' : 'homestays'}/${h.id}` }} /></div>
      </div>
      <div className="gallery">
        {h.images.map((src, i) => <div key={src} className="media" onClick={() => setLb(i)}><Img src={src} alt="" /></div>)}
      </div>
      {lb != null && <Lightbox images={h.images} index={lb} onClose={() => setLb(null)} />}

      <div className="layout-r mt-lg">
        <div>
          <div className="tabs">
            {[['overview', 'Overview'], ['rooms', kind === 'hotel' ? 'Rooms' : 'Spaces'], ['amenities', 'Amenities'], ['location', 'Location'], ['reviews', `Reviews (${h.reviews.length})`], ['policies', 'Policies']].map(([k, l]) => (
              <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="card card-pad">
              <h3>About this {kind === 'hotel' ? 'property' : 'home'}</h3>
              <p className="muted">{h.description}</p>
              {h.host && <div className="row mt"><span className="avatar">{h.host.name[0]}</span><div><b>Hosted by {h.host.name}</b><div className="tiny muted">Hosting since {h.host.since}</div></div></div>}
              <hr className="divider" />
              <div className="kv">
                <div><small>Check-in</small><b>{h.checkIn}</b></div>
                <div><small>Check-out</small><b>{h.checkOut}</b></div>
                <div><small>Rating</small><b>{h.rating}/5</b></div>
                <div><small>Room types</small><b>{h.rooms.length}</b></div>
              </div>
              <hr className="divider" />
              <div className="amen">{h.amenities.map((a) => <span key={a}>{a}</span>)}</div>
            </div>
          )}

          {tab === 'rooms' && (
            <div className="card">
              {h.rooms.map((r) => (
                <div key={r.key} className="room">
                  <div>
                    <h3>{r.name}</h3>
                    <div className="row wrap small muted"><span className="row gap-sm"><Maximize size={14} /> {r.size}</span><span className="row gap-sm"><BedDouble size={14} /> {r.bed}</span><span className="row gap-sm"><Users size={14} /> Up to {r.max}</span></div>
                    {h.plans.map((p) => {
                      const price = Math.round((h.price * r.mult + p.add) / 10) * 10;
                      const on = room === r.key && plan === p.key;
                      return (
                        <div key={p.key} className={`plan ${on ? 'active' : ''}`}>
                          <div><b className="small">{p.name}</b><div className="tiny muted">{h.freeCancel ? 'Free cancellation' : 'Non-refundable'}{p.key !== 'ro' ? ' · Meals included' : ''}</div></div>
                          <div className="row"><b>{inr(price)}</b><button className={`btn btn-sm ${on ? 'btn-dark' : 'btn-outline'}`} onClick={() => { setRoom(r.key); setPlan(p.key); }}>{on ? <><Check size={14} /> Selected</> : 'Select'}</button></div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'amenities' && (
            <div className="card card-pad">
              <div className="incl">{h.amenities.map((a) => <div key={a}><Check size={16} color="var(--green)" /> {a}</div>)}</div>
            </div>
          )}

          {tab === 'location' && (
            <div className="card card-pad">
              <div className="map-box"><iframe title="Map" src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${h.lat},${h.lon}`} loading="lazy" /></div>
              <p className="small muted mt">{h.area}, {h.city}. 15 minutes from the city centre, 35 minutes from the airport.</p>
            </div>
          )}

          {tab === 'reviews' && (
            <div className="card card-pad">
              <div className="row wrap gap-lg mb">
                <div className="center"><div className="price" style={{ fontSize: 40 }}>{h.rating}</div><Rating value={h.rating} /><div className="tiny muted mt">{h.reviewsCount.toLocaleString('en-IN')} verified reviews</div></div>
                <div className="grow">
                  {breakdown.map(({ s, n }) => (
                    <div key={s} className="hbar" style={{ gridTemplateColumns: '40px 1fr 30px' }}><span>{s} <Star size={11} /></span><div className="track"><i style={{ width: `${(n / Math.max(1, h.reviews.length)) * 100}%`, background: 'var(--green)' }} /></div><span className="muted">{n}</span></div>
                  ))}
                </div>
              </div>
              {user ? (
                <form onSubmit={submitReview} className="traveller-box mb">
                  <div className="row-between wrap mb"><b>Write a review</b>
                    <div className="row gap-sm">{[1, 2, 3, 4, 5].map((s) => <button type="button" key={s} onClick={() => setRv({ ...rv, rating: s })} style={{ background: 'none', border: 0, color: s <= rv.rating ? 'var(--gold)' : '#ccd' }} aria-label={`${s} stars`}><Star size={22} fill="currentColor" /></button>)}</div>
                  </div>
                  <div className="form-grid">
                    <select className="input" value={rv.trip} onChange={(e) => setRv({ ...rv, trip: e.target.value })}>{['Couple', 'Family', 'Solo', 'Business', 'Friends'].map((t) => <option key={t}>{t}</option>)}</select>
                  </div>
                  <textarea className="input mt" placeholder="Share your experience (min 10 characters)" value={rv.text} onChange={(e) => setRv({ ...rv, text: e.target.value })} />
                  <div className="right mt"><button className="btn btn-primary btn-sm">Post review</button></div>
                </form>
              ) : <div className="alert alert-info mb"><Link to={`/login?next=${location.pathname}`} className="link">Log in</Link>&nbsp;to write a review.</div>}
              {h.reviews.map((r) => (
                <div className="review" key={r.id}>
                  <div className="row-between"><div className="row"><span className="avatar" style={{ width: 32, height: 32, fontSize: 12 }}>{r.name[0]}</span><div><b className="small">{r.name}</b><div className="tiny muted">{r.trip} · {fmtDate(r.date)}</div></div></div><span className="rating">{r.rating}.0</span></div>
                  <p className="small mt mb-0" style={{ marginTop: 10 }}>{r.text}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'policies' && (
            <div className="card card-pad prose">
              <h3 style={{ marginTop: 0 }}>House rules</h3>
              <ul><li>Check-in from {h.checkIn}, check-out until {h.checkOut}.</li><li>Valid government photo ID required for all guests.</li><li>{h.couplesFriendly ? 'Unmarried couples are welcome.' : 'Local IDs may not be accepted.'}</li><li>{h.amenities.includes('Pet Friendly') ? 'Pets allowed on request.' : 'Pets are not allowed.'}</li></ul>
              <h3>Cancellation</h3>
              <p>{h.freeCancel ? 'Free cancellation up to 24 hours before check-in. After that, 50% of the booking amount is charged.' : 'This rate is non-refundable within 24 hours of check-in; 50% is charged on cancellation.'}</p>
            </div>
          )}
        </div>

        <aside className="sticky">
          <div className="card summary">
            <div className="row-between"><div><span className="strike">{inr(Math.round(h.originalPrice * R.mult))}</span><div className="price">{inr(perNight)} <span className="tiny muted">/ night</span></div></div><Rating value={h.rating} /></div>
            <hr className="divider" />
            <div className="grid g2" style={{ gap: 10 }}>
              <Field label="Check-in"><input className="input" type="date" value={cin} min={today()} onChange={(e) => { setCin(e.target.value); if (cout <= e.target.value) setCout(addDays(e.target.value, 1)); }} /></Field>
              <Field label="Check-out"><input className="input" type="date" value={cout} min={addDays(cin, 1)} onChange={(e) => setCout(e.target.value)} /></Field>
            </div>
            <div className="pax-row" style={{ padding: '12px 0' }}><span className="small bold">Rooms</span><Counter value={rooms} min={1} max={8} onChange={setRooms} /></div>
            <div className="pax-row" style={{ padding: '12px 0' }}><span className="small bold">Guests</span><Counter value={guests} min={1} max={32} onChange={setGuests} /></div>
            <Field label="Room"><select className="input" value={R.key} onChange={(e) => setRoom(e.target.value)}>{h.rooms.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></Field>
            <div className="mt"><Field label="Meal plan"><select className="input" value={plan} onChange={(e) => setPlan(e.target.value)}>{h.plans.map((p) => <option key={p.key} value={p.key}>{p.name}{p.add ? ` (+${inr(p.add)})` : ''}</option>)}</select></Field></div>
            {tooMany && <div className="alert alert-warn mt small">Max {R.max} guests per room. Add a room.</div>}
            <div className="mt">
              <div className="sum-line"><span>{inr(perNight)} × {nights} night{nights > 1 ? 's' : ''} × {rooms} room{rooms > 1 ? 's' : ''}</span><span>{inr(base)}</span></div>
              <div className="sum-line"><span>Taxes & fees</span><span>{inr(tax)}</span></div>
              <div className="sum-total"><span>Total</span><span>{inr(base + tax)}</span></div>
            </div>
            <button className="btn btn-primary btn-block btn-lg mt" onClick={reserve}>Reserve now</button>
            <div className="tiny muted center mt row gap-sm" style={{ justifyContent: 'center' }}><ShieldCheck size={13} /> Secure payment via PlanPay</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
