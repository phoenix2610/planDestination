import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Hero, Img, Skeleton } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { fmtDate } from '../lib/format.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function Guides() {
  useTitle('Travel Guides');
  const { data, loading } = useApi('/guides');
  const [tag, setTag] = useState('');
  const tags = [...new Set((data || []).map((g) => g.tag))];
  const list = (data || []).filter((g) => !tag || g.tag === tag);
  const [first, ...rest] = list;
  return (
    <>
      <Hero title={<>The <em>Journal</em></>} sub="Itineraries, tips and inspiration from our travel editors." image={hero('journal')} small />
      <div className="container section">
        <div className="row wrap gap-sm mb"><button className={`chip ${!tag ? 'active' : ''}`} onClick={() => setTag('')}>All</button>{tags.map((t) => <button key={t} className={`chip ${tag === t ? 'active' : ''}`} onClick={() => setTag(t)}>{t}</button>)}</div>
        {loading ? <Skeleton h={300} count={2} /> : first && (
          <>
            <Link to={`/guides/${first.slug}`} className="card card-hover grid g2 mb" style={{ overflow: 'hidden', gap: 0, marginBottom: 24 }}>
              <div className="media" style={{ minHeight: 280 }}><Img src={first.image} alt="" /></div>
              <div className="card-pad col" style={{ justifyContent: 'center', padding: 32 }}>
                <span className="badge badge-blue" style={{ alignSelf: 'flex-start' }}>{first.tag}</span>
                <h2 className="mb-0">{first.title}</h2>
                <p className="muted mb-0">{first.excerpt}</p>
                <span className="small muted">{first.author} · {fmtDate(first.date)} · {first.read} min read</span>
              </div>
            </Link>
            <div className="grid g3">
              {rest.map((g) => (
                <Link key={g.slug} to={`/guides/${g.slug}`} className="card card-hover" style={{ overflow: 'hidden' }}>
                  <div className="media" style={{ aspectRatio: '16/10' }}><Img src={g.image} alt="" /></div>
                  <div className="tile-body"><span className="badge badge-blue">{g.tag}</span><h3 style={{ fontSize: 17, margin: '10px 0 6px' }}>{g.title}</h3><span className="tiny muted">{g.author} · {g.read} min read</span></div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
