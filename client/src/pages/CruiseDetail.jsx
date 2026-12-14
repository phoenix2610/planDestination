import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Check, Ship, Moon, Anchor } from 'lucide-react';
import { Skeleton, ErrorBox, Counter, Rating, Img } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { addRecentView } from '../lib/recent.js';
import ShareButton from '../components/ShareButton.jsx';
import { inr, fmtDay } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';

export default function CruiseDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data: c, loading, error } = useApi(`/cruises/${id}`);
  useTitle(c?.name);
  useEffect(() => { if (c) addRecentView({ key: `cruise:${c.id}`, kind: 'cruise', title: `${c.name} Cruise`, subtitle: c.route, image: c.image, price: c.price, link: `/cruises/${c.id}` }); }, [c?.id]);
  const [cabin, setCabin] = useState('ocean');
  const [date, setDate] = useState('');
  const [guests, setGuests] = useState(2);
  useEffect(() => { if (c) setDate(c.departures[0]); }, [c]);
  if (loading) return <div className="container section"><Skeleton h={360} /></div>;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  const k = c.cabins.find((x) => x.key === cabin);
  const base = k.price * guests;
  return (
    <>
      <section className="hero hero-sm" style={{ paddingBottom: 56 }}>
        <div className="hero-bg"><Img src={c.image} alt="" /></div>
        <div className="container">
          <span className="eyebrow" style={{ color: 'var(--brand-2)' }}>{c.line}</span>
          <h1>{c.name}</h1>
          <div className="row wrap" style={{ gap: 18 }}><span className="row gap-sm"><Anchor size={16} /> {c.route}</span><span className="row gap-sm"><Moon size={16} /> {c.nights} nights</span><Rating value={c.rating} /></div>
        </div>
      </section>
      <div className="container">
        <div className="layout-r mt-lg">
          <div className="col gap-lg">
            <div className="card card-pad">
              <h3>Choose your sailing date</h3>
              <div className="row wrap gap-sm">{c.departures.map((d) => <button key={d} className={`chip ${date === d ? 'active' : ''}`} onClick={() => setDate(d)}>{fmtDay(d)}</button>)}</div>
            </div>
            <div className="card card-pad">
              <h3>Select a stateroom</h3>
              <div className="grid g2">
                {c.cabins.map((x) => (
                  <div key={x.key} className={`fare-opt ${cabin === x.key ? 'active' : ''}`} onClick={() => setCabin(x.key)}>
                    <div className="row-between"><b>{x.name}</b>{cabin === x.key && <Check size={16} color="var(--blue)" />}</div>
                    <div className="price" style={{ fontSize: 18 }}>{inr(x.price)} <span className="tiny muted">/ guest</span></div>
                    <span className="tiny muted">{x.key === 'interior' ? 'Cozy, budget friendly' : x.key === 'ocean' ? 'Window with sea views' : x.key === 'balcony' ? 'Private balcony' : 'Spacious suite with butler'}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card card-pad">
              <h3>On board</h3>
              <div className="incl">{c.onboard.map((o) => <div key={o}><Ship size={16} color="var(--blue)" /> {o}</div>)}</div>
              <hr className="divider" />
              <h3>Included</h3>
              <div className="incl">{['All main meals', 'Entertainment shows', 'Pool & fitness', 'Port charges listed separately', 'Kids club access'].map((o) => <div key={o}><Check size={16} color="var(--green)" /> {o}</div>)}</div>
            </div>
          </div>
          <aside className="sticky">
            <div className="card summary">
              <h3>{k.name}</h3>
              <div className="small muted">{fmtDay(date)} · {c.nights} nights</div>
              <div className="pax-row" style={{ padding: '14px 0' }}><span className="bold small">Guests</span><Counter value={guests} min={1} max={4} onChange={setGuests} /></div>
              <div className="sum-line"><span>{inr(k.price)} × {guests}</span><span>{inr(base)}</span></div>
              <div className="sum-line"><span>Port charges & taxes</span><span>{inr(Math.round(base * 0.12))}</span></div>
              <div className="sum-total"><span>Total</span><span>{inr(base + Math.round(base * 0.12))}</span></div>
              <button className="btn btn-primary btn-block btn-lg mt" onClick={() => startCheckout(nav, { type: 'cruise', ref: { cruiseId: c.id, cabin, date, guests } })}>Book cruise</button>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
