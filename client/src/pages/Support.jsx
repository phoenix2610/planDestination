import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LifeBuoy, MessageSquare, Phone, Mail, Plus, Send, ArrowLeft, Search } from 'lucide-react';
import { Accordion, Field, Empty, Modal, StatusBadge, Spinner, Hero } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { fmtDateTime, timeAgo } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

const FAQ = {
  Bookings: [['How do I view my ticket?', 'Open My Trips and select the booking. You can print or save the e-ticket as PDF.'], ['Can I change my travel date?', 'Cancel eligible bookings and rebook, or raise a Date Change ticket and we’ll help.']],
  Payments: [['Money deducted but booking failed?', 'If PlanPay debited money but the booking failed, it is auto-refunded within 48 hours.'], ['Which payment methods are supported?', 'Cards, UPI, net banking, PlanDestination Wallet, card EMI and Pay Later.']],
  Refunds: [['How long do refunds take?', 'Wallet refunds are instant. Refunds to cards and banks take 5–7 working days.'], ['How is my refund calculated?', 'We show the exact cancellation charges and refund before you confirm a cancellation.']],
  Account: [['How do I earn reward points?', 'Earn 1 point for every ₹100 spent. Convert 100 points into ₹25 wallet cash.'], ['How do I reset my password?', 'Use “Forgot password” on the login page, or change it from Account → Security.']]
};

function Thread({ t, onBack, onUpdate }) {
  const [text, setText] = useState('');
  const toast = useToast();
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try { onUpdate(await api(`/support/tickets/${t.id}/reply`, { method: 'POST', body: { text } })); setText(''); } catch (x) { toast.error(x.message); }
  };
  const close = async () => onUpdate(await api(`/support/tickets/${t.id}/close`, { method: 'POST' }));
  return (
    <div className="card card-pad">
      <div className="row-between wrap mb">
        <button className="link small row gap-sm" onClick={onBack}><ArrowLeft size={14} /> All tickets</button>
        <div className="row gap-sm"><StatusBadge status={t.status} />{t.status !== 'resolved' && <button className="btn btn-outline btn-sm" onClick={close}>Mark resolved</button>}</div>
      </div>
      <h3 className="mb-0">{t.subject}</h3>
      <div className="tiny muted mb">{t.id} · {t.category}{t.bookingId ? <> · <Link className="link" to={`/booking/${t.bookingId}`}>View booking</Link></> : ''}</div>
      <div className="chat">
        {t.messages.map((m, i) => <div key={i} className={`msg ${m.from}`}>{m.from === 'agent' && <b className="tiny" style={{ display: 'block' }}>{m.name}</b>}{m.text}<small>{fmtDateTime(m.at)}</small></div>)}
      </div>
      {t.status !== 'resolved' && (
        <form className="row mt" onSubmit={send}>
          <input className="input" placeholder="Type your message…" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn btn-primary" aria-label="Send"><Send size={16} /></button>
        </form>
      )}
    </div>
  );
}

