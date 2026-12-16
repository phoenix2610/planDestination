import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Clock, CalendarCheck, FileCheck2, Headphones, ShieldCheck, Search } from 'lucide-react';
import { Hero, Skeleton } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr } from '../lib/format.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function Visa() {
  useTitle('Visa');
  const { data, loading } = useApi('/visas');
  const [q, setQ] = useState('');
  const list = (data || []).filter((v) => v.country.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Hero title={<>Visas, <em>handled</em>.</>} sub="Expert-assisted applications with doorstep document pickup and real-time tracking." image={hero('visa')}>
        <div className="row" style={{ maxWidth: 520, marginTop: 20, background: 'var(--card)', borderRadius: 2, padding: 6 }}>
          <Search size={18} color="#9aa2b6" style={{ marginLeft: 12 }} />
          <input className="grow" style={{ border: 0, outline: 0, padding: 10, color: 'var(--ink)' }} placeholder="Search country" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </Hero>
      <div className="container section">
        <div className="why mb" style={{ marginBottom: 32 }}>
          {[[FileCheck2, '99% approval rate', 'Applications reviewed by visa experts.'], [Clock, 'On-time processing', 'Clear timelines for every country.'], [Headphones, 'Dedicated support', 'A visa expert assigned to each case.'], [ShieldCheck, 'Secure documents', 'Encrypted uploads, deleted after processing.']].map(([I, t, d]) => <div className="card" key={t}><div className="ico"><I size={22} /></div><h3>{t}</h3><p className="small muted mb-0">{d}</p></div>)}
        </div>
        <h2>Popular visa destinations</h2>
        {loading ? <div className="grid g4"><Skeleton h={180} count={4} /></div> : (
          <div className="grid g4">
            {list.map((v) => (
              <Link key={v.slug} to={`/visa/${v.slug}`} className="card card-pad card-hover col" style={{ gap: 8 }}>
                <div style={{ fontSize: 38 }}>{v.flag}</div>
                <h3 className="mb-0">{v.country}</h3>
                <div className="small muted">{v.type}</div>
                <div className="row wrap gap-sm small"><span className="badge"><Clock size={11} /> {v.days}</span><span className="badge"><CalendarCheck size={11} /> Stay {v.stay}</span></div>
                <div className="row-between mt" style={{ marginTop: 'auto' }}><span className="price" style={{ fontSize: 18 }}>{inr(v.fee)}</span><span className="link small">Apply →</span></div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
