import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { CreditCard, Smartphone, Landmark, Wallet, CalendarClock, Clock3, Lock, ShieldCheck, X, CheckCircle2, XCircle, MessageSquare, QrCode, BadgeCheck, Timer, ArrowLeft, Info } from 'lucide-react';
import { api } from '../lib/api.js';
import { inrBase as inr } from '../lib/format.js';
import { useTitle } from '../lib/hooks.js';
import { Spinner } from '../components/UI.jsx';
import Qr from '../components/Qr.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const brandOf = (n) => {
  const s = n.replace(/\D/g, '');
  if (/^3[47]/.test(s)) return 'amex';
  if (/^(5[1-5]|2[2-7])/.test(s)) return 'mastercard';
  if (/^4/.test(s)) return 'visa';
  if (/^(60|65|81|82|508)/.test(s)) return 'rupay';
  if (/^3(0[0-5]|[68])/.test(s)) return 'diners';
  return 'unknown';
};
const luhn = (n) => {
  const s = n.replace(/\D/g, '');
  if (s.length < 12) return false;
  let sum = 0;
  let d = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let x = +s[i];
    if (d) { x *= 2; if (x > 9) x -= 9; }
    sum += x;
    d = !d;
  }
  return sum % 10 === 0;
};
const fmtCard = (v, brand) => {
  const s = v.replace(/\D/g, '').slice(0, brand === 'amex' ? 15 : 19);
  if (brand === 'amex') return [s.slice(0, 4), s.slice(4, 10), s.slice(10)].filter(Boolean).join(' ');
  return s.replace(/(.{4})/g, '$1 ').trim();
};

const METHODS = [
  ['card', CreditCard, 'Cards', 'Credit, debit & corporate'],
  ['upi', Smartphone, 'UPI', 'Any UPI app or QR'],
  ['netbanking', Landmark, 'Net Banking', '50+ banks'],
  ['wallet', Wallet, 'PlanDestination Wallet', 'Instant, no OTP'],
  ['emi', CalendarClock, 'EMI', 'Card EMI 3–12 months'],
  ['paylater', Clock3, 'Pay Later', 'Pay in 15 days']
];
const UPI_APPS = [['PhonePe', '#5f259f'], ['GPay', '#1a73e8'], ['Paytm', '#00baf2'], ['BHIM', '#f47b20']];
const BANK_COLORS = ['#2d5aa8', '#004c8f', '#b02a30', '#97144d', '#ed1c24', '#0f4c81', '#a20a3a', '#f15a22', '#9c1d26', '#8b1d41', '#0075be', '#e0262a'];

function Countdown({ to, onEnd }) {
  const [left, setLeft] = useState(() => Math.max(0, Date.parse(to) - Date.now()));
  useEffect(() => {
    const t = setInterval(() => {
      const l = Math.max(0, Date.parse(to) - Date.now());
      setLeft(l);
      if (l === 0) { clearInterval(t); onEnd?.(); }
    }, 1000);
    return () => clearInterval(t);
  }, [to]);
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  return <span className={`pp-timer ${left < 120000 ? 'low' : ''}`}><Timer size={14} /> {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}</span>;
}

