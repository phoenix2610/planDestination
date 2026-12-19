import { useState } from 'react';
import { Users, BadgePercent, Headphones, FileCheck2, CheckCircle2 } from 'lucide-react';
import { Hero, Field, Spinner } from '../components/UI.jsx';
import { api } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { addDays, today } from '../lib/format.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function GroupBooking() {
  useTitle('Group bookings');
  const { user } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', type: 'Holiday', from: '', to: '', date: addDays(today(), 30), size: 15, budget: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { setDone((await api('/group-requests', { method: 'POST', body: f })).id); } catch (x) { toast.error(x.message); }
    setBusy(false);
  };
  return (
    <>
      <Hero title={<>Travelling <em>together</em>.</>} sub="Weddings, offsites, school trips and pilgrimages — get custom group fares and a dedicated planner." image={hero('group')} small />
      <div className="container section">
        <div className="layout-r">
          <div className="card card-pad">
            {done ? (
              <div className="center" style={{ padding: 30 }}>
                <span className="success-burst"><CheckCircle2 size={42} /></span>
                <h2>Request received</h2>
                <p className="muted">Reference <b>{done}</b>. A group specialist will email a custom quote within 24 hours.{user ? ' You can follow up from Help & Support.' : ''}</p>
              </div>
            ) : (
              <form className="col" onSubmit={submit}>
                <h3>Tell us about your group</h3>
                <div className="form-grid">
                  <Field label="Your name"><input className="input" value={f.name} onChange={s('name')} required /></Field>
                  <Field label="Email"><input className="input" type="email" value={f.email} onChange={s('email')} required /></Field>
                  <Field label="Mobile"><input className="input" maxLength={10} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} required /></Field>
                  <Field label="Booking type"><select className="input" value={f.type} onChange={s('type')}>{['Holiday', 'Flights', 'Hotels', 'Train', 'Bus', 'Corporate offsite', 'Wedding', 'Pilgrimage'].map((x) => <option key={x}>{x}</option>)}</select></Field>
                  <Field label="From"><input className="input" placeholder="City" value={f.from} onChange={s('from')} /></Field>
                  <Field label="To"><input className="input" placeholder="Destination" value={f.to} onChange={s('to')} /></Field>
                  <Field label="Travel date"><input className="input" type="date" min={today()} value={f.date} onChange={s('date')} /></Field>
                  <Field label="Group size"><input className="input" type="number" min={10} max={500} value={f.size} onChange={s('size')} /></Field>
                  <Field label="Budget per person"><input className="input" placeholder="e.g. ₹25,000" value={f.budget} onChange={s('budget')} /></Field>
                </div>
                <Field label="Anything else?"><textarea className="input" placeholder="Hotel category, meal preferences, special requests…" value={f.notes} onChange={s('notes')} /></Field>
                <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? <Spinner /> : 'Request a quote'}</button>
              </form>
            )}
          </div>
          <aside className="col">
            {[[BadgePercent, 'Up to 18% off', 'Special negotiated group fares on flights and hotels.'], [Headphones, 'Dedicated planner', 'One point of contact from quote to return.'], [FileCheck2, 'Flexible payments', 'Pay in instalments via PlanPay.'], [Users, 'Name changes', 'Free name changes up to 7 days before travel.']].map(([I, t, d]) => (
              <div key={t} className="card card-pad row" style={{ alignItems: 'flex-start' }}><span className="trip-ico" style={{ background: 'var(--brand-soft)', color: 'var(--brand)', width: 44, height: 44 }}><I size={20} /></span><div><b>{t}</b><div className="small muted">{d}</div></div></div>
            ))}
          </aside>
        </div>
      </div>
    </>
  );
}
