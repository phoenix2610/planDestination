import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Check, FileText } from 'lucide-react';
import { Skeleton, ErrorBox, Counter, Field, Accordion } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr, addDays, today } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';

export default function VisaDetail() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { data: v, loading, error } = useApi(`/visas/${slug}`);
  useTitle(v ? `${v.country} Visa` : 'Visa');
  const [n, setN] = useState(1);
  const [date, setDate] = useState(addDays(today(), 30));
  if (loading) return <div className="container section"><Skeleton h={300} /></div>;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  return (
    <>
      <div className="page-head" style={{ padding: '36px 0' }}>
        <div className="container">
          <div className="small" style={{ opacity: .8 }}><Link to="/visa">Visa</Link> / {v.country}</div>
          <h1 style={{ marginTop: 8 }}>{v.flag} {v.country} Visa</h1>
          <p style={{ color: '#c4cee8', margin: 0 }}>{v.type} · Processing {v.days}</p>
        </div>
      </div>
      <div className="container">
        <div className="layout-r mt-lg">
          <div className="col gap-lg">
            <div className="card card-pad"><div className="kv"><div><small>Visa type</small><b>{v.type}</b></div><div><small>Processing</small><b>{v.days}</b></div><div><small>Validity</small><b>{v.validity}</b></div><div><small>Max stay</small><b>{v.stay}</b></div></div></div>
            <div className="card card-pad"><h3>Documents required</h3><div className="col">{v.documents.map((d) => <div key={d} className="row gap-sm small"><FileText size={16} color="var(--blue)" /> {d}</div>)}</div></div>
            <div className="card card-pad">
              <h3>How it works</h3>
              <div className="timeline-v">{v.steps.map((s, i) => <div key={s} className="tv-item"><b>Step {i + 1}</b><div className="small muted">{s}</div></div>)}</div>
            </div>
            <div className="card card-pad"><h3>FAQs</h3><Accordion items={[['Can I track my application?', 'Yes. Your application number and status appear in My Trips after payment.'], ['What if my visa is rejected?', 'The service fee is refundable if the rejection is due to an error on our part. Embassy fees are non-refundable.'], ['Do I need to visit the embassy?', v.days.includes('Interview') ? 'Yes, an in-person interview is required.' : 'No, this is processed online.']]} /></div>
          </div>
          <aside className="sticky">
            <div className="card summary">
              <h3>Apply now</h3>
              <Field label="Travel date"><input type="date" className="input" min={today()} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <div className="pax-row" style={{ padding: '14px 0' }}><span className="small bold">Travellers</span><Counter value={n} min={1} max={9} onChange={setN} /></div>
              <div className="sum-line"><span>Visa fee × {n}</span><span>{inr(v.fee * n)}</span></div>
              <div className="sum-line"><span>Service charge + GST</span><span>{inr(499 * n)}</span></div>
              <div className="sum-total"><span>Total</span><span>{inr((v.fee + 499) * n)}</span></div>
              <button className="btn btn-primary btn-block btn-lg mt" onClick={() => startCheckout(nav, { type: 'visa', ref: { slug: v.slug, travellers: n, date } })}>Start application</button>
              <div className="col mt small" style={{ gap: 6 }}>{['Expert document review', 'Doorstep pickup in metros', 'Status updates on email & SMS'].map((x) => <span key={x} className="row gap-sm"><Check size={14} color="var(--green)" /> {x}</span>)}</div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
