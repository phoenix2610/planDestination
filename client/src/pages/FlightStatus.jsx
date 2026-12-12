import { useState } from 'react';
import { PlaneTakeoff, PlaneLanding, Plane, Search } from 'lucide-react';
import { Hero, Field, Spinner } from '../components/UI.jsx';
import { api } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { today, fmtDay } from '../lib/format.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function FlightStatus() {
  useTitle('Flight Status');
  const [no, setNo] = useState('SK-482');
  const [date, setDate] = useState(today());
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const check = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try { setRes(await api('/flight-status', { query: { flightNo: no, date } })); } catch (x) { setErr(x.message); setRes(null); }
    setBusy(false);
  };
  const color = res && ({ Delayed: 'badge-red', Landed: 'badge-green', 'In Air': 'badge-blue', Departed: 'badge-blue', Boarding: 'badge-amber', Scheduled: '' }[res.status]);
  return (
    <>
      <Hero title={<>Flight <em>status</em></>} sub="Track departures, arrivals, gates and delays in real time." image={hero('status')} />
      <div className="container pull-up narrow">
        <form className="search-shell" onSubmit={check}>
          <div className="search-body" style={{ paddingBottom: 22 }}>
            <div className="form-grid" style={{ alignItems: 'end' }}>
              <Field label="Flight number"><input className="input" value={no} onChange={(e) => setNo(e.target.value.toUpperCase())} placeholder="e.g. SK-482" /></Field>
              <Field label="Date"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : <><Search size={16} /> Track</>}</button>
            </div>
            {err && <div className="alert alert-error mt small">{err}</div>}
          </div>
        </form>
        {res && (
          <div className="card card-pad mt-lg">
            <div className="row-between wrap"><div><h2 className="mb-0">{res.airline} {res.flightNo}</h2><div className="small muted">{fmtDay(res.date)}</div></div><span className={`badge ${color}`} style={{ fontSize: 14, padding: '6px 14px' }}>{res.status}{res.delay ? ` · ${res.delay} min` : ''}</span></div>
            <div className="status-track">
              <span className="fill" style={{ width: `${res.progress}%` }} />
              <span className="plane-ico" style={{ left: `${Math.min(96, Math.max(4, res.progress))}%` }}><Plane size={18} /></span>
              <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--green)', position: 'relative' }} />
              <span style={{ width: 12, height: 12, borderRadius: '50%', background: res.progress === 100 ? 'var(--green)' : 'var(--line)', position: 'relative' }} />
            </div>
            <div className="grid g2 mt">
              <div><div className="row gap-sm muted small"><PlaneTakeoff size={16} /> Departure</div><h3 style={{ margin: '6px 0' }}>{res.from.city} ({res.from.code})</h3><div className="small">Scheduled <b>{res.scheduledDep}</b> · Estimated <b className={res.delay ? 'red' : 'green'}>{res.estimatedDep}</b></div><div className="small muted">Terminal {res.terminal} · Gate {res.gate}</div></div>
              <div className="right"><div className="row gap-sm muted small" style={{ justifyContent: 'flex-end' }}><PlaneLanding size={16} /> Arrival</div><h3 style={{ margin: '6px 0' }}>{res.to.city} ({res.to.code})</h3><div className="small">Scheduled <b>{res.scheduledArr}</b> · Estimated <b className={res.delay ? 'red' : 'green'}>{res.estimatedArr}</b></div><div className="small muted">Baggage belt {res.belt}</div></div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