function CardForm({ intent, emi, onSubmit, busy }) {
  const [useSaved, setUseSaved] = useState(intent.savedCards[0]?.id || null);
  const [num, setNum] = useState('');
  const [name, setName] = useState('');
  const [exp, setExp] = useState('');
  const [cvv, setCvv] = useState('');
  const [save, setSave] = useState(true);
  const [flip, setFlip] = useState(false);
  const [tenure, setTenure] = useState(3);
  const brand = brandOf(num);
  const digits = num.replace(/\D/g, '');
  const valid = luhn(num) && name.trim().length > 1 && /^(0[1-9]|1[0-2])\/\d{2}$/.test(exp) && (brand === 'amex' ? cvv.length === 4 : cvv.length === 3);
  const saved = intent.savedCards.find((c) => c.id === useSaved);
  const rate = 0.14;
  const plans = [3, 6, 9, 12].map((t) => ({ t, m: Math.ceil(intent.amount * (1 + rate * t / 12) / t), interest: Math.ceil(intent.amount * rate * t / 12) }));
  const submit = (e) => {
    e.preventDefault();
    if (saved) onSubmit({ savedCardId: saved.id, cvv, tenure });
    else onSubmit({ number: digits, name, expiry: exp, cvv, save, tenure });
  };
  return (
    <form onSubmit={submit}>
      {intent.savedCards.length > 0 && (
        <div className="col mb" style={{ gap: 8 }}>
          <div className="label">Saved cards</div>
          {intent.savedCards.map((c) => (
            <label key={c.id} className={`saved-card ${useSaved === c.id ? 'active' : ''}`}>
              <input type="radio" checked={useSaved === c.id} onChange={() => { setUseSaved(c.id); setCvv(''); }} />
              <span className="brand-tag">{c.brand}</span>
              <span className="grow"><b>•••• {c.last4}</b><div className="tiny muted">{c.name} · Exp {c.expiry}</div></span>
              {useSaved === c.id && <input className="input" style={{ width: 90 }} placeholder="CVV" inputMode="numeric" maxLength={4} value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))} autoFocus />}
            </label>
          ))}
          <label className={`saved-card ${!useSaved ? 'active' : ''}`}><input type="radio" checked={!useSaved} onChange={() => { setUseSaved(null); setCvv(''); }} /> <b className="small">Use a new card</b></label>
        </div>
      )}
      {!saved && (
        <>
          <div className={`cc cc-${brand}`}>
            {!flip ? (
              <>
                <div className="row-between"><span className="chip-ic" /><span className="brand-n">{brand === 'unknown' ? 'Card' : brand}</span></div>
                <div className="num">{(fmtCard(num, brand) || '•••• •••• •••• ••••').padEnd(19, ' ')}</div>
                <div className="row-between small"><span style={{ textTransform: 'uppercase', letterSpacing: '.06em' }}>{name || 'Card holder'}</span><span>{exp || 'MM/YY'}</span></div>
              </>
            ) : (
              <>
                <div style={{ height: 38, background: '#111', margin: '0 -22px' }} />
                <div className="row" style={{ justifyContent: 'flex-end' }}><span style={{ background: '#fff', color: '#111', padding: '6px 12px', borderRadius: 4, fontFamily: 'monospace', fontWeight: 700 }}>{cvv.replace(/./g, '•') || 'CVV'}</span></div>
                <div className="tiny" style={{ opacity: .7 }}>Secured by PlanPay · 3-D Secure</div>
              </>
            )}
          </div>
          <div className="col" style={{ gap: 12 }}>
            <div className="field"><label>Card number</label><input className={`input ${digits.length >= 15 && !luhn(num) ? 'error' : ''}`} inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456" value={fmtCard(num, brand)} onChange={(e) => setNum(e.target.value)} onFocus={() => setFlip(false)} />
              {digits.length >= 15 && !luhn(num) && <span className="tiny red">Card number looks invalid</span>}</div>
            <div className="field"><label>Name on card</label><input className="input" autoComplete="cc-name" value={name} onChange={(e) => setName(e.target.value)} onFocus={() => setFlip(false)} /></div>
            <div className="grid g2" style={{ gap: 12 }}>
              <div className="field"><label>Expiry</label><input className="input" placeholder="MM/YY" inputMode="numeric" autoComplete="cc-exp" value={exp} onChange={(e) => { let v = e.target.value.replace(/\D/g, '').slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); setExp(v); }} onFocus={() => setFlip(false)} /></div>
              <div className="field"><label>CVV</label><input className="input" type="password" inputMode="numeric" autoComplete="cc-csc" maxLength={brand === 'amex' ? 4 : 3} value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))} onFocus={() => setFlip(true)} onBlur={() => setFlip(false)} /></div>
            </div>
            <label className="check small"><input type="checkbox" checked={save} onChange={() => setSave(!save)} /> Save card securely for faster checkout (tokenised, CVV never stored)</label>
          </div>
        </>
      )}
      {emi && (
        <div className="mt">
          <div className="label" style={{ marginBottom: 8 }}>Choose EMI tenure · 14% p.a.</div>
          <div className="col" style={{ gap: 8 }}>
            {plans.map((p) => (
              <label key={p.t} className={`saved-card ${tenure === p.t ? 'active' : ''}`}>
                <input type="radio" checked={tenure === p.t} onChange={() => setTenure(p.t)} />
                <span className="grow"><b>{inr(p.m)}</b> <span className="small muted">× {p.t} months</span></span>
                <span className="tiny muted">Interest {inr(p.interest)}</span>
              </label>
            ))}
          </div>
          {intent.amount < 3000 && <div className="alert alert-warn small mt">EMI is available on amounts above ₹3,000.</div>}
        </div>
      )}
      <button className="btn btn-primary btn-block btn-lg mt" disabled={busy || (saved ? cvv.length < 3 : !valid) || (emi && intent.amount < 3000)}>
        {busy ? <Spinner /> : <><Lock size={16} /> Pay {inr(intent.amount)}</>}
      </button>
      <div className="alert alert-info small mt"><Info size={16} style={{ flexShrink: 0 }} /><span>Test cards: <b>4111 1111 1111 1111</b> (success), <b>5555 5555 5555 4444</b> (Mastercard), <b>4000 0000 0000 0002</b> (declined), <b>4000 0000 0000 9995</b> (insufficient funds). Any future expiry & CVV.</span></div>
    </form>
  );
}

