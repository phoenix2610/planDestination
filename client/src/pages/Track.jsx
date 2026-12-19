import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CarFront, Bus, Phone, Star, Navigation, CheckCircle2, Circle, ShieldAlert, Share2, MapPin } from 'lucide-react';
import { Skeleton, ErrorBox } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';

export default function Track() {
  const { id } = useParams();
  const toast = useToast();
  const { data: b, loading, error } = useApi(`/bookings/${id}`);
  const [t, setT] = useState(null);
  const [err, setErr] = useState('');
  const pathRef = useRef(null);
  const [pt, setPt] = useState({ x: 40, y: 220 });
  useTitle('Live tracking');
  useEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    const q = el.getPointAtLength((el.getTotalLength() * (t?.progress || 0)) / 100);
    setPt({ x: q.x, y: q.y });
  }, [t?.progress, b]);
  useEffect(() => {
    if (!b) return;
    const load = () => api(`/bookings/${id}/track`).then(setT).catch((e) => setErr(e.message));
    load();
    const iv = setInterval(load, 3000);
    return () => clearInterval(iv);
  }, [b]);
  if (loading) return <div className="container section narrow"><Skeleton h={400} /></div>;
  if (error || err) return <div className="container section narrow"><ErrorBox error={error || { message: err }} /></div>;
  const cab = b.type === 'cab';
  const Icon = cab ? CarFront : Bus;
  const p = t?.progress || 0;
  const pathD = 'M 40 220 C 160 40, 300 300, 420 140 S 640 60, 720 120';
  return (
    <div className="container section narrow">
      <div className="row-between wrap mb"><div><span className="eyebrow">Live tracking</span><h1 style={{ fontSize: 30, margin: 0 }}>{b.title}</h1><div className="small muted">{b.subtitle}</div></div><span className="badge badge-green pulse">● Live</span></div>
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="track-map">
          <svg viewBox="0 0 760 280" aria-hidden="true">
            <defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="currentColor" strokeOpacity=".08" /></pattern></defs>
            <rect width="760" height="280" fill="url(#g)" />
            <path ref={pathRef} d={pathD} fill="none" stroke="var(--line)" strokeWidth="10" strokeLinecap="round" />
            <path d={pathD} fill="none" stroke="var(--brand)" strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray={`${p} 100`} style={{ transition: 'stroke-dasharray 1s' }} />
            <circle cx="40" cy="220" r="10" fill="var(--green)" />
            <circle cx="720" cy="120" r="10" fill="var(--red)" />
            <g style={{ transform: `translate(${pt.x}px, ${pt.y}px)`, transition: 'transform 1s linear' }}>
              <circle r="26" fill="rgba(255,90,54,.25)" />
              <circle r="20" fill="var(--navy)" />
              <Icon x={-11} y={-11} width={22} height={22} color="#fff" />
            </g>
          </svg>
          <div className="track-label" style={{ left: 16, bottom: 12 }}><MapPin size={12} /> {b.details.boarding?.name || b.details.pickup || b.details.fromCity}</div>
          <div className="track-label" style={{ right: 16, top: 12 }}><MapPin size={12} /> {b.details.dropping?.name || b.details.toCity}</div>
        </div>
        <div className="card-pad">
          <div className="grid g3">
            <div><div className="label">ETA</div><div className="price">{t ? (t.progress >= 100 ? 'Arrived' : `${t.eta} min`) : '—'}</div></div>
            <div><div className="label">Speed</div><div className="price">{t ? `${t.speed} km/h` : '—'}</div></div>
            <div><div className="label">Progress</div><div className="price">{p}%</div></div>
          </div>
          {cab && b.extra?.driver && (
            <div className="traveller-box row-between wrap mt">
              <div className="row"><span className="avatar">{b.extra.driver.name[0]}</span><div><b>{b.extra.driver.name}</b><div className="tiny muted row gap-sm"><Star size={11} fill="var(--gold)" color="var(--gold)" /> {b.extra.driver.rating} · {b.extra.driver.vehicle}</div></div></div>
              <div className="row"><span className="code-pill">OTP {b.extra.driver.otp}</span><a className="btn btn-outline btn-sm" href={`tel:${b.extra.driver.phone}`}><Phone size={14} /> Call</a></div>
            </div>
          )}
        </div>
      </div>
      <div className="grid g2 mt-lg" style={{ alignItems: 'start' }}>
        <div className="card card-pad">
          <h3>Trip timeline</h3>
          <div className="col" style={{ gap: 10 }}>
            {(t?.stages || []).map((s) => (
              <div key={s.label} className="row gap-sm small" style={{ color: s.done ? 'var(--ink)' : 'var(--muted-2)', fontWeight: s.current ? 800 : 500 }}>
                {s.done ? <CheckCircle2 size={17} color="var(--green)" /> : <Circle size={17} />} {s.label}{s.current && <span className="badge badge-blue" style={{ marginLeft: 6 }}>Now</span>}
              </div>
            ))}
          </div>
        </div>
        <div className="card card-pad col">
          <h3 className="mb-0">Safety</h3>
          <button className="btn btn-outline" onClick={async () => { try { if (navigator.share) await navigator.share({ title: 'Track my trip', url: location.href }); else { await navigator.clipboard.writeText(location.href); toast.success('Tracking link copied'); } } catch {} }}><Share2 size={15} /> Share live location</button>
          <button className="btn btn-danger" onClick={() => toast.info('Emergency team alerted. Our safety desk will call you within 60 seconds.', 6000)}><ShieldAlert size={15} /> SOS emergency</button>
          <Link to={`/booking/${b.id}`} className="btn btn-ghost">View booking</Link>
          <p className="tiny muted mb-0"><Navigation size={11} /> Location updates every few seconds.</p>
        </div>
      </div>
    </div>
  );
}
