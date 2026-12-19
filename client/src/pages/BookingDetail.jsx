import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Printer, XCircle, Download, LifeBuoy, Copy, CreditCard, Clock, AlertTriangle, CalendarPlus, FileText, PlaneTakeoff, Navigation, Route, Share2, Plane } from 'lucide-react';
import Qr from '../components/Qr.jsx';
import { getToken } from '../lib/api.js';
import { Skeleton, ErrorBox, Modal, StatusBadge, Spinner } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inrBase as inr, fmtDate, fmtDateTime, fmtDay, TYPE_LABEL } from '../lib/format.js';
import { moduleOf } from '../lib/modules.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function TypeDetails({ b }) {
  const d = b.details;
  const x = b.extra || {};
  if (b.type === 'flight') {
    return d.legs.map((l, i) => (
      <div key={l.id} className="traveller-box mb">
        <div className="row-between wrap"><b>{i ? 'Return' : 'Onward'} · {fmtDay(l.date)}</b><span className="badge">{l.airline} {l.flightNo} · {l.fare.name}</span></div>
        <div className="timeline mt">
          <div><div className="t">{l.depart}</div><div className="c">{l.fromCity} ({l.from}){x.terminal ? ` · ${x.terminal}` : ''}</div></div>
          <div className="mid">{l.durationText}<div className="bar" />{l.stops ? `${l.stops} stop` : 'Non-stop'}</div>
          <div className="right"><div className="t">{l.arrive}</div><div className="c">{l.toCity} ({l.to})</div></div>
        </div>
        <div className="tiny muted mt">{l.fare.baggage} · {l.fare.cancel}</div>
      </div>
    ));
  }
  const kv = {
    hotel: () => [['Property', d.name], ['Room', d.room], ['Meal plan', d.plan], ['Check-in', `${fmtDay(d.checkIn)}, 2 PM`], ['Check-out', `${fmtDay(d.checkOut)}, 11 AM`], ['Rooms · Guests', `${d.rooms} · ${d.guests}`], ['Confirmation no.', x.confirmation]],
    train: () => [['Train', `${d.number} ${d.name}`], ['Class', d.cls], ['Departure', `${d.depart}, ${fmtDay(d.date)}`], ['Arrival', d.arrive], ['From', `${d.fromCity} (${d.from})`], ['To', `${d.toCity} (${d.to})`]],
    bus: () => [['Operator', d.operator], ['Bus type', d.busType], ['Seats', d.seats?.join(', ')], ['Boarding', `${d.boarding?.name} · ${d.boarding?.time}`], ['Dropping', `${d.dropping?.name} · ${d.dropping?.time}`], ['Date', fmtDay(d.date)]],
    cab: () => [['Cab', `${d.cab} (${d.models})`], ['Pickup', `${fmtDay(d.date)} · ${d.time}`], ['Route', `${d.fromCity} → ${d.toCity}`], ['Distance', `${d.distance} km`], ['Pickup address', d.pickup || 'Driver will call to confirm'], ['Driver', x.driver ? `${x.driver.name} · ★${x.driver.rating}` : '—'], ['Vehicle', x.driver?.vehicle], ['Ride OTP', x.driver?.otp]],
    holiday: () => [['Package', d.name], ['Destination', d.dest], ['Duration', `${d.nights}N / ${d.nights + 1}D`], ['Departure', fmtDay(d.date)], ['Travellers', `${d.adults} adults${d.children ? `, ${d.children} children` : ''}`], ['Category', d.tier]],
    cruise: () => [['Cruise', `${d.name} · ${d.line}`], ['Route', d.route], ['Sailing', fmtDay(d.date)], ['Stateroom', d.cabin], ['Guests', d.guests]],
    activity: () => [['Experience', d.name], ['Date', fmtDay(d.date)], ['Time slot', d.slot], ['Participants', d.qty], ['Duration', `${d.hours} hours`]],
    visa: () => [['Country', d.country], ['Visa type', d.type], ['Travellers', d.travellers], ['Processing', d.processing], ['Application no.', x.applicationNo], ['Status', b.status === 'confirmed' ? 'Documents pending — upload via support' : d.status]],
    insurance: () => [['Plan', d.plan], ['Cover', d.cover], ['Region', d.region === 'domestic' ? 'Domestic' : 'International'], ['Duration', `${d.days} days from ${fmtDate(d.start)}`], ['Policy no.', x.policyNo]],
    forex: () => [['Product', d.product === 'card' ? 'Multi-currency forex card' : 'Currency notes'], ['Amount', `${d.amount} ${d.currency}`], ['Rate', `₹${d.rate}`], ['Delivery', fmtDay(d.date)], ['Address', d.address], ['Order no.', x.orderNo]],
    giftcard: () => [['Design', d.design], ['Value', inr(d.amount)], ['Quantity', d.qty], ['Recipient', `${d.recipientName} · ${d.recipientEmail}`]]
  };
  kv.homestay = kv.hotel;
  return <div className="kv">{(kv[b.type] ? kv[b.type]() : []).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => <div key={k}><small>{k}</small><b style={{ textTransform: k === 'Category' ? 'capitalize' : 'none' }}>{v}</b></div>)}</div>;
}

