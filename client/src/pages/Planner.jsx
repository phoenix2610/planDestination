import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Route, CalendarDays, Users, Share2 } from 'lucide-react';
import { Modal, Field, Empty, Skeleton, Img, Spinner } from '../components/UI.jsx';
import { CityPicker } from '../components/SearchForms.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inr, fmtDate, addDays, today, nightsBetween } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';

export default function Planner() {
  useTitle('Trip Planner');
  const nav = useNavigate();
  const toast = useToast();
  const { data, loading } = useApi('/planner');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: '', dest: 'GOI', start: addDays(today(), 14), end: addDays(today(), 17), budget: 50000, travellers: 2 });
  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const t = await api('/planner', { method: 'POST', body: f });
      nav(`/planner/${t.id}`);
    } catch (x) { toast.error(x.message); }
    setBusy(false);
  };
  const upcoming = (data || []).filter((t) => t.end >= today());
  const past = (data || []).filter((t) => t.end < today());
  const Card = ({ t }) => (
    <Link to={`/planner/${t.id}`} className="card card-hover" style={{ overflow: 'hidden' }}>
      <div className="media" style={{ aspectRatio: '16/8' }}><Img src={t.cover} alt="" />{t.shared && <span className="badge badge-dark" style={{ position: 'absolute', top: 12, left: 12 }}><Share2 size={11} /> Shared</span>}</div>
      <div className="tile-body">
        <h3 style={{ marginBottom: 4 }}>{t.name}</h3>
        <div className="row wrap small muted" style={{ gap: 12 }}><span className="row gap-sm"><CalendarDays size={13} /> {fmtDate(t.start, { day: 'numeric', month: 'short' })} – {fmtDate(t.end)}</span><span className="row gap-sm"><Users size={13} /> {t.travellers}</span></div>
        <div className="row-between mt"><span className="small">{t.items} plans · {t.destName}</span><b className="small">{inr(t.spent)}{t.budget ? ` / ${inr(t.budget)}` : ''}</b></div>
      </div>
    </Link>
  );
  return (
    <div className="container section">
      <div className="row-between wrap mb">
        <div><span className="eyebrow">Trip Planner</span><h1 style={{ fontSize: 34, margin: 0 }}>Plan every day, beautifully</h1><p className="muted mb-0">Build day-by-day itineraries, track your budget, add bookings and share with your travel crew.</p></div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> New trip</button>
      </div>
      {loading ? <div className="grid g3"><Skeleton h={260} count={3} /></div> : data?.length ? (
        <>
          {upcoming.length > 0 && <div className="grid g3">{upcoming.map((t) => <Card key={t.id} t={t} />)}</div>}
          {past.length > 0 && <><h3 className="mt-lg">Past trips</h3><div className="grid g3">{past.map((t) => <Card key={t.id} t={t} />)}</div></>}
        </>
      ) : <Empty icon={Route} title="No trips planned yet" text="Create your first itinerary — add flights, stays, food spots and sights for each day." action={<button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Plan a trip</button>} />}
      <Modal open={open} onClose={() => setOpen(false)} title="Plan a new trip" footer={<button className="btn btn-primary" form="newtrip" disabled={busy}>{busy ? <Spinner /> : 'Create trip'}</button>}>
        <form id="newtrip" className="col" onSubmit={create}>
          <Field label="Trip name"><input className="input" placeholder="e.g. Goa with the gang" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
          <div className="search-row" style={{ gridTemplateColumns: '1fr' }}><CityPicker label="Destination" value={f.dest} onChange={(dest) => setF({ ...f, dest })} /></div>
          <div className="grid g2" style={{ gap: 12 }}>
            <Field label="Start"><input className="input" type="date" min={today()} value={f.start} onChange={(e) => setF({ ...f, start: e.target.value, end: f.end < e.target.value ? e.target.value : f.end })} /></Field>
            <Field label="End"><input className="input" type="date" min={f.start} value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></Field>
            <Field label="Budget (₹)"><input className="input" type="number" min={0} value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} /></Field>
            <Field label="Travellers"><input className="input" type="number" min={1} max={20} value={f.travellers} onChange={(e) => setF({ ...f, travellers: e.target.value })} /></Field>
          </div>
          <div className="tiny muted">{nightsBetween(f.start, f.end) + 1} days</div>
        </form>
      </Modal>
    </div>
  );
}
