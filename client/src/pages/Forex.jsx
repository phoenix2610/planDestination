import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Banknote, Truck, Lock, ArrowRightLeft } from 'lucide-react';
import { Hero, Field, Skeleton } from '../components/UI.jsx';
import { useApi, useTitle, useDebounce } from '../lib/hooks.js';
import { inr, addDays, today } from '../lib/format.js';
import { startCheckout } from '../lib/checkout.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function Forex() {
  useTitle('Forex');
  const nav = useNavigate();
  const rates = useApi('/forex');
  const [currency, setCurrency] = useState('USD');
  const [amount, setAmount] = useState(1000);
  const [product, setProduct] = useState('card');
  const [address, setAddress] = useState('');
  const [date, setDate] = useState(addDays(today(), 3));
  const dAmt = useDebounce(amount, 300);
  const quote = useApi('/forex/quote', { currency, amount: dAmt, product });
  const q = quote.data;
  return (
    <>
      <Hero title={<>Foreign exchange, <em>refined</em>.</>} sub="Multi-currency cards and currency notes delivered to your doorstep." image={hero('forex')} />
      <div className="container pull-up">
        <div className="layout-r">
          <div className="card card-pad">
            <div className="tabs" style={{ marginTop: -6 }}>
              <button className={product === 'card' ? 'active' : ''} onClick={() => setProduct('card')}><CreditCard size={15} /> Forex Card</button>
              <button className={product === 'cash' ? 'active' : ''} onClick={() => setProduct('cash')}><Banknote size={15} /> Currency Notes</button>
            </div>
            <div className="form-grid">
              <Field label="Currency"><select className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>{(rates.data || []).map((c) => <option key={c.code} value={c.code}>{c.flag} {c.code} – {c.name}</option>)}</select></Field>
              <Field label={`Amount in ${currency}`}><input className="input" type="number" min={1} max={250000} value={amount} onChange={(e) => setAmount(Math.max(0, +e.target.value))} /></Field>
              <Field label="Delivery date"><input className="input" type="date" min={addDays(today(), 1)} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            </div>
            <div className="mt"><Field label="Delivery address"><textarea className="input" style={{ minHeight: 80 }} placeholder="House no, street, city, PIN" value={address} onChange={(e) => setAddress(e.target.value)} /></Field></div>
            <div className="alert alert-info mt small"><Lock size={16} /> As per RBI guidelines, a valid passport, visa and return ticket are required at delivery.</div>
          </div>
          <div className="card summary">
            <h3 className="row gap-sm"><ArrowRightLeft size={18} /> Your quote</h3>
            {q ? (
              <>
                <div className="sum-line"><span>Rate</span><span>1 {q.currency.code} = ₹{q.rate}</span></div>
                <div className="sum-line"><span>{q.amount.toLocaleString('en-IN')} {q.currency.code}</span><span>{inr(q.inr)}</span></div>
                <div className="sum-line"><span>{product === 'card' ? 'Card issuance' : 'Delivery'}</span><span>{inr(q.fee)}</span></div>
                <div className="sum-line"><span>GST on conversion</span><span>{inr(q.gst)}</span></div>
                <div className="sum-total"><span>You pay</span><span>{inr(q.total)}</span></div>
              </>
            ) : <Skeleton h={120} />}
            <button className="btn btn-primary btn-block btn-lg mt" disabled={!amount || address.trim().length < 10} onClick={() => startCheckout(nav, { type: 'forex', ref: { currency, amount, product, address, date } })}>Place order</button>
            {address.trim().length < 10 && <div className="tiny muted center mt">Enter a delivery address to continue</div>}
            <div className="row tiny muted mt" style={{ justifyContent: 'center' }}><Truck size={13} /> Free delivery in 24 metro cities</div>
          </div>
        </div>
        <div className="card mt-lg">
          <div className="card-pad"><h3 className="mb-0">Today’s rates</h3><div className="tiny muted">Indicative selling rates (INR)</div></div>
          <div className="table-wrap">
            <table className="table rate-table">
              <thead><tr><th>Currency</th><th>Code</th><th>Forex card</th><th>Cash</th></tr></thead>
              <tbody>{(rates.data || []).map((c) => <tr key={c.code}><td>{c.flag} {c.name}</td><td><b>{c.code}</b></td><td>₹{(c.rate * 1.004).toFixed(3)}</td><td>₹{(c.rate * 1.012).toFixed(3)}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