function Tickets() {
  const [sp, setSp] = useSearchParams();
  const toast = useToast();
  const { data, setData, loading } = useApi('/support/tickets');
  const bookings = useApi('/bookings');
  const [open, setOpen] = useState(!!sp.get('booking'));
  const [f, setF] = useState({ subject: '', category: 'General', bookingId: sp.get('booking') || '', message: '' });
  const [busy, setBusy] = useState(false);
  const active = (data || []).find((t) => t.id === sp.get('ticket'));
  useEffect(() => {
    const b = (bookings.data || []).find((x) => x.id === f.bookingId);
    if (b && !f.subject) setF((x) => ({ ...x, subject: `Help with ${b.title} (${b.ref})` }));
  }, [bookings.data]);
  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const t = await api('/support/tickets', { method: 'POST', body: f });
      setData([t, ...(data || [])]);
      setOpen(false);
      setSp({ ticket: t.id });
      toast.success('Ticket created. We’ve replied!');
    } catch (x) { toast.error(x.message); }
    setBusy(false);
  };
  const update = (t) => setData(data.map((x) => (x.id === t.id ? t : x)));
  if (active) return <Thread t={active} onBack={() => setSp({})} onUpdate={update} />;
  return (
    <div className="card card-pad">
      <div className="row-between mb"><h3 className="mb-0">Your tickets</h3><button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Plus size={15} /> New ticket</button></div>
      {loading ? <Spinner dark /> : data?.length ? data.map((t) => (
        <button key={t.id} className="traveller-box row-between mb btn-block" style={{ background: 'var(--card)', textAlign: 'left' }} onClick={() => setSp({ ticket: t.id })}>
          <div style={{ minWidth: 0 }}><b className="small">{t.subject}</b><div className="tiny muted">{t.id} · {t.category} · updated {timeAgo(t.updatedAt)}</div></div>
          <StatusBadge status={t.status} />
        </button>
      )) : <Empty icon={MessageSquare} title="No tickets yet" text="Raise a ticket and a travel expert will help you." />}
      <Modal open={open} onClose={() => setOpen(false)} title="Raise a ticket" footer={<button className="btn btn-primary" form="tk" disabled={busy}>{busy ? <Spinner /> : 'Submit'}</button>}>
        <form id="tk" className="col" onSubmit={create}>
          <Field label="Booking (optional)"><select className="input" value={f.bookingId} onChange={(e) => setF({ ...f, bookingId: e.target.value })}><option value="">Not related to a booking</option>{(bookings.data || []).map((b) => <option key={b.id} value={b.id}>{b.ref} · {b.title}</option>)}</select></Field>
          <Field label="Category"><select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{['General', 'Cancellation', 'Refund', 'Payment', 'Date Change'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Subject"><input className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
          <Field label="Describe the issue"><textarea className="input" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
        </form>
      </Modal>
    </div>
  );
}

export default function Support() {
  useTitle('Help & Support');
  const { user } = useAuth();
  const [cat, setCat] = useState('Bookings');
  const [q, setQ] = useState('');
  const all = Object.values(FAQ).flat();
  const items = q ? all.filter(([a, b]) => `${a} ${b}`.toLowerCase().includes(q.toLowerCase())) : FAQ[cat];
  return (
    <>
      <Hero title={<>How may we <em>help</em>?</>} sub="Search our help centre or talk to a travel expert, 24×7." image={hero('help')} small>
        <div className="row" style={{ maxWidth: 560, marginTop: 20, background: 'var(--card)', borderRadius: 2, padding: 6 }}>
          <Search size={18} color="#9aa2b6" style={{ marginLeft: 12 }} />
          <input className="grow" style={{ border: 0, outline: 0, padding: 10, color: 'var(--ink)' }} placeholder="Search e.g. refund, change date" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </Hero>
      <div className="container section">
        <div className="grid g3 mb" style={{ marginBottom: 28 }}>
          {[[Phone, 'Call us', '1800-120-7788', 'Toll free · 24×7'], [Mail, 'Email', 'care@plandestination.com', 'Replies within 4 hours'], [LifeBuoy, 'My Trips', 'Self-serve', 'Cancel & refund instantly']].map(([I, t, v, s]) => (
            <div key={t} className="card card-pad row"><span className="trip-ico" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}><I size={22} /></span><div><div className="tiny muted bold">{t.toUpperCase()}</div><b>{v}</b><div className="tiny muted">{s}</div></div></div>
          ))}
        </div>
        <div className="grid g2" style={{ alignItems: 'start' }}>
          <div className="card card-pad">
            <h3>Frequently asked</h3>
            {!q && <div className="row wrap gap-sm mb">{Object.keys(FAQ).map((c) => <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>}
            {items.length ? <Accordion key={cat + q} items={items} /> : <p className="muted">No matching articles.</p>}
          </div>
          {user ? <Tickets /> : <div className="card card-pad"><Empty icon={MessageSquare} title="Need personal help?" text="Log in to raise a ticket about a booking." action={<Link className="btn btn-primary" to="/login?next=/support">Log in</Link>} /></div>}
        </div>
      </div>
    </>
  );
}
