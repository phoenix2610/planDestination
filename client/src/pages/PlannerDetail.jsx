import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Plus, Share2, Copy, Trash2, Printer, Import, CheckSquare, Square, ArrowLeft, Hotel, Plane, Mountain, Users, CalendarDays } from 'lucide-react';
import { Skeleton, ErrorBox, Modal, Field, Img } from '../components/UI.jsx';
import { PlanDays, BudgetMeter, KIND } from '../components/PlanView.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inr, fmtDate, fmtDay, addDays } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';

function AddItem({ trip, day, onSaved }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: '', kind: 'sightseeing', time: '', cost: '', note: '' });
  const save = async (e) => {
    e.preventDefault();
    try {
      onSaved(await api(`/planner/${trip.id}/days/${day.id}/items`, { method: 'POST', body: f }));
      setF({ title: '', kind: f.kind, time: '', cost: '', note: '' });
      setOpen(false);
    } catch (x) { toast.error(x.message); }
  };
  if (!open) return <button className="link small row gap-sm mt" onClick={() => setOpen(true)}><Plus size={14} /> Add to day</button>;
  return (
    <form className="traveller-box mt" onSubmit={save}>
      <div className="row wrap gap-sm mb">{Object.entries(KIND).map(([k, [I, c, l]]) => <button type="button" key={k} className={`chip ${f.kind === k ? 'active' : ''}`} style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => setF({ ...f, kind: k })}><I size={13} color={c} /> {l}</button>)}</div>
      <div className="form-grid">
        <input className="input" placeholder="What’s the plan?" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} autoFocus required />
        <input className="input" type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} aria-label="Time" />
        <input className="input" type="number" min={0} placeholder="Cost ₹" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} />
      </div>
      <input className="input mt" placeholder="Notes (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
      <div className="row mt" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn btn-primary btn-sm">Add</button></div>
    </form>
  );
}

