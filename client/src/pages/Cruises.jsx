import { Link } from 'react-router-dom';
import { Ship, Moon, Star } from 'lucide-react';
import { Hero, Img, Skeleton, WishButton } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr } from '../lib/format.js';
import { useState } from 'react';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function Cruises() {
  useTitle('Cruises');
  const { data, loading } = useApi('/cruises');
  const [len, setLen] = useState('');
  const list = (data || []).filter((c) => !len || (len === 'short' ? c.nights <= 4 : c.nights > 4));
  return (
    <>
      <Hero title={<>Set sail, <em>in style</em>.</>} sub="Ocean voyages from India and around the world — dining, entertainment and stunning ports included." image={hero('cruises')} small />
      <div className="container section">
        <div className="row wrap gap-sm mb">
          {[['', 'All cruises'], ['short', 'Up to 4 nights'], ['long', '5+ nights']].map(([k, l]) => <button key={k} className={`chip ${len === k ? 'active' : ''}`} onClick={() => setLen(k)}>{l}</button>)}
        </div>
        {loading ? <div className="grid g3"><Skeleton h={340} count={3} /></div> : (
          <div className="grid g3">
            {list.map((c) => (
              <Link key={c.id} to={`/cruises/${c.id}`} className="card card-hover" style={{ overflow: 'hidden' }}>
                <div className="media" style={{ aspectRatio: '16/10' }}>
                  <Img src={c.image} alt={c.name} />
                  <div className="fav"><WishButton item={{ key: `cruise:${c.id}`, kind: 'cruise', title: `${c.name} Cruise`, subtitle: c.route, image: c.image, price: c.price, link: `/cruises/${c.id}` }} /></div>
                </div>
                <div className="tile-body">
                  <div className="row-between small muted"><span className="row gap-sm"><Ship size={14} /> {c.line}</span><span className="row gap-sm"><Star size={13} fill="var(--gold)" color="var(--gold)" /> {c.rating}</span></div>
                  <h3 style={{ margin: '8px 0 4px' }}>{c.name}</h3>
                  <div className="small muted mb">{c.route}</div>
                  <div className="row-between"><span className="badge"><Moon size={11} /> {c.nights} nights</span><div className="right"><div className="tiny muted">from</div><div className="price">{inr(c.price)}</div></div></div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
