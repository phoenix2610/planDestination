import { useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { TrainFront, Utensils, Search, Ticket, Clock, ShieldCheck, Radio, CircleDot } from 'lucide-react';
import Landing from '../components/Landing.jsx';
import { TrainSearch } from '../components/SearchForms.jsx';
import { Skeleton, Empty, Counter, Modal, ErrorBox } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inr, fmtDay, today, addDays } from '../lib/format.js';
import { addRecentSearch } from '../lib/recent.js';
import { useEffect } from 'react';
import { startCheckout } from '../lib/checkout.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

function PnrBox({ embedded }) {
  const [pnr, setPnr] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const check = async (e) => {
    e.preventDefault();
    setErr('');
    setRes(null);
    try { setRes(await api(`/pnr/${pnr.trim()}`)); } catch (x) { setErr(x.message); }
  };
  return (
    <div className={embedded ? '' : 'card card-pad'}>
      {!embedded && <h3 className="row gap-sm"><Ticket size={18} /> Check PNR status</h3>}
      <form className="row" onSubmit={check}>
        <input className="input" placeholder="Enter 10-digit PNR" value={pnr} onChange={(e) => setPnr(e.target.value.replace(/\D/g, '').slice(0, 10))} />
        <button className="btn btn-dark" disabled={pnr.length !== 10}>Check</button>
      </form>
      {err && <div className="alert alert-error mt small">{err}</div>}
      {res && (
        <div className="mt">
          <div className="row-between"><b>{res.train.number} {res.train.name}</b><span className={`badge ${res.status === 'confirmed' ? 'badge-green' : 'badge-red'}`}>{res.status}</span></div>
          <div className="small muted">{res.train.fromCity} → {res.train.toCity} · {fmtDay(res.train.date)} · {res.train.cls}</div>
          {res.passengers.map((p, i) => <div key={i} className="sum-line"><span>{p.name}</span><b>{p.seat}</b></div>)}
        </div>
      )}
    </div>
  );
}