export default function BookingDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { refresh } = useAuth();
  const { data: b, loading, error, setData } = useApi(`/bookings/${id}`);
  useTitle(b ? `Booking ${b.ref}` : 'Booking');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [to, setTo] = useState('wallet');
  const [reason, setReason] = useState('Change of plans');
  const [busy, setBusy] = useState(false);
  const [plans, setPlans] = useState(null);
  if (loading) return <div className="container section narrow"><Skeleton h={420} /></div>;
  if (error) return <div className="container section narrow"><ErrorBox error={error} /></div>;
  const m = moduleOf(b.type);
  const openCancel = async () => {
    try {
      setPreview(await api(`/bookings/${b.id}/refund-preview`));
      setCancelOpen(true);
    } catch (e) { toast.error(e.message); }
  };
  const doCancel = async () => {
    setBusy(true);
    try {
      const r = await api(`/bookings/${b.id}/cancel`, { method: 'POST', body: { to, reason } });
      setData(r);
      setCancelOpen(false);
      refresh();
      toast.success('Booking cancelled. Refund initiated.');
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const resume = async () => {
    try {
      const r = await api(`/pay/intents/${b.intentId}/retry`, { method: 'POST' });
      nav(`/pay/${r.id}`);
    } catch (e) { toast.error(e.message); }
  };
  const confirmed = b.status === 'confirmed';
  const checkin = async () => {
    setBusy(true);
    try { setData(await api(`/bookings/${b.id}/checkin`, { method: 'POST', body: {} })); toast.success('You’re checked in! Boarding passes are ready.'); } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const ics = async () => {
    try {
      const r = await fetch(`/api/bookings/${b.id}/ics`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (!r.ok) throw new Error((await r.json()).error);
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = `${b.ref}.ics`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { toast.error(e.message); }
  };
  const openPlans = async () => {
    try { setPlans(await api('/planner')); } catch (e) { toast.error(e.message); }
  };
  const addToPlan = async (t) => {
    try { await api(`/planner/${t.id}/import/${b.id}`, { method: 'POST' }); setPlans(null); toast.success(`Added to “${t.name}”`); } catch (e) { toast.error(e.message); }
  };
  const share = async () => {
    const text = `${b.title} · ${b.subtitle} · Ref ${b.ref}`;
    try { if (navigator.share) await navigator.share({ title: 'My PlanDestination booking', text }); else { await navigator.clipboard.writeText(text); toast.success('Trip details copied'); } } catch {}
  };
  const leg = b.details?.legs?.[0];

  return (
    <div className="container section narrow">
      {confirmed && !b.refund && (
        <div className="center mb no-print" style={{ marginBottom: 28 }}>
          <span className="success-burst"><CheckCircle2 size={44} /></span>
          <h1 style={{ fontSize: 30 }}>Your {TYPE_LABEL[b.type].toLowerCase()} is confirmed!</h1>
          <p className="muted">A confirmation has been sent to {b.contact.email}. Have a wonderful trip.</p>
        </div>
      )}
      {b.status === 'pending' || b.status === 'failed' ? (
        <div className="alert alert-warn mb no-print"><AlertTriangle size={18} /><span className="grow">This booking is not confirmed yet — payment {b.status === 'failed' ? 'failed or was cancelled' : 'is pending'}.</span><button className="btn btn-primary btn-sm" onClick={resume}>Complete payment</button></div>
      ) : null}
      {b.status === 'cancelled' && b.refund && (
        <div className="alert alert-info mb"><Clock size={18} /><span>Cancelled on {fmtDateTime(b.cancelledAt)}. Refund of <b>{inr(b.refund.amount)}</b> {b.refund.to === 'wallet' ? 'credited to your wallet' : b.refund.status === 'processed' ? 'credited to your original payment method' : `initiated to original payment method (${b.refund.eta})`}. Charges {inr(b.refund.fee)} · {b.refund.note}.</span></div>
      )}

      {confirmed && b.type === 'flight' && !b.checkin && (
        <div className="card card-pad row-between wrap mb no-print" style={{ marginBottom: 18, borderColor: 'var(--blue)' }}>
          <div className="row"><span className="trip-ico" style={{ background: 'var(--blue-soft)', color: 'var(--blue)', width: 46, height: 46 }}><PlaneTakeoff size={22} /></span><div><b>Web check-in is open</b><div className="small muted">Skip the counter — get your boarding passes now.</div></div></div>
          <button className="btn btn-primary" onClick={checkin} disabled={busy}>Check in now</button>
        </div>
      )}
      {b.checkin && (
        <div className="col mb" style={{ marginBottom: 22 }}>
          <h3 className="row gap-sm mb-0"><Plane size={18} /> Boarding passes</h3>
          {b.checkin.passes.map((p) => (
            <div key={p.name} className="bpass">
              <div className="bpass-main">
                <div className="row-between"><span className="bold">{leg.airline}</span><span className="tiny" style={{ opacity: .75 }}>BOARDING PASS · {leg.cabin.toUpperCase()}</span></div>
                <div className="row-between" style={{ margin: '14px 0' }}>
                  <div><div className="bp-code">{leg.from}</div><div className="tiny" style={{ opacity: .75 }}>{leg.fromCity}</div></div>
                  <Plane size={22} style={{ opacity: .8 }} />
                  <div className="right"><div className="bp-code">{leg.to}</div><div className="tiny" style={{ opacity: .75 }}>{leg.toCity}</div></div>
                </div>
                <div className="bp-grid">
                  {[['Passenger', p.name], ['Flight', leg.flightNo], ['Date', fmtDay(leg.date)], ['Departs', leg.depart], ['Boarding', b.checkin.boarding], ['Gate', b.checkin.gate], ['Seat', p.seat], ['Zone', b.checkin.zone], ['Seq', p.seq]].map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}
                </div>
              </div>
              <div className="bpass-stub"><Qr seed={`${b.pnr}${p.name}`} size={130} /><div className="tiny muted center">PNR {b.pnr}</div></div>
            </div>
          ))}
        </div>
      )}
      <div className="ticket">
        <div className="ticket-head">
          <div className="row">
            <span className="trip-ico" style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }}><m.icon size={26} /></span>
            <div><div className="tiny" style={{ opacity: .7, textTransform: 'uppercase', letterSpacing: '.1em' }}>{TYPE_LABEL[b.type]} · Booking ref</div><div className="price" style={{ color: '#fff', fontSize: 24 }}>{b.ref}</div></div>
          </div>
          <div className="right">
            <StatusBadge status={b.status} />
            {b.pnr && <div className="mt small">{b.type === 'train' ? 'PNR' : b.type === 'flight' ? 'Airline PNR' : 'Voucher'} <b style={{ fontSize: 18, letterSpacing: '.06em' }}>{b.pnr}</b></div>}
          </div>
        </div>
        <div className="card-pad">
          <h2 style={{ marginBottom: 2 }}>{b.title}</h2>
          <div className="muted small mb">{b.subtitle}</div>
          <TypeDetails b={b} />
        </div>
        {b.travellers.length > 0 && (
          <>
            <div className="ticket-cut" />
            <div className="card-pad">
              <h3>Travellers</h3>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>#</th><th>Name</th><th>Age / Gender</th>{b.type === 'flight' && <><th>Seat</th><th>E-ticket</th></>}{b.type === 'train' && <th>Berth / Status</th>}{b.type === 'bus' && <th>Seat</th>}</tr></thead>
                  <tbody>{b.travellers.map((t, i) => (
                    <tr key={i}><td>{i + 1}</td><td><b>{t.name}</b></td><td>{t.age} · {t.gender}</td>
                      {b.type === 'flight' && <><td>{b.extra?.seats?.[i] || '—'}</td><td className="tiny">{b.extra?.eticket?.[i] || '—'}</td></>}
                      {b.type === 'train' && <td>{b.extra?.berths?.[i] || b.details.status}</td>}
                      {b.type === 'bus' && <td>{b.details.seats[i]}</td>}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          </>
        )}
        {b.type === 'giftcard' && b.extra?.codes && (
          <div className="card-pad">
            <h3>Gift card codes</h3>
            {b.extra.codes.map((c) => (
              <div key={c.code} className="traveller-box row-between mb">
                <div><b style={{ letterSpacing: '.06em' }}>{c.code}</b><div className="tiny muted">PIN {c.pin}</div></div>
                <button className="btn btn-outline btn-sm" onClick={() => { navigator.clipboard?.writeText(`${c.code} PIN ${c.pin}`); toast.success('Copied'); }}><Copy size={13} /> Copy</button>
              </div>
            ))}
            <div className="tiny muted">Recipient can redeem these from Wallet → Redeem gift card.</div>
          </div>
        )}
        <div className="ticket-cut" />
        <div className="card-pad grid g2">
          <div>
            <h3>Payment</h3>
            {b.lines.map((l) => <div key={l.label} className="sum-line"><span>{l.label}</span><span>{inr(l.amount)}</span></div>)}
            {b.coupon && <div className="sum-line"><span>Coupon {b.coupon.code}</span><span className="green">−{inr(b.coupon.discount)}</span></div>}
            <div className="sum-total"><span>Total paid</span><span>{inr(b.amount)}</span></div>
          </div>
          <div className="col">
            {b.payment && (
              <div className="traveller-box small">
                <div className="row gap-sm bold"><CreditCard size={16} /> {b.payment.label}</div>
                <div className="muted tiny mt">Payment ID {b.payment.paymentId}</div>
                <div className="muted tiny">Paid {fmtDateTime(b.payment.paidAt)}</div>
              </div>
            )}
            <div className="traveller-box small"><b>Contact</b><div className="muted">{b.contact.email} · {b.contact.phone}</div></div>
            <div className="barcode" />
            <div className="tiny muted center">{b.id} · Booked {fmtDateTime(b.createdAt)}</div>
          </div>
        </div>
      </div>

      <div className="row wrap mt-lg no-print" style={{ justifyContent: 'center' }}>
        {confirmed && <button className="btn btn-dark" onClick={() => window.print()}><Printer size={16} /> Print / Save PDF</button>}
        {(confirmed || b.status === 'cancelled') && <Link to={`/invoice/${b.id}`} className="btn btn-outline"><FileText size={16} /> Invoice</Link>}
        {confirmed && b.serviceDate && <button className="btn btn-outline" onClick={ics}><CalendarPlus size={16} /> Add to calendar</button>}
        {confirmed && ['cab', 'bus'].includes(b.type) && <Link to={`/track/${b.id}`} className="btn btn-outline"><Navigation size={16} /> Track live</Link>}
        {confirmed && b.serviceDate && <button className="btn btn-outline" onClick={openPlans}><Route size={16} /> Add to trip plan</button>}
        {confirmed && <button className="btn btn-outline" onClick={share}><Share2 size={16} /> Share</button>}
        <Link to={`/support?booking=${b.id}`} className="btn btn-outline"><LifeBuoy size={16} /> Get help</Link>
        {confirmed && b.cancellable && <button className="btn btn-danger" onClick={openCancel}><XCircle size={16} /> Cancel booking</button>}
        <Link to="/trips" className="btn btn-ghost">All trips</Link>
      </div>

      <Modal open={!!plans} onClose={() => setPlans(null)} title="Add to a trip plan">
        {plans?.length ? plans.map((t) => (
          <button key={t.id} className="saved-card btn-block" style={{ background: 'var(--card)', textAlign: 'left', marginBottom: 8 }} onClick={() => addToPlan(t)}>
            <Route size={18} color="var(--brand)" /><span className="grow"><b className="small">{t.name}</b><div className="tiny muted">{fmtDate(t.start)} – {fmtDate(t.end)}</div></span>
          </button>
        )) : <p className="muted">No trip plans yet. <Link className="link" to="/planner">Create one</Link> first.</p>}
      </Modal>
      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel booking"
        footer={<><button className="btn btn-outline" onClick={() => setCancelOpen(false)}>Keep booking</button><button className="btn btn-danger" style={{ background: 'var(--red)', color: '#fff' }} disabled={busy} onClick={doCancel}>{busy ? <Spinner /> : 'Confirm cancellation'}</button></>}>
        {preview && (
          <>
            <div className="sum-line"><span>Amount paid</span><span>{inr(b.amount)}</span></div>
            <div className="sum-line"><span>Cancellation charges</span><span className="red">−{inr(preview.fee)}</span></div>
            <div className="sum-total"><span>Refund</span><span className="green">{inr(preview.refund)}</span></div>
            <div className="tiny muted mt">{preview.note}</div>
            <div className="label mt" style={{ marginBottom: 8, marginTop: 18 }}>Refund to</div>
            <label className={`saved-card ${to === 'wallet' ? 'active' : ''}`}><input type="radio" checked={to === 'wallet'} onChange={() => setTo('wallet')} /><span className="grow"><b>PlanDestination Wallet</b><div className="tiny muted">Instant · use on your next booking</div></span><span className="badge badge-green">Instant</span></label>
            <label className={`saved-card mt ${to === 'source' ? 'active' : ''}`} style={{ marginTop: 8 }}><input type="radio" checked={to === 'source'} onChange={() => setTo('source')} /><span className="grow"><b>Original payment method</b><div className="tiny muted">{b.payment?.label} · 5–7 working days</div></span></label>
            <div className="field mt"><label>Reason</label><select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{['Change of plans', 'Found a better price', 'Booked by mistake', 'Medical emergency', 'Other'].map((r) => <option key={r}>{r}</option>)}</select></div>
          </>
        )}
      </Modal>
    </div>
  );
}
