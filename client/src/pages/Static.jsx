import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Users, Award, HeartHandshake, MapPin, Phone, Mail, Briefcase } from 'lucide-react';
import { Hero, Field, Spinner } from '../components/UI.jsx';
import { api } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { useToast } from '../context/ToastContext.jsx';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

function Contact() {
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', message: '' });
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await api('/contact', { method: 'POST', body: f }); toast.success('Thanks! We’ll get back to you shortly.'); setF({ name: '', email: '', message: '' }); } catch (x) { toast.error(x.message); }
    setBusy(false);
  };
  return (
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <form className="card card-pad col" onSubmit={send}>
        <h3>Send us a message</h3>
        <Field label="Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
        <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></Field>
        <Field label="Message"><textarea className="input" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} required /></Field>
        <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : 'Send message'}</button>
      </form>
      <div className="col">
        {[[MapPin, 'Head office', '4th Floor, Horizon Tower, Outer Ring Road, Bengaluru 560103'], [Phone, 'Phone', '1800-120-7788 (24×7, toll free)'], [Mail, 'Email', 'care@plandestination.com']].map(([I, t, v]) => (
          <div key={t} className="card card-pad row"><span className="trip-ico" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}><I size={22} /></span><div><div className="tiny muted bold">{t.toUpperCase()}</div><b>{v}</b></div></div>
        ))}
      </div>
    </div>
  );
}

const LEGAL = {
  terms: ['Terms of Use', [
    ['Acceptance', 'By using PlanDestination you agree to these terms. If you do not agree, please do not use the service.'],
    ['Bookings', 'All bookings are subject to availability and the rules of the respective airline, hotel, operator or partner. Prices may change until payment is completed.'],
    ['Payments', 'Payments are processed by PlanPay. Card payments may require 3-D Secure authentication. We never store your CVV.'],
    ['Cancellations & refunds', 'Cancellation charges depend on the product and fare rules shown before you confirm. Refunds to wallet are instant; refunds to source take 5–7 working days.'],
    ['Liability', 'PlanDestination acts as an intermediary between you and service providers and is not liable for acts or omissions of those providers.']
  ]],
  privacy: ['Privacy Policy', [
    ['What we collect', 'Name, contact details, traveller details, booking history and device information needed to provide our services.'],
    ['How we use it', 'To process bookings, send confirmations and alerts, prevent fraud and improve our services.'],
    ['Payment data', 'Card numbers are tokenised by PlanPay. Only the brand, last 4 digits and expiry are stored for saved cards.'],
    ['Your choices', 'You can update or delete your profile, saved travellers and cards at any time from your account.'],
    ['Contact', 'Write to privacy@plandestination.com for any privacy questions.']
  ]]
};

export default function Static({ page }) {
  const title = { about: 'About us', contact: 'Contact us', careers: 'Careers', terms: 'Terms of Use', privacy: 'Privacy Policy' }[page];
  useTitle(title);
  return (
    <>
      <Hero title={title} sub={page === 'about' ? 'We believe every journey deserves to be planned beautifully.' : page === 'careers' ? 'Build the future of travel with us.' : page === 'contact' ? 'We’re here for you, 24×7.' : 'Last updated October 2026'} image={hero(page)} small />
      <div className="container section narrow">
        {page === 'about' && (
          <>
            <p className="article">PlanDestination started with a simple idea: planning travel should feel as good as the trip itself. Today we help millions of travellers find flights, stays, holidays, trains, buses, cabs and experiences — all in one place, with our own secure payment platform, PlanPay.</p>
            <div className="grid g4 mt-lg">
              {[[Globe2, '28+', 'Cities'], [Users, '2M+', 'Happy travellers'], [Award, '4.8★', 'App rating'], [HeartHandshake, '24×7', 'Human support']].map(([I, v, k]) => <div className="card stat center" key={k}><I size={22} color="var(--brand)" /><div className="v">{v}</div><div className="k">{k}</div></div>)}
            </div>
          </>
        )}
        {page === 'contact' && <Contact />}
        {page === 'careers' && (
          <div className="col">
            {[['Senior Frontend Engineer (React)', 'Bengaluru · Hybrid'], ['Payments Engineer, PlanPay', 'Bengaluru · On-site'], ['Product Designer', 'Remote · India'], ['Travel Experience Specialist', 'Gurugram · On-site'], ['Data Analyst', 'Mumbai · Hybrid']].map(([r, l]) => (
              <div key={r} className="card card-pad row-between wrap"><div className="row"><Briefcase size={20} color="var(--brand)" /><div><b>{r}</b><div className="tiny muted">{l}</div></div></div><Link to="/contact" className="btn btn-outline btn-sm">Apply</Link></div>
            ))}
          </div>
        )}
        {LEGAL[page] && <div className="card card-pad prose">{LEGAL[page][1].map(([h, p]) => <div key={h}><h3>{h}</h3><p>{p}</p></div>)}</div>}
      </div>
    </>
  );
}
