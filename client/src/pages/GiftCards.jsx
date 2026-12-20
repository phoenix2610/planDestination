import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gift, Mail, Wallet, Infinity as Inf } from 'lucide-react';
import { Hero, Field, Counter } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';
import { useToast } from '../context/ToastContext.jsx';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function GiftCards() {
  useTitle('Gift Cards');
  const nav = useNavigate();
  const toast = useToast();
  const { data } = useApi('/giftcards/designs');
  const [design, setDesign] = useState('wanderlust');
  const [amount, setAmount] = useState(5000);
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState({ recipientName: '', recipientEmail: '', message: 'Wishing you wonderful travels!' });
  const d = (data || []).find((x) => x.key === design);
  const buy = () => {
    if (form.recipientName.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(form.recipientEmail)) return toast.error('Enter recipient name and a valid email');
    if (amount < 500 || amount > 50000) return toast.error('Choose a value between ₹500 and ₹50,000');
    startCheckout(nav, { type: 'giftcard', ref: { design, amount, qty, ...form } });
  };
  return (
    <>
      <Hero title={<>The gift of <em>elsewhere</em>.</>} sub="Redeemable on flights, hotels, holidays and everything else on PlanDestination." image={hero('gift')} small />
      <div className="container section">
        <div className="layout-r">
          <div className="card card-pad col gap-lg">
            <div><div className="label mb" style={{ marginBottom: 10 }}>1. Pick a design</div>
              <div className="design-pick">{(data || []).map((x) => <button key={x.key} className={design === x.key ? 'active' : ''} style={{ background: x.gradient }} onClick={() => setDesign(x.key)}>{x.name}</button>)}</div>
            </div>
            <div><div className="label" style={{ marginBottom: 10 }}>2. Choose value</div>
              <div className="row wrap gap-sm">{[1000, 2500, 5000, 10000, 25000].map((v) => <button key={v} className={`chip ${amount === v ? 'active' : ''}`} onClick={() => setAmount(v)}>{inr(v)}</button>)}
                <input className="input" type="number" style={{ width: 150 }} value={amount} min={500} max={50000} onChange={(e) => setAmount(+e.target.value)} aria-label="Custom amount" /></div>
              <div className="pax-row" style={{ padding: '14px 0 0', borderBottom: 0 }}><span className="small bold">Quantity</span><Counter value={qty} min={1} max={10} onChange={setQty} /></div>
            </div>
            <div><div className="label" style={{ marginBottom: 10 }}>3. Recipient details</div>
              <div className="form-grid">
                <Field label="Name"><input className="input" value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} /></Field>
                <Field label="Email"><input className="input" type="email" value={form.recipientEmail} onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })} /></Field>
              </div>
              <div className="mt"><Field label="Message"><textarea className="input" maxLength={200} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field></div>
            </div>
          </div>
          <aside className="sticky col">
            <div className="gift-art" style={{ background: d?.gradient }}>
              <div className="row-between" style={{ position: 'relative', zIndex: 1 }}><b className="serif" style={{ fontSize: 20 }}>PlanDestination</b><Gift /></div>
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div className="small" style={{ opacity: .85 }}>{form.message}</div>
                <div className="row-between mt"><span className="bold">For {form.recipientName || 'someone special'}</span><span className="price" style={{ color: '#fff' }}>{inr(amount)}</span></div>
              </div>
            </div>
            <div className="card summary">
              <div className="sum-line"><span>{d?.name} × {qty}</span><span>{inr(amount * qty)}</span></div>
              <div className="sum-total"><span>Total</span><span>{inr(amount * qty)}</span></div>
              <button className="btn btn-primary btn-block btn-lg mt" onClick={buy}>Buy gift card</button>
            </div>
          </aside>
        </div>
        <div className="why mt-lg">
          {[[Mail, 'Instant email delivery', 'Code and PIN delivered right after payment.'], [Wallet, 'Redeem to wallet', 'Recipient adds value to their wallet in one step.'], [Inf, 'Use on anything', 'Valid on every product on PlanDestination.'], [Gift, '12-month validity', 'Plenty of time to plan the perfect trip.']].map(([I, t, x]) => <div className="card" key={t}><div className="ico"><I size={22} /></div><h3>{t}</h3><p className="small muted mb-0">{x}</p></div>)}
        </div>
      </div>
    </>
  );
}
