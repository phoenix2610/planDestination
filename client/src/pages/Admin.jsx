import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, Briefcase, Users, LifeBuoy, Percent, XCircle, Send, Download, Plus, Undo2 } from 'lucide-react';
import { getToken } from '../lib/api.js';
import { Skeleton, StatusBadge, Modal, Field } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inrBase as inr, fmtDateTime, TYPE_LABEL } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';

function Bars({ days }) {
  const max = Math.max(1, ...days.map((d) => d.amount));
  return (
    <div className="bars" role="img" aria-label="Revenue for the last 14 days">
      {days.map((d) => (
        <div className="b" key={d.date} title={`${d.date}: ${inr(d.amount)} · ${d.count} bookings`}>
          <i style={{ height: `${(d.amount / max) * 100}%` }} />
          <span>{d.date.slice(8)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Admin() {
  useTitle('Admin Console');
  const toast = useToast();
  const stats = useApi('/admin/stats');
  const [tab, setTab] = useState('bookings');
  const bookings = useApi(tab === 'bookings' ? '/admin/bookings' : null);
  const payments = useApi(tab === 'payments' ? '/admin/payments' : null);
  const users = useApi(tab === 'users' ? '/admin/users' : null);
  const tickets = useApi(tab === 'tickets' ? '/admin/tickets' : null);
  const coupons = useApi(tab === 'coupons' ? '/admin/coupons' : null);
  const refunds = useApi(tab === 'refunds' ? '/admin/bookings' : null);
  const [cpOpen, setCpOpen] = useState(false);
  const [cp, setCp] = useState({ code: '', title: '', type: 'percent', value: 10, max: 1000, min: 1000, applies: 'all', expires: '' });
  const createCoupon = async () => {
    try { await api('/admin/coupons', { method: 'POST', body: cp }); setCpOpen(false); coupons.reload(); toast.success('Coupon created'); } catch (e) { toast.error(e.message); }
  };
  const toggleCoupon = async (c) => {
    try { await api(`/admin/coupons/${c.code}`, { method: 'PATCH', body: { active: !c.active } }); coupons.reload(); } catch (e) { toast.error(e.message); }
  };
  const processRefund = async (b) => {
    try { await api(`/admin/bookings/${b.id}/refund-processed`, { method: 'POST' }); refunds.reload(); toast.success('Refund marked processed'); } catch (e) { toast.error(e.message); }
  };
  const exportCsv = async () => {
    const r = await fetch('/api/admin/bookings.csv', { headers: { Authorization: `Bearer ${getToken()}` } });
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const [q, setQ] = useState('');
  const [reply, setReply] = useState(null);
  const [text, setText] = useState('');
  const [adj, setAdj] = useState(null);
  const [amt, setAmt] = useState(500);
  const s = stats.data;
  const match = (o) => !q || JSON.stringify(o).toLowerCase().includes(q.toLowerCase());
  const sendReply = async (resolve) => {
    try { await api(`/admin/tickets/${reply.id}/reply`, { method: 'POST', body: { text, resolve } }); setReply(null); setText(''); tickets.reload(); stats.reload(); toast.success('Reply sent'); } catch (e) { toast.error(e.message); }
  };
  const adjust = async () => {
    try { await api(`/admin/users/${adj.id}/wallet`, { method: 'POST', body: { amount: amt, note: 'Goodwill credit by support' } }); setAdj(null); users.reload(); toast.success('Wallet updated'); } catch (e) { toast.error(e.message); }
  };
  const typeMax = s ? Math.max(1, ...Object.values(s.byType).map((v) => v.amount)) : 1;
  return (
    <div className="container section">
      <div className="row-between wrap mb"><div><span className="eyebrow">Admin</span><h1 style={{ fontSize: 32, margin: 0 }}>Operations console</h1></div><div className="row"><button className="btn btn-outline btn-sm" onClick={exportCsv}><Download size={14} /> Export CSV</button><button className="btn btn-outline btn-sm" onClick={() => { stats.reload(); bookings.reload(); }}>Refresh</button></div></div>
      {!s ? <div className="grid g4"><Skeleton h={100} count={4} /></div> : (
        <>
          <div className="grid g5">
            {[[IndianRupee, 'Net revenue', inr(s.revenue)], [Briefcase, 'Paid bookings', s.bookings], [Users, 'Users', s.users], [LifeBuoy, 'Open tickets', s.openTickets], [Percent, 'Payment success', `${s.successRate}%`]].map(([I, k, v]) => (
              <div className="card stat" key={k}><div className="row-between"><span className="k">{k}</span><I size={18} color="var(--muted-2)" /></div><div className="v">{v}</div></div>
            ))}
          </div>
          <div className="grid g2 mt-lg">
            <div className="card card-pad"><h3>Revenue · last 14 days</h3><Bars days={s.days} /></div>
            <div className="card card-pad">
              <h3>Revenue by product</h3>
              {Object.keys(s.byType).length ? Object.entries(s.byType).sort((a, b) => b[1].amount - a[1].amount).map(([k, v]) => (
                <div key={k} className="hbar"><span>{TYPE_LABEL[k]}</span><div className="track"><i style={{ width: `${(v.amount / typeMax) * 100}%` }} /></div><span className="right bold">{inr(v.amount)}</span></div>
              )) : <p className="muted small">No paid bookings yet.</p>}
              <h4 className="mt">Payment methods</h4>
              <div className="row wrap gap-sm">{Object.entries(s.methods).map(([k, v]) => <span key={k} className="badge badge-blue" style={{ textTransform: 'capitalize' }}>{k}: {v}</span>)}</div>
            </div>
          </div>
        </>
      )}
      <div className="card mt-lg">
        <div className="card-pad row-between wrap" style={{ paddingBottom: 0 }}>
          <div className="tabs" style={{ marginBottom: 0, borderBottom: 0 }}>{['bookings', 'payments', 'refunds', 'coupons', 'users', 'tickets'].map((t) => <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)} style={{ textTransform: 'capitalize' }}>{t}</button>)}</div>
          <input className="input" style={{ maxWidth: 260 }} placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="table-wrap">
          {tab === 'bookings' && (
            <table className="table"><thead><tr><th>Ref</th><th>Type</th><th>Title</th><th>User</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>{(bookings.data || []).filter(match).map((b) => <tr key={b.id}><td><Link className="link" to={`/booking/${b.id}`}>{b.ref}</Link></td><td>{TYPE_LABEL[b.type]}</td><td className="small">{b.title}</td><td className="small">{b.user}</td><td className="bold">{inr(b.amount)}</td><td><StatusBadge status={b.status} /></td><td className="tiny muted">{fmtDateTime(b.createdAt)}</td></tr>)}</tbody></table>
          )}
          {tab === 'payments' && (
            <table className="table"><thead><tr><th>Intent</th><th>Method</th><th>Amount</th><th>Status</th><th>Attempts</th><th>Error</th><th>Created</th></tr></thead>
              <tbody>{(payments.data || []).filter(match).map((p) => <tr key={p.id}><td className="tiny">{p.id}</td><td className="small">{p.methodLabel || '—'}</td><td className="bold">{inr(p.amount)}</td><td><StatusBadge status={p.status} /></td><td>{p.attempts}</td><td className="tiny red">{p.error || ''}</td><td className="tiny muted">{fmtDateTime(p.createdAt)}</td></tr>)}</tbody></table>
          )}
          {tab === 'users' && (
            <table className="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Tier</th><th>Wallet</th><th>Points</th><th>Bookings</th><th></th></tr></thead>
              <tbody>{(users.data || []).filter(match).map((u) => <tr key={u.id}><td><b className="small">{u.name}</b></td><td className="small">{u.email}</td><td><span className="badge">{u.role}</span></td><td>{u.tier}</td><td>{inr(u.wallet)}</td><td>{u.points}</td><td>{u.bookings}</td><td><button className="btn btn-outline btn-sm" onClick={() => setAdj(u)}>Credit</button></td></tr>)}</tbody></table>
          )}
          {tab === 'refunds' && (
            <table className="table"><thead><tr><th>Ref</th><th>Title</th><th>User</th><th>Refund</th><th>To</th><th>Status</th><th></th></tr></thead>
              <tbody>{(refunds.data || []).filter((b) => b.refund).filter(match).map((b) => <tr key={b.id}><td><Link className="link" to={`/booking/${b.id}`}>{b.ref}</Link></td><td className="small">{b.title}</td><td className="small">{b.user}</td><td className="bold">{inr(b.refund.amount)}</td><td className="small">{b.refund.to === 'wallet' ? 'Wallet' : 'Source'}</td><td><span className={`badge ${b.refund.status === 'processed' ? 'badge-green' : 'badge-amber'}`}>{b.refund.status}</span></td><td>{b.refund.status !== 'processed' && <button className="btn btn-outline btn-sm" onClick={() => processRefund(b)}><Undo2 size={13} /> Mark processed</button>}</td></tr>)}</tbody></table>
          )}
          {tab === 'coupons' && (
            <>
              <div className="card-pad" style={{ paddingTop: 12, paddingBottom: 0 }}><button className="btn btn-primary btn-sm" onClick={() => setCpOpen(true)}><Plus size={14} /> New coupon</button></div>
              <table className="table"><thead><tr><th>Code</th><th>Offer</th><th>Applies</th><th>Min</th><th>Uses</th><th>Expires</th><th>Status</th></tr></thead>
                <tbody>{(coupons.data || []).filter(match).map((c) => <tr key={c.code}><td><span className="code-pill" style={{ padding: '2px 8px', fontSize: 12 }}>{c.code}</span></td><td className="small">{c.type === 'flat' ? inr(c.value) : `${c.value}%${c.max ? ` up to ${inr(c.max)}` : ''}`}</td><td>{c.category}</td><td>{inr(c.min)}</td><td>{c.uses || 0}</td><td className="small muted">{c.expires || '—'}</td><td><button className={`switch ${c.active !== false ? 'on' : ''}`} style={{ border: 0 }} onClick={() => toggleCoupon(c)} aria-label="Toggle coupon"><i /></button></td></tr>)}</tbody></table>
            </>
          )}
          {tab === 'tickets' && (
            <table className="table"><thead><tr><th>ID</th><th>Subject</th><th>User</th><th>Category</th><th>Status</th><th>Updated</th><th></th></tr></thead>
              <tbody>{(tickets.data || []).filter(match).map((t) => <tr key={t.id}><td className="tiny">{t.id}</td><td className="small">{t.subject}</td><td className="small">{t.user}</td><td>{t.category}</td><td><StatusBadge status={t.status} /></td><td className="tiny muted">{fmtDateTime(t.updatedAt)}</td><td><button className="btn btn-outline btn-sm" onClick={() => setReply(t)}>Reply</button></td></tr>)}</tbody></table>
          )}
        </div>
      </div>
      <Modal open={!!reply} onClose={() => setReply(null)} title={reply?.subject} footer={<><button className="btn btn-outline" onClick={() => sendReply(true)} disabled={!text}><XCircle size={15} /> Reply & resolve</button><button className="btn btn-primary" onClick={() => sendReply(false)} disabled={!text}><Send size={15} /> Send</button></>}>
        {reply && <div className="chat mb">{reply.messages.map((m, i) => <div key={i} className={`msg ${m.from}`}>{m.text}<small>{fmtDateTime(m.at)}</small></div>)}</div>}
        <textarea className="input" placeholder="Write a reply…" value={text} onChange={(e) => setText(e.target.value)} />
      </Modal>
      <Modal open={cpOpen} onClose={() => setCpOpen(false)} title="Create coupon" footer={<button className="btn btn-primary" onClick={createCoupon}>Create</button>}>
        <div className="form-grid">
          <Field label="Code"><input className="input" value={cp.code} onChange={(e) => setCp({ ...cp, code: e.target.value.toUpperCase() })} placeholder="DIWALI25" /></Field>
          <Field label="Title"><input className="input" value={cp.title} onChange={(e) => setCp({ ...cp, title: e.target.value })} placeholder="Festive 25% off" /></Field>
          <Field label="Type"><select className="input" value={cp.type} onChange={(e) => setCp({ ...cp, type: e.target.value })}><option value="percent">Percent</option><option value="flat">Flat ₹</option></select></Field>
          <Field label="Value"><input className="input" type="number" value={cp.value} onChange={(e) => setCp({ ...cp, value: e.target.value })} /></Field>
          {cp.type === 'percent' && <Field label="Max discount ₹"><input className="input" type="number" value={cp.max} onChange={(e) => setCp({ ...cp, max: e.target.value })} /></Field>}
          <Field label="Min booking ₹"><input className="input" type="number" value={cp.min} onChange={(e) => setCp({ ...cp, min: e.target.value })} /></Field>
          <Field label="Applies to"><select className="input" value={cp.applies} onChange={(e) => setCp({ ...cp, applies: e.target.value })}>{['all', 'flight', 'hotel', 'homestay', 'holiday', 'train', 'bus', 'cab', 'cruise', 'activity', 'visa', 'insurance', 'forex'].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Expires"><input className="input" type="date" value={cp.expires} onChange={(e) => setCp({ ...cp, expires: e.target.value })} /></Field>
        </div>
      </Modal>
      <Modal open={!!adj} onClose={() => setAdj(null)} title={`Wallet credit · ${adj?.name}`} footer={<button className="btn btn-primary" onClick={adjust}>Apply</button>}>
        <Field label="Amount (negative to debit)"><input className="input" type="number" value={amt} onChange={(e) => setAmt(+e.target.value)} /></Field>
      </Modal>
    </div>
  );
}
