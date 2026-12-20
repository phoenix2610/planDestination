import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Gift, Award, ArrowDownLeft, ArrowUpRight, Wallet as W } from 'lucide-react';
import { Modal, Field, Skeleton, Empty, Spinner } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inrBase as inr, fmtDateTime } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function Wallet() {
  useTitle('Wallet & Rewards');
  const { user, refresh } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const { data, loading, reload } = useApi('/me/wallet');
  const [modal, setModal] = useState(null);
  const [amount, setAmount] = useState(1000);
  const [gift, setGift] = useState({ code: '', pin: '' });
  const [pts, setPts] = useState(100);
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const topup = () => run(async () => {
    const r = await api('/bookings', { method: 'POST', body: { item: { type: 'wallet', ref: { amount } }, travellers: [], contact: { email: user.email, phone: user.phone || '9999999999' } } });
    nav(`/pay/${r.intent.id}`);
  });
  const redeemGift = () => run(async () => {
    const r = await api('/me/wallet/redeem-gift', { method: 'POST', body: gift });
    toast.success(`${inr(r.amount)} added to wallet`);
    setModal(null); setGift({ code: '', pin: '' }); reload(); refresh();
  });
  const redeemPts = () => run(async () => {
    await api('/me/wallet/redeem-points', { method: 'POST', body: { points: pts } });
    toast.success(`${pts} points converted to ${inr(pts / 4)}`);
    setModal(null); reload(); refresh();
  });
  return (
    <div className="container section">
      <h1 style={{ fontSize: 32 }}>Wallet & Rewards</h1>
      <div className="grid g3">
        <div className="wallet-card" style={{ gridColumn: 'span 2' }}>
          <div className="row-between"><span className="small" style={{ opacity: .8 }}>Available balance</span><W /></div>
          <div className="price" style={{ fontSize: 44, color: '#fff', margin: '10px 0' }}>{inr(data?.balance ?? user.wallet)}</div>
          <div className="row wrap">
            <button className="btn btn-primary btn-sm" onClick={() => setModal('topup')}><Plus size={15} /> Add money</button>
            <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }} onClick={() => setModal('gift')}><Gift size={15} /> Redeem gift card</button>
          </div>
        </div>
        <div className="card card-pad col">
          <div className="row-between"><span className="label">Reward points</span><Award color="var(--gold)" /></div>
          <div className="price" style={{ fontSize: 34 }}>{(data?.points ?? user.points).toLocaleString('en-IN')}</div>
          <div className="small muted">{data?.tier || user.tier} tier · 100 pts = ₹25</div>
          <button className="btn btn-outline btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setModal('points')} disabled={(data?.points ?? 0) < 100}>Convert to cash</button>
        </div>
      </div>
      <div className="card mt-lg">
        <div className="card-pad"><h3 className="mb-0">Transactions</h3></div>
        {loading ? <div className="card-pad"><Skeleton h={50} count={4} /></div> : data.transactions.length ? (
          <div className="table-wrap"><table className="table">
            <thead><tr><th></th><th>Description</th><th>Date</th><th className="right">Amount</th></tr></thead>
            <tbody>{data.transactions.map((t) => (
              <tr key={t.id}><td style={{ width: 40 }}>{t.type === 'credit' ? <ArrowDownLeft size={18} color="var(--green)" /> : <ArrowUpRight size={18} color="var(--red)" />}</td><td><b className="small">{t.note}</b></td><td className="small muted">{fmtDateTime(t.createdAt)}</td><td className={`right bold ${t.type === 'credit' ? 'green' : 'red'}`}>{t.type === 'credit' ? '+' : '−'}{inr(t.amount)}</td></tr>
            ))}</tbody>
          </table></div>
        ) : <Empty icon={W} title="No transactions yet" />}
      </div>

      <Modal open={modal === 'topup'} onClose={() => setModal(null)} title="Add money to wallet" footer={<button className="btn btn-primary" disabled={busy || amount < 100} onClick={topup}>{busy ? <Spinner /> : `Proceed to pay ${inr(amount)}`}</button>}>
        <div className="row wrap gap-sm mb">{[500, 1000, 2000, 5000, 10000].map((v) => <button key={v} className={`chip ${amount === v ? 'active' : ''}`} onClick={() => setAmount(v)}>{inr(v)}</button>)}</div>
        <Field label="Amount"><input className="input" type="number" min={100} max={100000} value={amount} onChange={(e) => setAmount(+e.target.value)} /></Field>
        <p className="tiny muted mt">Payments are processed via PlanPay. Wallet money never expires.</p>
      </Modal>
      <Modal open={modal === 'gift'} onClose={() => setModal(null)} title="Redeem gift card" footer={<button className="btn btn-primary" disabled={busy || !gift.code || !gift.pin} onClick={redeemGift}>{busy ? <Spinner /> : 'Redeem'}</button>}>
        <div className="col">
          <Field label="Gift card code"><input className="input" placeholder="GIFT-XXXX-XXXX-XXXX" value={gift.code} onChange={(e) => setGift({ ...gift, code: e.target.value.toUpperCase() })} /></Field>
          <Field label="PIN"><input className="input" maxLength={6} value={gift.pin} onChange={(e) => setGift({ ...gift, pin: e.target.value.replace(/\D/g, '') })} /></Field>
        </div>
      </Modal>
      <Modal open={modal === 'points'} onClose={() => setModal(null)} title="Convert reward points" footer={<button className="btn btn-primary" disabled={busy} onClick={redeemPts}>{busy ? <Spinner /> : `Convert to ${inr(pts / 4)}`}</button>}>
        <Field label={`Points (you have ${data?.points ?? 0})`}><input type="range" min={100} max={Math.max(100, Math.floor((data?.points || 0) / 100) * 100)} step={100} value={pts} onChange={(e) => setPts(+e.target.value)} /></Field>
        <div className="price mt">{pts} pts → {inr(pts / 4)}</div>
      </Modal>
    </div>
  );
}