function RunningStatus() {
  const [n, setN] = useState('12951');
  const [date, setDate] = useState(today());
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const check = async (e) => {
    e?.preventDefault();
    setErr('');
    try { setRes(await api('/train-status', { query: { number: n, date } })); } catch (x) { setErr(x.message); setRes(null); }
  };
  return (
    <div>
      <form className="form-grid" onSubmit={check} style={{ alignItems: 'end' }}>
        <div className="field"><label>Train number</label><input className="input" value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder="5-digit number" /></div>
        <div className="field"><label>Journey date</label><select className="input" value={date} onChange={(e) => setDate(e.target.value)}>{[-1, 0, 1].map((d) => <option key={d} value={addDays(today(), d)}>{d === 0 ? 'Today' : d < 0 ? 'Yesterday' : 'Tomorrow'} · {fmtDay(addDays(today(), d))}</option>)}</select></div>
        <button className="btn btn-dark" disabled={n.length !== 5}><Radio size={15} /> Check status</button>
      </form>
      {err && <div className="alert alert-error mt small">{err}</div>}
      {res && (
        <div className="mt-lg">
          <div className="row-between wrap"><div><b>{res.number} · {res.name}</b><div className="small muted">{fmtDay(res.date)}</div></div><span className={`badge ${res.delay > 15 ? 'badge-red' : 'badge-green'}`}>{res.summary}</span></div>
          <div className="run-list mt">
            {res.stations.map((st) => (
              <div key={st.code + st.sched} className={`run-stop ${st.status}`}>
                <span className="run-dot">{st.status === 'current' ? <TrainFront size={14} /> : <CircleDot size={12} />}</span>
                <div className="grow"><b className="small">{st.name}</b> <span className="tiny muted">({st.code}) · PF {st.platform} · Day {st.day}</span></div>
                <div className="right small"><div>{st.sched}</div><div className={st.delay > 0 ? 'red tiny' : 'green tiny'}>{st.delay > 0 ? `${st.expected} · +${st.delay}m` : 'On time'}</div></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusTabs() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') === 'status' ? 'status' : 'pnr';
  useEffect(() => { if (tab === 'status') document.getElementById('status')?.scrollIntoView({ behavior: 'smooth' }); }, []);
  return (
    <div className="card card-pad">
      <div className="tabs">
        <button className={tab === 'pnr' ? 'active' : ''} onClick={() => setSp({})}><Ticket size={15} /> PNR status</button>
        <button className={tab === 'status' ? 'active' : ''} onClick={() => setSp({ tab: 'status' })}><Radio size={15} /> Live running status</button>
      </div>
      {tab === 'pnr' ? <PnrBox embedded /> : <RunningStatus />}
    </div>
  );
}

function Results({ q }) {
  const nav = useNavigate();
  const { data, loading, error } = useApi('/trains', q);
  const [sel, setSel] = useState(null);
  useEffect(() => { if (data?.from) addRecentSearch({ title: `Trains ${data.from.city} → ${data.to.city}`, sub: fmtDay(q.date), to: `/trains?from=${q.from}&to=${q.to}&date=${q.date}`, kind: 'train' }); }, [data]);
  const [pax, setPax] = useState(1);
  const [cls, setCls] = useState('');
  const [onlyAvl, setOnlyAvl] = useState(false);
  const list = useMemo(() => (data?.results || []).filter((t) => (!cls || t.classes.some((c) => c.code === cls)) && (!onlyAvl || t.classes.some((c) => c.status.startsWith('AVL')))), [data, cls, onlyAvl]);
  return (
    <div className="container section">
      <div className="row-between wrap mb">
        <h2 className="mb-0" style={{ fontSize: 22 }}>{list.length} trains · {data?.from?.city} → {data?.to?.city} · {fmtDay(q.date)}</h2>
        <div className="row wrap gap-sm">
          {['', '1A', '2A', '3A', 'SL', 'CC', 'EC'].map((c) => <button key={c} className={`chip ${cls === c ? 'active' : ''}`} onClick={() => setCls(c)}>{c || 'All classes'}</button>)}
          <label className="check small"><input type="checkbox" checked={onlyAvl} onChange={() => setOnlyAvl(!onlyAvl)} /> Available only</label>
        </div>
      </div>
      {error && <ErrorBox error={error} />}
      {loading ? <Skeleton h={160} count={4} /> : list.length ? (
        <div className="result-list">
          {list.map((t) => (
            <div key={t.id} className="card train-card">
              <div className="row-between wrap">
                <div>
                  <h3 className="mb-0">{t.name}</h3>
                  <div className="row wrap small muted" style={{ gap: 10, marginTop: 4 }}>
                    <span>#{t.number}</span>
                    <span className="days">{t.runsOn.map((d, i) => <span key={i} className={d.on ? 'on' : ''}>{d.d}</span>)}</span>
                    {t.pantry && <span className="row gap-sm"><Utensils size={13} /> Pantry</span>}
                  </div>
                </div>
                <div className="timeline" style={{ minWidth: 300 }}>
                  <div><div className="t">{t.depart}</div><div className="c">{t.from}</div></div>
                  <div className="mid">{t.durationText}<div className="bar" />{t.distance} km</div>
                  <div className="right"><div className="t">{t.arrive}{t.nextDay > 0 && <sup className="tiny red"> +{t.nextDay}</sup>}</div><div className="c">{t.to}</div></div>
                </div>
              </div>
              <div className="class-grid">
                {t.classes.map((c) => (
                  <button key={c.code} className="class-box" disabled={!c.available} style={!c.available ? { opacity: .6, cursor: 'not-allowed' } : undefined} onClick={() => setSel({ t, c })}>
                    <div className="row-between"><b>{c.code}</b><b>{inr(c.fare)}</b></div>
                    <div className={`st ${c.status.startsWith('AVL') ? 'green' : c.status.startsWith('RAC') ? '' : 'red'}`} style={c.status.startsWith('RAC') ? { color: 'var(--amber)' } : undefined}>{c.status}</div>
                    <div className="tiny muted">{c.available ? 'Tap to book' : 'Regret / not bookable'}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : <Empty icon={TrainFront} title="No trains found" text="Try another date or route." />}
      <Modal open={!!sel} onClose={() => setSel(null)} title="Confirm class & passengers"
        footer={<><button className="btn btn-outline" onClick={() => setSel(null)}>Cancel</button><button className="btn btn-primary" onClick={() => startCheckout(nav, { type: 'train', ref: { trainId: sel.t.id, cls: sel.c.code, pax } })}>Continue · {inr(sel ? sel.c.fare * pax : 0)}</button></>}>
        {sel && (
          <>
            <b>{sel.t.number} {sel.t.name}</b>
            <div className="small muted">{sel.t.fromCity} {sel.t.depart} → {sel.t.toCity} {sel.t.arrive} · {fmtDay(sel.t.date)}</div>
            <div className="alert alert-info mt small"><Clock size={16} /> Class {sel.c.code} · Current status <b>&nbsp;{sel.c.status}</b></div>
            <div className="pax-row mt"><span className="bold">Passengers</span><Counter value={pax} min={1} max={6} onChange={setPax} /></div>
            <p className="tiny muted mt">Waitlisted tickets are confirmed automatically if seats free up. Fully waitlisted tickets are refunded.</p>
          </>
        )}
      </Modal>
    </div>
  );
}

export default function Trains() {
  const [sp] = useSearchParams();
  const q = Object.fromEntries(sp);
  useTitle('Trains');
  if (q.from && q.to && q.date) {
    return (
      <>
        <div className="page-head" style={{ paddingBottom: 64 }}><div className="container"><h2>Train tickets</h2></div></div>
        <div className="container" style={{ marginTop: -52 }}><div className="search-shell"><div className="search-body"><TrainSearch key={sp.toString()} initial={q} /></div></div></div>
        <Results q={q} />
      </>
    );
  }
  return (
    <Landing eyebrow="Trains" title={<>The romance of <em>rail</em>.</>} sub="Live availability across classes, instant PNR status and zero hassle."
      image={hero('trains')} search={<TrainSearch />} category="Trains"
      features={[[Search, 'Live availability', 'See AVL, RAC and WL status for every class instantly.'], [Ticket, 'PNR status', 'Track confirmation and berth details in one tap.'], [Utensils, 'Pantry info', 'Know which trains serve food on board.'], [ShieldCheck, 'Instant refunds', 'Cancel online and get refunds straight to your wallet.']]}
      faqs={[['What do AVL, RAC and WL mean?', 'AVL means seats are available. RAC (Reservation Against Cancellation) gives you a shared berth. WL (Waitlist) tickets confirm only if others cancel.'], ['How many passengers per booking?', 'You can book up to 6 passengers in a single booking.']]}>
      <section className="section" style={{ paddingTop: 0 }} id="status"><div className="container narrow"><StatusTabs /></div></section>
    </Landing>
  );
}