export default function PlannerDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { data: t, loading, error, setData } = useApi(`/planner/${id}`);
  useTitle(t?.name || 'Trip');
  const [importOpen, setImportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [check, setCheck] = useState('');
  const bookings = useApi(importOpen ? '/bookings' : null);
  if (loading) return <div className="container section"><Skeleton h={260} /><Skeleton h={160} count={2} /></div>;
  if (error) return <div className="container section"><ErrorBox error={error} /></div>;
  const update = async (body) => {
    try { setData(await api(`/planner/${t.id}`, { method: 'PUT', body })); } catch (x) { toast.error(x.message); }
  };
  const del = async (d, it) => setData(await api(`/planner/${t.id}/days/${d.id}/items/${it.id}`, { method: 'DELETE' }));
  const shareUrl = `${location.origin}/plan/${t.shareId}`;
  const share = async () => {
    if (!t.shared) await update({ shared: true });
    try {
      if (navigator.share) await navigator.share({ title: t.name, text: `My trip plan: ${t.name}`, url: shareUrl });
      else { await navigator.clipboard.writeText(shareUrl); toast.success('Share link copied'); }
    } catch {}
  };
  const remove = async () => {
    if (!confirm('Delete this trip plan?')) return;
    await api(`/planner/${t.id}`, { method: 'DELETE' });
    toast.info('Trip deleted');
    nav('/planner');
  };
  const doImport = async (b) => {
    try { setData(await api(`/planner/${t.id}/import/${b.id}`, { method: 'POST' })); toast.success('Booking added to your plan'); setImportOpen(false); } catch (x) { toast.error(x.message); }
  };
  const ck = t.checklist || [];
  const d1 = t.start;
  const d2 = addDays(t.end, 0) > t.start ? t.end : addDays(t.start, 1);
  const eligible = (bookings.data || []).filter((b) => b.status === 'confirmed');
  return (
    <>
      <section className="hero hero-sm" style={{ paddingBottom: 40 }}>
        <div className="hero-bg"><Img src={t.cover} alt="" /></div>
        <div className="container">
          <Link to="/planner" className="small row gap-sm no-print" style={{ opacity: .85 }}><ArrowLeft size={14} /> All trips</Link>
          <h1 style={{ marginTop: 10 }}>{t.name}</h1>
          <div className="row wrap" style={{ gap: 18 }}>
            <span className="row gap-sm"><CalendarDays size={16} /> {fmtDate(t.start, { day: 'numeric', month: 'short' })} – {fmtDate(t.end)} · {t.days.length} days</span>
            <span className="row gap-sm"><Users size={16} /> {t.travellers} travellers</span>
            {t.destName && <span>{t.destName}</span>}
          </div>
          <div className="row wrap mt no-print">
            <button className="btn btn-primary btn-sm" onClick={share}><Share2 size={14} /> {t.shared ? 'Share link' : 'Share trip'}</button>
            <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }} onClick={() => setImportOpen(true)}><Import size={14} /> Add a booking</button>
            <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }} onClick={() => { setEdit({ name: t.name, start: t.start, end: t.end, budget: t.budget, travellers: t.travellers }); setEditOpen(true); }}>Edit details</button>
            <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }} onClick={() => window.print()}><Printer size={14} /> Print</button>
          </div>
        </div>
      </section>
      <div className="container">
        <div className="layout-r mt-lg">
          <PlanDays trip={t} onDelete={del} renderAdd={(d) => <AddItem trip={t} day={d} onSaved={setData} />} />
          <aside className="col sticky">
            <BudgetMeter trip={t} />
            {t.dest && (
              <div className="card summary no-print">
                <span className="label">Book for this trip</span>
                <div className="col mt" style={{ gap: 8 }}>
                  <Link className="saved-card" to={`/flights/search?from=DEL&to=${t.dest}&date=${d1}&ret=${t.end}&cabin=economy&adults=${Math.min(9, t.travellers)}&children=0&infants=0`}><Plane size={16} color="var(--blue)" /> <span className="small bold grow">Flights to {t.destName}</span></Link>
                  <Link className="saved-card" to={`/hotels/search?city=${t.dest}&in=${d1}&out=${d2}&rooms=${Math.ceil(t.travellers / 2)}&guests=${t.travellers}`}><Hotel size={16} color="var(--brand)" /> <span className="small bold grow">Hotels in {t.destName}</span></Link>
                  <Link className="saved-card" to={`/activities?city=${t.dest}`}><Mountain size={16} color="#ea580c" /> <span className="small bold grow">Things to do</span></Link>
                </div>
              </div>
            )}
            <div className="card summary">
              <span className="label">Packing checklist</span>
              <div className="col mt" style={{ gap: 6 }}>
                {ck.map((c) => (
                  <div key={c.id} className="row-between">
                    <button className="row gap-sm small" style={{ background: 'none', border: 0, padding: 0, textDecoration: c.done ? 'line-through' : 'none', color: c.done ? 'var(--muted)' : 'inherit' }} onClick={() => update({ checklist: ck.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)) })}>
                      {c.done ? <CheckSquare size={16} color="var(--green)" /> : <Square size={16} />} {c.text}
                    </button>
                    <button className="link tiny no-print" onClick={() => update({ checklist: ck.filter((x) => x.id !== c.id) })} aria-label="Remove"><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
              <form className="row mt no-print" onSubmit={(e) => { e.preventDefault(); if (check.trim()) { update({ checklist: [...ck, { text: check }] }); setCheck(''); } }}>
                <input className="input" placeholder="Add item" value={check} onChange={(e) => setCheck(e.target.value)} />
                <button className="btn btn-dark btn-sm"><Plus size={14} /></button>
              </form>
            </div>
            <div className="card summary">
              <span className="label">Notes</span>
              <textarea className="input mt" style={{ minHeight: 110 }} placeholder="Ideas, addresses, reminders…" defaultValue={t.notes} onBlur={(e) => e.target.value !== t.notes && update({ notes: e.target.value })} />
            </div>
            {t.shared && (
              <div className="card summary no-print">
                <span className="label">Shared link</span>
                <div className="row mt"><input className="input tiny" readOnly value={shareUrl} /><button className="btn btn-outline btn-sm" onClick={() => { navigator.clipboard?.writeText(shareUrl); toast.success('Copied'); }}><Copy size={14} /></button></div>
                <button className="link tiny mt" onClick={() => update({ shared: false })}>Stop sharing</button>
              </div>
            )}
            <button className="btn btn-danger no-print" onClick={remove}><Trash2 size={15} /> Delete trip</button>
          </aside>
        </div>
      </div>
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Add a booking to this plan">
        {bookings.loading ? <Skeleton h={60} count={3} /> : eligible.length ? eligible.map((b) => (
          <button key={b.id} className="saved-card btn-block mb" style={{ background: 'var(--card)', textAlign: 'left', marginBottom: 8 }} onClick={() => doImport(b)}>
            <span className="grow"><b className="small">{b.title}</b><div className="tiny muted">{b.subtitle}</div></span><span className="small bold">{inr(b.amount)}</span>
          </button>
        )) : <p className="muted">No confirmed bookings yet. <Link className="link" to="/">Book something</Link> and add it here.</p>}
        <p className="tiny muted mt">Bookings are placed on the matching day of your trip (or day 1).</p>
      </Modal>
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit trip" footer={<button className="btn btn-primary" onClick={async () => { await update(edit); setEditOpen(false); }}>Save</button>}>
        {edit && (
          <div className="col">
            <Field label="Name"><input className="input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <div className="grid g2" style={{ gap: 12 }}>
              <Field label="Start"><input className="input" type="date" value={edit.start} onChange={(e) => setEdit({ ...edit, start: e.target.value })} /></Field>
              <Field label="End"><input className="input" type="date" min={edit.start} value={edit.end} onChange={(e) => setEdit({ ...edit, end: e.target.value })} /></Field>
              <Field label="Budget (₹)"><input className="input" type="number" value={edit.budget} onChange={(e) => setEdit({ ...edit, budget: e.target.value })} /></Field>
              <Field label="Travellers"><input className="input" type="number" min={1} value={edit.travellers} onChange={(e) => setEdit({ ...edit, travellers: e.target.value })} /></Field>
            </div>
            <p className="tiny muted mb-0">Items on days outside the new dates are removed. Day {fmtDay(edit.start)} onwards keeps its plans.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
