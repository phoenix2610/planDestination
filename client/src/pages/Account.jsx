import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { User, Users, CreditCard, BellRing, Lock, Trash2, Plus, Briefcase, Wallet, Award, SlidersHorizontal, Download, Route, Gift } from 'lucide-react';
import { getToken } from '../lib/api.js';
import { usePrefs } from '../context/PrefsContext.jsx';
import { CURRENCIES } from '../lib/format.js';
import { Field, Empty, Spinner } from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { inrBase as inr, fmtDate, fmtDay } from '../lib/format.js';
import { useApi, useTitle } from '../lib/hooks.js';

function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', gender: user.gender || '', dob: user.dob || '', city: user.city || '', address: user.address || '', passport: user.passport || '' });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { setUser(await api('/me', { method: 'PUT', body: f })); toast.success('Profile updated'); } catch (x) { toast.error(x.message); }
    setBusy(false);
  };
  const s = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="card card-pad" onSubmit={save}>
      <h3>Personal details</h3>
      <div className="form-grid">
        <Field label="Full name"><input className="input" value={f.name} onChange={s('name')} /></Field>
        <Field label="Email"><input className="input" value={user.email} disabled /></Field>
        <Field label="Mobile"><input className="input" maxLength={10} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Gender"><select className="input" value={f.gender} onChange={s('gender')}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></Field>
        <Field label="Date of birth"><input className="input" type="date" value={f.dob} onChange={s('dob')} /></Field>
        <Field label="City"><input className="input" value={f.city} onChange={s('city')} /></Field>
        <Field label="Passport number"><input className="input" value={f.passport} onChange={(e) => setF({ ...f, passport: e.target.value.toUpperCase() })} /></Field>
      </div>
      <div className="mt"><Field label="Address"><textarea className="input" style={{ minHeight: 70 }} value={f.address} onChange={s('address')} /></Field></div>
      <div className="right mt"><button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : 'Save changes'}</button></div>
    </form>
  );
}

function Travellers() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: '', age: '', gender: 'Male' });
  const add = async (e) => {
    e.preventDefault();
    try { await api('/me/travellers', { method: 'POST', body: f }); setF({ name: '', age: '', gender: 'Male' }); refresh(); toast.success('Traveller saved'); } catch (x) { toast.error(x.message); }
  };
  const del = async (id) => { await api(`/me/travellers/${id}`, { method: 'DELETE' }); refresh(); };
  return (
    <div className="card card-pad">
      <h3>Saved travellers</h3>
      <p className="small muted">Add family and friends for one-tap checkout.</p>
      <div className="col mb">
        {(user.travellers || []).map((t) => (
          <div key={t.id} className="traveller-box row-between"><div className="row"><span className="avatar">{t.name[0]}</span><div><b>{t.name}</b><div className="tiny muted">{t.age} yrs · {t.gender}</div></div></div><button className="btn-icon" style={{ display: 'grid', placeItems: 'center' }} onClick={() => del(t.id)} aria-label="Remove"><Trash2 size={16} /></button></div>
        ))}
        {!user.travellers?.length && <div className="small muted">No saved travellers yet.</div>}
      </div>
      <form className="form-grid" onSubmit={add} style={{ alignItems: 'end' }}>
        <Field label="Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Age"><input className="input" type="number" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} /></Field>
        <Field label="Gender"><select className="input" value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}><option>Male</option><option>Female</option><option>Other</option></select></Field>
        <button className="btn btn-dark"><Plus size={16} /> Add</button>
      </form>
    </div>
  );
}

function Cards() {
  const { user, refresh } = useAuth();
  const del = async (id) => { await api(`/me/cards/${id}`, { method: 'DELETE' }); refresh(); };
  return (
    <div className="card card-pad">
      <h3>Saved cards</h3>
      <p className="small muted">Cards are tokenised by PlanPay. We never store your CVV.</p>
      {user.savedCards?.length ? (
        <div className="grid g2">
          {user.savedCards.map((c) => (
            <div key={c.id} className={`cc cc-${c.brand}`} style={{ margin: 0 }}>
              <div className="row-between"><span className="chip-ic" /><span className="brand-n">{c.brand}</span></div>
              <div className="num">•••• •••• •••• {c.last4}</div>
              <div className="row-between small"><span style={{ textTransform: 'uppercase' }}>{c.name}</span><span className="row gap-sm">{c.expiry}<button onClick={() => del(c.id)} style={{ background: 'rgba(255,255,255,.2)', border: 0, color: '#fff', borderRadius: 6, padding: '2px 6px' }} aria-label="Remove card"><Trash2 size={13} /></button></span></div>
            </div>
          ))}
        </div>
      ) : <Empty icon={CreditCard} title="No saved cards" text="Tick “Save card” on PlanPay to add one." />}
    </div>
  );
}

function Alerts() {
  const { data, setData } = useApi('/me/alerts');
  const del = async (id) => { await api(`/me/alerts/${id}`, { method: 'DELETE' }); setData(data.filter((a) => a.id !== id)); };
  return (
    <div className="card card-pad">
      <h3>Price alerts</h3>
      {data?.length ? data.map((a) => (
        <div key={a.id} className="traveller-box row-between mb"><div><b>{a.from} → {a.to}</b><div className="tiny muted">{fmtDay(a.date)}{a.target ? ` · alert below ${inr(a.target)}` : ''}</div></div><div className="row"><Link className="btn btn-outline btn-sm" to={`/flights/search?from=${a.from}&to=${a.to}&date=${a.date}&cabin=economy&adults=1&children=0&infants=0`}>Check fares</Link><button className="btn-icon" style={{ display: 'grid', placeItems: 'center' }} onClick={() => del(a.id)} aria-label="Delete"><Trash2 size={16} /></button></div></div>
      )) : <Empty icon={BellRing} title="No price alerts" text="Track a flight route from search results." />}
    </div>
  );
}

