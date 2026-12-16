import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ShieldCheck, HeartPulse, Luggage, PlaneTakeoff } from 'lucide-react';
import { Hero, Counter, Field, Skeleton } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr, addDays, today, nightsBetween } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function Insurance() {
  useTitle('Travel Insurance');
  const nav = useNavigate();
  const plans = useApi('/insurance/plans');
  const [region, setRegion] = useState('intl');
  const [start, setStart] = useState(addDays(today(), 10));
  const [end, setEnd] = useState(addDays(today(), 17));
  const [t, setT] = useState(2);
  const [s, setS] = useState(0);
  const [plan, setPlan] = useState('plus');
  const days = Math.max(1, nightsBetween(start, end) + 1);
  const quote = useApi('/insurance/quote', { plan, region, days, travellers: t, seniors: s });
  return (
    <>
      <Hero title={<>Travel, <em>protected</em>.</>} sub="Comprehensive cover for medical emergencies, cancellations, delays and lost baggage — from ₹39/day." image={hero('insurance')} />
      <div className="container pull-up">
        <div className="search-shell"><div className="search-body" style={{ paddingBottom: 22 }}>
          <div className="trip-type">{[['domestic', 'Domestic'], ['intl', 'International']].map(([k, l]) => <label key={k} className={region === k ? 'on' : ''}><input type="radio" checked={region === k} onChange={() => setRegion(k)} /> {l}</label>)}</div>
          <div className="form-grid">
            <Field label="Trip start"><input type="date" className="input" value={start} min={today()} onChange={(e) => { setStart(e.target.value); if (end < e.target.value) setEnd(e.target.value); }} /></Field>
            <Field label="Trip end"><input type="date" className="input" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></Field>
            <Field label="Travellers"><div className="input row-between" style={{ padding: '6px 10px' }}><span className="small">{t}</span><Counter value={t} min={1} max={9} onChange={(v) => { setT(v); if (s > v) setS(v); }} /></div></Field>
            <Field label="Seniors (60+)"><div className="input row-between" style={{ padding: '6px 10px' }}><span className="small">{s}</span><Counter value={s} min={0} max={t} onChange={setS} /></div></Field>
          </div>
        </div></div>
      </div>
      <div className="container section">
        <div className="center mb"><span className="eyebrow">{days} days · {t} traveller{t > 1 ? 's' : ''}</span><h2>Choose your plan</h2></div>
        {plans.loading ? <div className="grid g3"><Skeleton h={340} count={3} /></div> : (
          <div className="grid g3">
            {plans.data.map((p) => (
              <div key={p.key} className={`card plan-card ${plan === p.key ? 'active' : ''}`} onClick={() => setPlan(p.key)}>
                <div className="row-between"><h3 className="mb-0">{p.name}</h3>{p.key === 'plus' && <span className="badge badge-brand">Most popular</span>}</div>
                <div className="small muted">Cover up to {p.cover}</div>
                <div className="price">{inr(region === 'domestic' ? p.domestic : p.intl)} <span className="tiny muted">/ person / day</span></div>
                <ul>{p.features.map((f) => <li key={f}><Check size={16} color="var(--green)" style={{ flexShrink: 0 }} /> {f}</li>)}</ul>
                <button className={`btn ${plan === p.key ? 'btn-primary' : 'btn-outline'} mt`} style={{ marginTop: 'auto' }}>{plan === p.key ? 'Selected' : 'Select plan'}</button>
              </div>
            ))}
          </div>
        )}
        <div className="card card-pad mt-lg row-between wrap">
          <div><div className="small muted">Total premium (incl. 18% GST)</div><div className="price" style={{ fontSize: 28 }}>{quote.data ? inr(Math.round(quote.data.premium * 1.18)) : '—'}</div></div>
          <button className="btn btn-primary btn-lg" onClick={() => startCheckout(nav, { type: 'insurance', ref: { plan, region, days, travellers: t, seniors: s, start } })}>Buy policy</button>
        </div>
        <div className="why mt-lg">
          {[[HeartPulse, 'Medical emergencies', 'Cashless hospitalisation at 1 lakh+ hospitals worldwide.'], [PlaneTakeoff, 'Flight delays', 'Compensation for delays over 4 hours.'], [Luggage, 'Baggage loss', 'Cover for lost or delayed check-in baggage.'], [ShieldCheck, 'Trip cancellation', 'Reimbursement for non-refundable bookings.']].map(([I, x, d]) => <div className="card" key={x}><div className="ico"><I size={22} /></div><h3>{x}</h3><p className="small muted mb-0">{d}</p></div>)}
        </div>
      </div>
    </>
  );
}
