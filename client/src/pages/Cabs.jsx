import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CarFront, Users, Briefcase, Fuel, ShieldCheck, Clock, BadgeCheck, MapPin } from 'lucide-react';
import Landing from '../components/Landing.jsx';
import { CabSearch } from '../components/SearchForms.jsx';
import { Skeleton, Empty, Field } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr, fmtDay } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

function Results({ q }) {
  const nav = useNavigate();
  const { data, loading } = useApi('/cabs', q);
  const [pickup, setPickup] = useState('');
  return (
    <div className="container section">
      <div className="row-between wrap mb">
        <div>
          <h2 className="mb-0" style={{ fontSize: 22 }}>{data?.cabs?.[0]?.fromCity} → {data?.cabs?.[0]?.toCity}</h2>
          <div className="small muted">{fmtDay(q.date)} · {q.time} · {data?.distance} km estimated</div>
        </div>
        <div style={{ minWidth: 280 }}><Field label="Exact pickup address"><input className="input" placeholder="e.g. Terminal 2, Gate 4" value={pickup} onChange={(e) => setPickup(e.target.value)} /></Field></div>
      </div>
      {loading ? <Skeleton h={120} count={4} /> : data?.cabs?.length ? (
        <div className="result-list">
          {data.cabs.map((c) => (
            <div key={c.key} className="card cab-card">
              <div className="cab-art"><CarFront size={c.key === 'luxury' ? 50 : 44} strokeWidth={1.4} /></div>
              <div>
                <div className="row gap-sm"><h3 className="mb-0">{c.name}</h3>{c.key === 'sedan' && <span className="badge badge-green">Most booked</span>}{c.key === 'luxury' && <span className="badge badge-gold">Chauffeur</span>}</div>
                <div className="small muted">{c.models}</div>
                <div className="row wrap small mt" style={{ gap: 14, marginTop: 8 }}>
                  <span className="row gap-sm"><Users size={14} /> {c.seats} seats</span>
                  <span className="row gap-sm"><Briefcase size={14} /> {c.bags} bags</span>
                  <span className="row gap-sm"><Fuel size={14} /> AC · CNG/Diesel</span>
                  <span className="row gap-sm"><BadgeCheck size={14} /> Toll {c.toll.toLowerCase()}</span>
                </div>
                <div className="tiny green mt" style={{ marginTop: 6 }}>Free cancellation up to 6 hours before pickup</div>
              </div>
              <div className="right">
                <div><span className="strike">{inr(c.originalFare)}</span><div className="price">{inr(c.fare)}</div><div className="tiny muted">{inr(Math.round(c.fare / Math.max(1, c.distance)))}/km · incl. driver</div></div>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => startCheckout(nav, { type: 'cab', ref: { cabId: c.id, date: q.date, time: q.time, pickup } })}>Book cab</button>
              </div>
            </div>
          ))}
        </div>
      ) : <Empty icon={CarFront} title="No cabs available" text="Cabs are available for Indian cities." />}
    </div>
  );
}

export default function Cabs() {
  const [sp] = useSearchParams();
  const q = Object.fromEntries(sp);
  useTitle('Cabs');
  if (q.from && q.date) {
    return (
      <>
        <div className="page-head" style={{ paddingBottom: 64 }}><div className="container"><h2>Cabs</h2></div></div>
        <div className="container" style={{ marginTop: -52 }}><div className="search-shell"><div className="search-body"><CabSearch key={sp.toString()} initial={q} /></div></div></div>
        <Results q={q} />
      </>
    );
  }
  return (
    <Landing eyebrow="Cabs" title={<>Chauffeured, <em>on time</em>.</>} sub="Outstation trips, airport transfers and hourly rentals with verified drivers."
      image={hero('cabs')} search={<CabSearch />} category="Cabs"
      features={[[BadgeCheck, 'Verified drivers', 'Background-checked, top-rated chauffeurs.'], [Clock, 'On-time pickup', 'Driver arrives 10 minutes early, guaranteed.'], [MapPin, 'All-inclusive fares', 'Tolls and state taxes included on outstation trips.'], [ShieldCheck, 'Safe rides', 'SOS button and live trip sharing.']]}
      faqs={[['Are tolls included?', 'Tolls and state taxes are included for trips above 100 km.'], ['How do I start the ride?', 'Share the 4-digit OTP from your booking with the driver.']]} />
  );
}