function Security() {
  const toast = useToast();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const save = async (e) => {
    e.preventDefault();
    if (f.next !== f.confirm) return toast.error('Passwords do not match');
    try { await api('/me/password', { method: 'POST', body: f }); setF({ current: '', next: '', confirm: '' }); toast.success('Password updated'); } catch (x) { toast.error(x.message); }
  };
  return (
    <form className="card card-pad" onSubmit={save}>
      <h3>Change password</h3>
      <div className="form-grid">
        <Field label="Current password"><input className="input" type="password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></Field>
        <Field label="New password"><input className="input" type="password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
        <Field label="Confirm new password"><input className="input" type="password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
      </div>
      <div className="right mt"><button className="btn btn-primary">Update password</button></div>
    </form>
  );
}

function Preferences() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const { currency, setCurrency, theme, setTheme } = usePrefs();
  const [p, setP] = useState(user.prefs || {});
  const toggle = async (k) => {
    const next = { ...p, [k]: !p[k] };
    setP(next);
    try { const r = await api('/me/prefs', { method: 'PUT', body: next }); setUser({ ...user, prefs: r }); } catch (x) { toast.error(x.message); }
  };
  const exportData = async () => {
    const r = await fetch('/api/me/export', { headers: { Authorization: `Bearer ${getToken()}` } });
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plandestination-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="col gap-lg">
      <div className="card card-pad">
        <h3>Display</h3>
        <div className="form-grid">
          <Field label="Currency"><select className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>{Object.entries(CURRENCIES).map(([k, v]) => <option key={k} value={k}>{k} · {v.name}</option>)}</select></Field>
          <Field label="Theme"><select className="input" value={theme} onChange={(e) => setTheme(e.target.value)}><option value="system">Match system</option><option value="light">Light</option><option value="dark">Dark</option></select></Field>
        </div>
        <p className="tiny muted mt mb-0">Prices are shown in your chosen currency for reference. Payments are always charged in INR.</p>
      </div>
      <div className="card card-pad">
        <h3>Notifications</h3>
        {[['email', 'Email', 'Tickets, invoices and booking updates'], ['sms', 'SMS', 'OTPs, PNR and gate changes'], ['whatsapp', 'WhatsApp', 'Boarding passes and reminders'], ['deals', 'Deals & offers', 'Personalised sales and coupon drops'], ['priceAlerts', 'Price alerts', 'When tracked fares drop']].map(([k, l, d]) => (
          <label key={k} className="row-between" style={{ padding: '12px 0', borderBottom: '1px solid var(--line-2)', cursor: 'pointer' }}>
            <span><b className="small">{l}</b><div className="tiny muted">{d}</div></span>
            <span className={`switch ${p[k] ? 'on' : ''}`}><input type="checkbox" checked={!!p[k]} onChange={() => toggle(k)} className="sr" /><i /></span>
          </label>
        ))}
      </div>
      <div className="card card-pad row-between wrap">
        <div><h3 className="mb-0">Your data</h3><div className="small muted">Download your profile, bookings, transactions and trip plans as JSON.</div></div>
        <button className="btn btn-outline" onClick={exportData}><Download size={16} /> Export my data</button>
      </div>
    </div>
  );
}

export default function Account() {
  useTitle('My Account');
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'profile';
  const tabs = [['profile', User, 'Profile'], ['travellers', Users, 'Travellers'], ['cards', CreditCard, 'Saved cards'], ['alerts', BellRing, 'Price alerts'], ['prefs', SlidersHorizontal, 'Preferences'], ['security', Lock, 'Security']];
  const C = { profile: Profile, travellers: Travellers, cards: Cards, alerts: Alerts, prefs: Preferences, security: Security }[tab] || Profile;
  return (
    <div className="container section">
      <div className="layout" style={{ paddingTop: 0 }}>
        <aside className="col">
          <div className="profile-card">
            <div className="row"><span className="avatar" style={{ width: 54, height: 54, fontSize: 20 }}>{user.name[0]}</span><div><b style={{ fontSize: 17 }}>{user.name}</b><div className="tiny" style={{ opacity: .75 }}>{user.email}</div></div></div>
            <div className="row mt"><span className="badge badge-gold"><Award size={12} /> {user.tier}</span><span className="small" style={{ opacity: .8 }}>Member since {fmtDate(user.createdAt)}</span></div>
          </div>
          <div className="card side-nav">
            {tabs.map(([k, I, l]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setSp({ tab: k })}><I size={17} /> {l}</button>)}
            <hr className="divider" style={{ margin: '6px 0' }} />
            <Link to="/trips"><Briefcase size={17} /> My Trips</Link>
            <Link to="/wallet"><Wallet size={17} /> Wallet · {inr(user.wallet)}</Link>
            <Link to="/planner"><Route size={17} /> Trip Planner</Link>
            <Link to="/refer"><Gift size={17} /> Refer & earn</Link>
          </div>
        </aside>
        <div><C /></div>
      </div>
    </div>
  );
}
