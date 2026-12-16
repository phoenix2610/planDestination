import { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Armchair, ShieldCheck, Tag, UserPlus, Check, X, Lock, Info, ChevronRight, Wallet } from 'lucide-react';
import { Skeleton, ErrorBox, Modal, Field, Spinner, Empty } from '../components/UI.jsx';
import { PlaneSeatMap } from '../components/SeatMaps.jsx';
import { api } from '../lib/api.js';
import { readCheckout } from '../lib/checkout.js';
import { inr, inrBase, TYPE_LABEL, getCurrency } from '../lib/format.js';
import { useTitle } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { moduleOf } from '../lib/modules.js';

function Steps({ at }) {
  const s = ['Review', 'Travellers', 'Payment'];
  return (
    <div className="steps">
      {s.map((l, i) => (
        <span key={l} className="row gap-sm">
          {i > 0 && <span className="sep" />}
          <span className={`s ${i < at ? 'done' : i === at ? 'on' : ''}`}><span className="n">{i < at ? <Check size={13} /> : i + 1}</span>{l}</span>
        </span>
      ))}
    </div>
  );
}

function ItemSummary({ q }) {
  const d = q.details;
  const m = moduleOf(q.type);
  if (q.type === 'flight') {
    return (
      <div className="col">
        {d.legs.map((l, i) => (
          <div key={l.id} className="traveller-box">
            <div className="row-between wrap"><span className="badge badge-blue">{i ? 'Return' : 'Onward'} · {l.date}</span><span className="tiny muted">{l.fare.name} fare · {l.cabin}</span></div>
            <div className="row mt">
              <span className="al-logo" style={{ background: l.color }}>{l.flightNo.slice(0, 2)}</span>
              <div className="timeline grow">
                <div><div className="t">{l.depart}</div><div className="c">{l.fromCity}</div></div>
                <div className="mid">{l.durationText}<div className="bar">{l.stops > 0 && <i />}</div>{l.stops ? `${l.stops} stop` : 'Non-stop'}</div>
                <div className="right"><div className="t">{l.arrive}</div><div className="c">{l.toCity}</div></div>
              </div>
            </div>
            <div className="row wrap gap-sm mt"><span className="badge">{l.airline} {l.flightNo}</span><span className="badge">{l.fare.baggage}</span><span className="badge">{l.fare.cancel}</span></div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="row" style={{ alignItems: 'flex-start' }}>
      {d.image ? <img src={d.image} alt="" style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 2, flexShrink: 0 }} /> : <span className="trip-ico" style={{ background: m.bg, color: m.color }}><m.icon size={24} /></span>}
      <div className="grow">
        <span className="badge" style={{ background: m.bg, color: m.color }}>{TYPE_LABEL[q.type]}</span>
        <h3 style={{ margin: '6px 0 2px' }}>{q.title}</h3>
        <div className="small muted">{q.subtitle}</div>
        <div className="row wrap gap-sm mt">
          {q.type === 'hotel' || q.type === 'homestay' ? <><span className="badge">{d.room}</span><span className="badge">{d.plan}</span><span className="badge">{d.guests} guests</span>{d.freeCancel && <span className="badge badge-green">Free cancellation</span>}</> : null}
          {q.type === 'bus' && <><span className="badge">Seats {d.seats.join(', ')}</span><span className="badge">Board: {d.boarding.name} {d.boarding.time}</span></>}
          {q.type === 'train' && <><span className="badge">{d.cls}</span><span className={`badge ${d.status.startsWith('AVL') ? 'badge-green' : 'badge-amber'}`}>{d.status}</span></>}
          {q.type === 'cab' && <><span className="badge">{d.distance} km</span><span className="badge">Pickup {d.time}</span></>}
          {q.type === 'holiday' && <span className="badge">{d.adults} adults{d.children ? ` · ${d.children} children` : ''} · {d.tier}</span>}
        </div>
      </div>
    </div>
  );
}

export default function Checkout() {
  useTitle('Checkout');
  const loc = useLocation();
  const nav = useNavigate();
  const toast = useToast();
  const { user, refresh } = useAuth();
  const [item, setItem] = useState(loc.state?.item || readCheckout());
  const [q, setQ] = useState(null);
  const [err, setErr] = useState(null);
  const [travellers, setTravellers] = useState([]);
  const [contact, setContact] = useState({ email: user?.email || '', phone: user?.phone || '', gst: '' });
  const [offers, setOffers] = useState([]);
  const [code, setCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [couponErr, setCouponErr] = useState('');
  const [seatOpen, setSeatOpen] = useState(false);
  const [seatRows, setSeatRows] = useState(null);
  const [seatSel, setSeatSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const [agree, setAgree] = useState(true);
  const [useWallet, setUseWallet] = useState(false);

  useEffect(() => {
    if (!item) return;
    setErr(null);
    api('/quote', { method: 'POST', body: item }).then((r) => {
      setQ(r);
      setTravellers((t) => Array.from({ length: r.travellersRequired }, (_, i) => t[i] || (i === 0 ? { name: user?.name || '', age: 30, gender: user?.gender || 'Male' } : { name: '', age: '', gender: 'Male' })));
    }).catch(setErr);
  }, [JSON.stringify(item)]);
  useEffect(() => { api('/offers').then(setOffers).catch(() => {}); }, []);
  useEffect(() => {
    if (coupon && q) applyCoupon(coupon.code, true);
  }, [q?.subtotal]);

  const applicable = useMemo(() => offers.filter((o) => q && (o.applies === 'all' || o.applies === q.type) && !['wallet', 'giftcard'].includes(q.type)), [offers, q]);

  if (!item) return <div className="container section"><Empty icon={Info} title="Nothing to check out" text="Start by searching for a flight, hotel or experience." action={<Link to="/" className="btn btn-primary">Go home</Link>} /></div>;
  if (err) return <div className="container section narrow"><ErrorBox error={err} /><Link to="/" className="btn btn-outline mt">Back to search</Link></div>;
  if (!q) return <div className="container section"><Skeleton h={200} count={2} /></div>;

  async function applyCoupon(c, silent) {
    setCouponErr('');
    try {
      const r = await api('/coupons/apply', { method: 'POST', body: { item, code: c } });
      setCoupon(r);
      setCode(r.code);
      if (!silent) toast.success(`${r.code} applied · you save ${inr(r.discount)}`);
    } catch (e) {
      setCoupon(null);
      setCouponErr(e.message);
    }
  }
  const updateRef = (patch) => setItem({ ...item, ref: { ...item.ref, ...patch } });
  const setT = (i, k, v) => setTravellers(travellers.map((t, j) => (j === i ? { ...t, [k]: v } : t)));
  const openSeats = async () => {
    setSeatOpen(true);
    setSeatSel(item.ref.seats || []);
    if (!seatRows) setSeatRows(await api(`/flights/${item.ref.outId}/seats`));
  };
  const seatMax = q.type === 'flight' ? q.details.pax.adults + q.details.pax.children : 0;
  const toggleSeat = (s) => {
    if (seatSel.includes(s.id)) return setSeatSel(seatSel.filter((x) => x !== s.id));
    if (seatSel.length >= seatMax) return setSeatSel([...seatSel.slice(1), s.id]);
    setSeatSel([...seatSel, s.id]);
  };
  const seatCost = (seatRows || []).flatMap((r) => r.seats).filter((s) => seatSel.includes(s.id)).reduce((a, s) => a + s.price, 0);
  const discount = coupon?.discount || 0;
  const total = Math.max(0, q.subtotal - discount);
  const walletOk = user?.wallet > 0 && !['wallet', 'giftcard'].includes(q.type);
  const walletPart = useWallet && walletOk ? Math.min(user.wallet, total) : 0;
  const payNow = total - walletPart;

  const pay = async () => {
    for (let i = 0; i < travellers.length; i++) {
      if ((travellers[i].name || '').trim().length < 2) return toast.error(`Enter full name for traveller ${i + 1}`);
      if (travellers[i].age === '' || +travellers[i].age < 0) return toast.error(`Enter age for traveller ${i + 1}`);
    }
    if (!agree) return toast.error('Please accept the booking policies');
    setBusy(true);
    try {
      const r = await api('/bookings', { method: 'POST', body: { item, travellers, contact, coupon: coupon?.code, useWallet: walletPart > 0 } });
      if (r.intent.status === 'succeeded') {
        await refresh();
        nav(`/booking/${r.booking.id}`);
      }
      else nav(`/pay/${r.intent.id}`);
    } catch (e) {
      toast.error(e.message);
    }
    setBusy(false);
  };

  return (
    <div className="container" style={{ paddingTop: 24 }}>
      <div className="row-between wrap mb"><h1 style={{ fontSize: 28, margin: 0 }}>Review & book</h1><Steps at={1} /></div>
      <div className="layout-r">
        <div className="col gap-lg">
          <div className="card card-pad"><ItemSummary q={q} /></div>

          {q.type === 'flight' && (
            <div className="card card-pad">
              <h3>Add-ons</h3>
              <div className="grid g2">
                <button className="traveller-box row" style={{ background: 'var(--card)', textAlign: 'left' }} onClick={openSeats}>
                  <Armchair size={22} color="var(--blue)" />
                  <span className="grow"><b className="small">Select seats</b><div className="tiny muted">{item.ref.seats?.length ? `Selected ${item.ref.seats.join(', ')}` : 'Window, aisle & extra legroom'}</div></span>
                  <ChevronRight size={18} />
                </button>
                <label className="traveller-box row" style={{ cursor: 'pointer' }}>
                  <ShieldCheck size={22} color="var(--green)" />
                  <span className="grow"><b className="small">Trip secure · ₹199/traveller</b><div className="tiny muted">Medical, delay & baggage cover</div></span>
                  <input type="checkbox" checked={!!item.ref.insurance} onChange={(e) => updateRef({ insurance: e.target.checked })} style={{ width: 18, height: 18, accentColor: 'var(--brand)' }} />
                </label>
              </div>
            </div>
          )}

          {q.travellersRequired > 0 && (
            <div className="card card-pad">
              <div className="row-between mb"><h3 className="mb-0">Traveller details</h3><span className="tiny muted">Names must match government ID</span></div>
              {user?.travellers?.length > 0 && (
                <div className="saved-tv">
                  <span className="tiny muted bold" style={{ alignSelf: 'center' }}>SAVED:</span>
                  {user.travellers.map((st) => (
                    <button key={st.id} className="chip" onClick={() => {
                      const i = travellers.findIndex((t) => !t.name.trim());
                      const at = i === -1 ? travellers.length - 1 : i;
                      setTravellers(travellers.map((t, j) => (j === at ? { name: st.name, age: st.age, gender: st.gender } : t)));
                    }}><UserPlus size={13} /> {st.name}</button>
                  ))}
                </div>
              )}
              <div className="col">
                {travellers.map((t, i) => (
                  <div key={i} className="traveller-box">
                    <div className="small bold mb" style={{ marginBottom: 10 }}>Traveller {i + 1}{q.type === 'flight' && i >= q.details.pax.adults + q.details.pax.children ? ' · Infant' : q.type === 'flight' && i >= q.details.pax.adults ? ' · Child' : ''}</div>
                    <div className="form-grid">
                      <Field label="Full name"><input className="input" value={t.name} onChange={(e) => setT(i, 'name', e.target.value)} placeholder="As on ID" /></Field>
                      <Field label="Age"><input className="input" type="number" min={0} max={110} value={t.age} onChange={(e) => setT(i, 'age', e.target.value)} /></Field>
                      <Field label="Gender"><select className="input" value={t.gender} onChange={(e) => setT(i, 'gender', e.target.value)}><option>Male</option><option>Female</option><option>Other</option></select></Field>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card card-pad">
            <h3>Contact details</h3>
            <p className="small muted">Your ticket and updates will be sent here.</p>
            <div className="form-grid">
              <Field label="Email"><input className="input" type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /></Field>
              <Field label="Mobile"><input className="input" inputMode="numeric" maxLength={10} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value.replace(/\D/g, '') })} /></Field>
              <Field label="GSTIN (optional)"><input className="input" value={contact.gst} onChange={(e) => setContact({ ...contact, gst: e.target.value.toUpperCase() })} /></Field>
            </div>
          </div>

          <label className="check small"><input type="checkbox" checked={agree} onChange={() => setAgree(!agree)} /> I accept the <Link to="/terms" className="link">booking terms</Link>, cancellation policy and <Link to="/privacy" className="link">privacy policy</Link>.</label>
        </div>

        <aside className="sticky col">
          <div className="card summary">
            <h3>Fare summary</h3>
            {q.lines.map((l) => <div className="sum-line" key={l.label}><span>{l.label}</span><span>{inr(l.amount)}</span></div>)}
            {coupon && <div className="sum-line green"><span style={{ color: 'var(--green)' }}>Coupon {coupon.code}</span><span>−{inr(coupon.discount)}</span></div>}
            <div className="sum-total"><span>Total</span><span>{inr(total)}</span></div>
            {walletOk && (
              <label className={`saved-card mt ${useWallet ? 'active' : ''}`} style={{ marginTop: 12 }}>
                <input type="checkbox" checked={useWallet} onChange={() => setUseWallet(!useWallet)} style={{ accentColor: 'var(--brand)' }} />
                <Wallet size={18} color="var(--brand)" />
                <span className="grow small"><b>Use wallet balance</b><div className="tiny muted">Available {inrBase(user.wallet)}</div></span>
                {walletPart > 0 && <b className="small green">−{inr(walletPart)}</b>}
              </label>
            )}
            {walletPart > 0 && <div className="sum-line" style={{ marginTop: 8 }}><span>Pay now</span><b>{inr(payNow)}</b></div>}
            <button className="btn btn-primary btn-block btn-lg mt" disabled={busy} onClick={pay}>{busy ? <Spinner /> : <><Lock size={16} /> {payNow === 0 ? 'Confirm with wallet' : `Pay ${inr(payNow)}`}</>}</button>
            <div className="tiny muted center mt">{payNow === 0 ? 'Fully covered by your wallet balance' : 'You’ll be redirected to PlanPay secure checkout'}{getCurrency() !== 'INR' && ` · Charged in INR (${inrBase(payNow)})`}</div>
          </div>
          {applicable.length > 0 && (
            <div className="card summary">
              <h3 className="row gap-sm"><Tag size={18} /> Coupons & offers</h3>
              <div className="row">
                <input className="input" placeholder="Enter coupon code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
                <button className="btn btn-dark btn-sm" onClick={() => applyCoupon(code)} disabled={!code}>Apply</button>
              </div>
              {couponErr && <div className="tiny red mt">{couponErr}</div>}
              <div className="col mt" style={{ gap: 8 }}>
                {applicable.map((o) => (
                  <label key={o.code} className="traveller-box" style={{ padding: 12, cursor: 'pointer', borderColor: coupon?.code === o.code ? 'var(--brand)' : undefined }}>
                    <div className="row-between"><span className="code-pill" style={{ padding: '2px 8px', fontSize: 12 }}>{o.code}</span>
                      {coupon?.code === o.code ? <button className="link tiny" onClick={(e) => { e.preventDefault(); setCoupon(null); setCode(''); }}><X size={12} /> Remove</button> : <button className="link tiny" onClick={(e) => { e.preventDefault(); applyCoupon(o.code); }}>Apply</button>}
                    </div>
                    <div className="tiny muted mt" style={{ marginTop: 6 }}>{o.desc}</div>
                  </label>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <Modal open={seatOpen} onClose={() => setSeatOpen(false)} title={`Select up to ${seatMax} seat${seatMax > 1 ? 's' : ''}`}
        footer={<><span className="grow small">{seatSel.length ? <>Seats <b>{seatSel.join(', ')}</b> · {inr(seatCost)}</> : 'No seats selected — seats will be auto-assigned'}</span><button className="btn btn-primary" onClick={() => { updateRef({ seats: seatSel }); setSeatOpen(false); }}>Confirm seats</button></>}>
        {seatRows ? <PlaneSeatMap rows={seatRows} selected={seatSel} onToggle={toggleSeat} max={seatMax} /> : <div className="center"><Spinner dark /></div>}
      </Modal>
    </div>
  );
}
