import { useState } from 'react';
import { Hero, Skeleton } from '../components/UI.jsx';
import { OfferCard } from './Home.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function Offers() {
  useTitle('Offers');
  const { data, loading } = useApi('/offers');
  const [cat, setCat] = useState('All');
  const cats = ['All', ...new Set((data || []).map((o) => o.category).filter((c) => c !== 'All'))];
  const list = (data || []).filter((o) => cat === 'All' || o.category === cat || o.category === 'All');
  return (
    <>
      <Hero title={<>Privileges & <em>offers</em></>} sub="Apply these codes at checkout. One coupon per booking." image={hero('offers')} small />
      <div className="container section">
        <div className="row wrap gap-sm mb">{cats.map((c) => <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>
        {loading ? <div className="grid g3"><Skeleton h={150} count={6} /></div> : <div className="grid g3">{list.map((o, i) => <OfferCard key={o.code} o={o} i={i} />)}</div>}
        <div className="card card-pad mt-lg small muted">
          <b style={{ color: 'var(--ink)' }}>Terms:</b> Offers are valid on bookings made on PlanDestination and paid via PlanPay. Discounts are applied on the total booking amount before payment. Cancellation refunds are calculated on the amount paid. PlanDestination reserves the right to modify offers without prior notice.
        </div>
      </div>
    </>
  );
}