function UpiPane({ intent, onSubmit, busy }) {
  const [vpa, setVpa] = useState('');
  const ok = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(vpa);
  return (
    <div>
      <div className="label" style={{ marginBottom: 10 }}>Pay with a UPI app</div>
      <div className="upi-apps">
        {UPI_APPS.map(([n, c]) => <button key={n} type="button" disabled={busy} onClick={() => onSubmit({ app: n })}><span className="ic" style={{ background: c }}>{n[0]}</span>{n}</button>)}
      </div>
      <div className="row mt-lg" style={{ alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
        <div className="grow" style={{ minWidth: 220 }}>
          <div className="label" style={{ marginBottom: 8 }}>Or enter UPI ID</div>
          <form onSubmit={(e) => { e.preventDefault(); onSubmit({ vpa }); }}>
            <input className="input" placeholder="yourname@okbank" value={vpa} onChange={(e) => setVpa(e.target.value.trim())} />
            {vpa && !ok && <div className="tiny red mt" style={{ marginTop: 4 }}>Enter a valid UPI ID</div>}
            <button className="btn btn-primary btn-block mt" disabled={!ok || busy}>{busy ? <Spinner /> : 'Verify & Pay'}</button>
          </form>
          <div className="tiny muted mt">Tip: an ID starting with “fail” simulates a declined request.</div>
        </div>
        <div className="center">
          <Qr seed={intent.id} />
          <div className="tiny muted mt row gap-sm" style={{ justifyContent: 'center' }}><QrCode size={13} /> Scan with any UPI app</div>
          <button type="button" className="link tiny" onClick={() => onSubmit({ app: 'QR' })}>I’ve scanned the code</button>
        </div>
      </div>
    </div>
  );
}

function BankPane({ intent, onSubmit, busy }) {
  const [bank, setBank] = useState('');
  return (
    <div>
      <div className="label" style={{ marginBottom: 10 }}>Popular banks</div>
      <div className="bank-grid">
        {intent.banks.slice(0, 6).map((b, i) => (
          <button key={b.code} type="button" className={bank === b.code ? 'active' : ''} onClick={() => setBank(b.code)}>
            <span className="bi" style={{ background: BANK_COLORS[i] }}>{b.code.slice(0, 2)}</span>{b.name.replace(' Bank', '')}
          </button>
        ))}
      </div>
      <div className="field mt"><label>All banks</label>
        <select className="input" value={bank} onChange={(e) => setBank(e.target.value)}><option value="">Select your bank</option>{intent.banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}</select>
      </div>
      <button className="btn btn-primary btn-block btn-lg mt" disabled={!bank || busy} onClick={() => onSubmit({ bank })}>{busy ? <Spinner /> : <><Lock size={16} /> Pay {inr(intent.amount)}</>}</button>
    </div>
  );
}

function WalletPane({ intent, onSubmit, busy }) {
  const enough = intent.walletBalance >= intent.amount;
  const blocked = ['wallet', 'giftcard'].includes(intent.booking.type);
  return (
    <div>
      <div className="wallet-card">
        <div className="small" style={{ opacity: .8 }}>PlanDestination Wallet balance</div>
        <div className="price" style={{ fontSize: 34, color: '#fff' }}>{inr(intent.walletBalance)}</div>
        <div className="tiny" style={{ opacity: .7 }}>Includes refunds, cashback & gift cards</div>
      </div>
      {blocked ? <div className="alert alert-warn mt small">Wallet balance can’t be used to top up the wallet or buy gift cards.</div> :
        !enough ? <div className="alert alert-warn mt small">Insufficient balance. You need {inr(intent.amount - intent.walletBalance)} more. <Link to="/wallet" className="link">Add money</Link></div> :
          <div className="alert alert-success mt small"><CheckCircle2 size={16} /> Balance after payment: {inr(intent.walletBalance - intent.amount)}</div>}
      <button className="btn btn-primary btn-block btn-lg mt" disabled={!enough || blocked || busy} onClick={() => onSubmit({})}>{busy ? <Spinner /> : `Pay ${inr(intent.amount)} from wallet`}</button>
    </div>
  );
}

function PayLaterPane({ intent, onSubmit, busy }) {
  const [p, setP] = useState(intent.paylater[0].code);
  return (
    <div className="col">
      {intent.paylater.map((x) => (
        <label key={x.code} className={`saved-card ${p === x.code ? 'active' : ''}`}>
          <input type="radio" checked={p === x.code} onChange={() => setP(x.code)} />
          <span className="grow"><b>{x.name}</b><div className="tiny muted">Available limit {inr(x.limit)} · Pay in 15 days, interest free</div></span>
          {intent.amount > x.limit && <span className="badge badge-red">Over limit</span>}
        </label>
      ))}
      <button className="btn btn-primary btn-block btn-lg" disabled={busy} onClick={() => onSubmit({ provider: p })}>{busy ? <Spinner /> : `Continue with ${intent.paylater.find((x) => x.code === p).name}`}</button>
    </div>
  );
}

function OtpPane({ intent, challenge, onConfirm, onResend, onBack, busy }) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [wait, setWait] = useState(30);
  const refs = useRef([]);
  useEffect(() => { refs.current[0]?.focus(); }, [challenge?.devOtp]);
  useEffect(() => {
    setWait(30);
    const t = setInterval(() => setWait((w) => (w > 0 ? w - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [challenge?.devOtp]);
  const set = (i, v) => {
    const d = v.replace(/\D/g, '');
    if (d.length > 1) {
      const arr = d.slice(0, 6).split('');
      setOtp([...arr, ...Array(6 - arr.length).fill('')]);
      refs.current[Math.min(5, arr.length)]?.focus();
      return;
    }
    const n = [...otp];
    n[i] = d;
    setOtp(n);
    if (d && i < 5) refs.current[i + 1]?.focus();
  };
  const code = otp.join('');
  return (
    <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 16 }}>
      <div className="row" style={{ alignSelf: 'stretch' }}><button className="link small row gap-sm" onClick={onBack}><ArrowLeft size={14} /> Change method</button></div>
      <span className="success-burst" style={{ background: 'var(--blue-soft)', color: 'var(--blue)', animation: 'none', width: 64, height: 64 }}><ShieldCheck size={30} /></span>
      <div><h3 className="mb-0">{challenge?.bank || 'Bank'} verification</h3><div className="small muted">Enter the 6-digit OTP sent to {challenge?.channel || 'your registered mobile'}</div><div className="small muted">{intent.methodLabel} · <b>{inr(intent.amount)}</b></div></div>
      {challenge?.devOtp && (
        <div className="sms" style={{ alignSelf: 'stretch', textAlign: 'left' }}>
          <MessageSquare size={18} color="#4ade80" style={{ flexShrink: 0 }} />
          <div><b>PLANPY</b> · now<br />{challenge.devOtp} is your OTP to pay {inr(intent.amount)} to PlanDestination. Valid for 10 minutes. Do not share it with anyone.</div>
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); onConfirm(code); }} className="col" style={{ alignItems: 'center', gap: 16 }}>
        <div className="otp-boxes">
          {otp.map((d, i) => (
            <input key={i} ref={(el) => (refs.current[i] = el)} value={d} inputMode="numeric" maxLength={6} aria-label={`OTP digit ${i + 1}`}
              onChange={(e) => set(i, e.target.value)} onKeyDown={(e) => { if (e.key === 'Backspace' && !otp[i] && i > 0) refs.current[i - 1]?.focus(); }} />
          ))}
        </div>
        <button className="btn btn-primary btn-lg" style={{ minWidth: 240 }} disabled={code.length !== 6 || busy}>{busy ? <Spinner /> : 'Verify & Pay'}</button>
      </form>
      <div className="small muted">{wait > 0 ? `Resend OTP in ${wait}s` : <button className="link" onClick={onResend}>Resend OTP</button>}</div>
    </div>
  );
}

export default function Payment() {
  useTitle('PlanPay Secure Checkout');
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { refresh } = useAuth();
  const [intent, setIntent] = useState(null);
  const [err, setErr] = useState('');
  const [method, setMethod] = useState('card');
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [redirect, setRedirect] = useState(5);

  const load = () => api(`/pay/intents/${id}`).then(setIntent).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);
  useEffect(() => {
    if (intent?.status !== 'awaiting_upi') return;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [intent?.status]);
  useEffect(() => {
    if (intent?.status !== 'succeeded') return;
    refresh();
    const t = setInterval(() => setRedirect((r) => r - 1), 1000);
    return () => clearInterval(t);
  }, [intent?.status]);
  const dest = intent && (intent.booking?.type === 'wallet' ? '/wallet' : `/booking/${intent.bookingId}`);
  useEffect(() => { if (redirect <= 0 && dest) nav(dest, { replace: true }); }, [redirect]);

  const submit = async (details) => {
    setBusy(true);
    try {
      const body = { method: method === 'emi' ? 'emi' : method };
      if (method === 'card' || method === 'emi') body.card = details;
      if (method === 'upi') body.upi = details;
      if (method === 'netbanking') body.bank = details.bank;
      if (method === 'paylater') body.provider = details.provider;
      const r = await api(`/pay/intents/${id}/method`, { method: 'POST', body });
      setIntent(r);
      setChallenge(r.challenge || null);
      if (r.challenge?.devOtp) toast.info(`OTP sent: ${r.challenge.devOtp}`, 8000);
    } catch (e) {
      toast.error(e.message);
    }
    setBusy(false);
  };
  const confirm = async (otp) => {
    setBusy(true);
    try { setIntent(await api(`/pay/intents/${id}/confirm`, { method: 'POST', body: { otp } })); } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const resend = async () => {
    try {
      const r = await api(`/pay/intents/${id}/resend`, { method: 'POST' });
      setChallenge({ ...challenge, ...r.challenge });
      toast.info(`New OTP: ${r.challenge.devOtp}`, 8000);
    } catch (e) { toast.error(e.message); }
  };
  const cancel = async () => {
    if (!confirm_('Cancel this payment? Your booking will not be confirmed.')) return;
    try { setIntent(await api(`/pay/intents/${id}/cancel`, { method: 'POST' })); } catch (e) { toast.error(e.message); }
  };
  const retry = async () => {
    try { const r = await api(`/pay/intents/${id}/retry`, { method: 'POST' }); nav(`/pay/${r.id}`, { replace: true }); setIntent(null); setChallenge(null); } catch (e) { toast.error(e.message); }
  };

  if (err) return <div className="pp-page"><div className="pp-shell" style={{ display: 'block', maxWidth: 520, padding: 32, textAlign: 'center' }}><XCircle size={40} color="var(--red)" /><h3 className="mt">{err}</h3><Link to="/trips" className="btn btn-dark mt">Go to My Trips</Link></div></div>;
  if (!intent) return <div className="pp-page" style={{ display: 'grid', placeItems: 'center' }}><Spinner /></div>;

  const st = intent.status;
  const b = intent.booking;
  let pane;
  if (st === 'succeeded') {
    pane = (
      <div className="pp-processing">
        <span className="success-burst"><CheckCircle2 size={44} /></span>
        <h2 className="mb-0">Payment successful</h2>
        <div className="muted">{inr(intent.amount)} paid via {intent.methodLabel}</div>
        <div className="kv" style={{ textAlign: 'left', marginTop: 10 }}>
          <div><small>Payment ID</small><b className="small">{intent.paymentId}</b></div>
          <div><small>Booking ref</small><b className="small">{b.ref}</b></div>
        </div>
        <button className="btn btn-primary mt" onClick={() => nav(dest, { replace: true })}>{b.type === 'wallet' ? 'Go to wallet' : 'View booking'} ({Math.max(0, redirect)})</button>
      </div>
    );
  } else if (st === 'awaiting_upi') {
    pane = (
      <div className="pp-processing">
        <div className="ring" />
        <h3 className="mb-0">Waiting for you to approve</h3>
        <div className="muted small">Open your UPI app and approve the collect request of <b>{inr(intent.amount)}</b> from <b>planpay@pdbank</b>.</div>
        <span className="badge badge-blue pulse">{intent.methodLabel}</span>
        <div className="tiny muted">Do not refresh or close this page</div>
      </div>
    );
  } else if (st === 'requires_otp') {
    pane = <OtpPane intent={intent} challenge={challenge} onConfirm={confirm} onResend={resend} onBack={() => { setIntent({ ...intent, status: 'requires_payment_method' }); setChallenge(null); }} busy={busy} />;
  } else if (st === 'canceled' || st === 'expired') {
    pane = (
      <div className="pp-processing">
        <XCircle size={48} color="var(--red)" />
        <h3 className="mb-0">{st === 'expired' ? 'Session expired' : 'Payment cancelled'}</h3>
        <div className="muted small">{intent.error || 'No money has been deducted.'}</div>
        <div className="row"><button className="btn btn-primary" onClick={retry}>Try again</button><Link to="/trips" className="btn btn-outline">My Trips</Link></div>
      </div>
    );
  } else {
    const P = { card: CardForm, emi: CardForm, upi: UpiPane, netbanking: BankPane, wallet: WalletPane, paylater: PayLaterPane }[method];
    pane = (
      <>
        {st === 'failed' && <div className="alert alert-error mb small"><XCircle size={16} style={{ flexShrink: 0 }} /><span><b>Payment failed:</b> {intent.error}. Please try again or use another method. No money was deducted.</span></div>}
        <h3>{METHODS.find((m) => m[0] === method)[2]}</h3>
        <P key={method} intent={intent} emi={method === 'emi'} onSubmit={submit} busy={busy} />
      </>
    );
  }
  const showMethods = ['requires_payment_method', 'failed'].includes(st);

  return (
    <div className="pp-page">
      <div className="pp-top">
        <div className="pp-brand"><span className="m"><ShieldCheck size={18} color="#fff" /></span><span>PlanPay<small>Secure checkout · {intent.merchant.name}</small></span></div>
        <div className="row">
          {!['succeeded', 'canceled', 'expired'].includes(st) && <Countdown to={intent.expiresAt} onEnd={load} />}
          {!['succeeded', 'canceled', 'expired'].includes(st) && <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,.1)', color: '#fff' }} onClick={cancel}><X size={14} /> Cancel</button>}
        </div>
      </div>
      <div className="pp-shell">
        <div className="pp-main" style={!showMethods ? { gridTemplateColumns: '1fr' } : undefined}>
          {showMethods && (
            <div className="pp-methods" role="tablist">
              {METHODS.map(([k, I, l, s]) => (
                <button key={k} className={method === k ? 'active' : ''} onClick={() => setMethod(k)} role="tab" aria-selected={method === k}>
                  <I size={19} /><span>{l}<small>{s}</small></span>
                </button>
              ))}
            </div>
          )}
          <div className="pp-pane">{pane}</div>
        </div>
        <aside className="pp-side">
          <div>
            <div className="tiny" style={{ textTransform: 'uppercase', letterSpacing: '.1em', color: '#9fb0d8', fontWeight: 700 }}>Amount payable</div>
            <div className="amt">{inr(intent.amount)}</div>
          </div>
          <div>
            <b style={{ color: '#fff' }}>{b.title}</b>
            <div className="small" style={{ color: '#9fb0d8' }}>{b.subtitle}</div>
            <div className="tiny mt" style={{ color: '#9fb0d8' }}>Ref {b.ref}</div>
          </div>
          <div>
            {b.lines.map((l) => <div key={l.label} className="sum-line"><span>{l.label}</span><span>{inr(l.amount)}</span></div>)}
            {b.coupon && <div className="sum-line"><span>Coupon {b.coupon.code}</span><span style={{ color: '#4ade80' }}>−{inr(b.coupon.discount)}</span></div>}
            {b.walletUsed > 0 && <div className="sum-line"><span>Wallet balance applied</span><span style={{ color: '#4ade80' }}>−{inr(b.walletUsed)}</span></div>}
            <div className="sum-total"><span>Total</span><span>{inr(intent.amount)}</span></div>
          </div>
          <div style={{ marginTop: 'auto' }} className="col">
            <span className="row gap-sm small"><Lock size={14} color="#4ade80" /> 256-bit TLS encryption</span>
            <span className="row gap-sm small"><BadgeCheck size={14} color="#4ade80" /> PCI DSS compliant vault</span>
            <span className="row gap-sm small"><ShieldCheck size={14} color="#4ade80" /> 3-D Secure 2.0 authentication</span>
          </div>
        </aside>
      </div>
      <div className="secure-row">
        <span><Lock size={12} /> Secured by PlanPay</span><span>VISA</span><span>Mastercard</span><span>RuPay</span><span>AMEX</span><span>UPI</span><span>Intent {intent.id.slice(0, 14)}…</span>
      </div>
    </div>
  );
}

const confirm_ = (m) => window.confirm(m);
