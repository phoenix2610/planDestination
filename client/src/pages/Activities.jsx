import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mountain, Clock, Zap } from 'lucide-react';
import { ActivitySearch } from '../components/SearchForms.jsx';
import { Hero, Img, Skeleton, Rating, Empty, WishButton } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr } from '../lib/format.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function Activities() {
  const [sp] = useSearchParams();
  const city = sp.get('city') || 'GOI';
  const { data, loading } = useApi('/activities', { city });
  useTitle(`Things to do in ${data?.city?.city || ''}`);
  const [cat, setCat] = useState('');
  const list = (data?.results || []).filter((a) => !cat || a.category === cat);
  const cats = [...new Set((data?.results || []).map((a) => a.category))];
  return (
    <>
      <Hero title={<>Experiences worth <em>the journey</em>.</>} sub="Tours, adventures, food trails and wellness — bookable in seconds." image={hero('activities')} />
      <div className="container pull-up"><div className="search-shell"><div className="search-body"><ActivitySearch key={city} initial={{ city }} /></div></div></div>
      <div className="container section">
        <div className="row-between wrap mb">
          <h2 className="mb-0">Things to do in {data?.city?.city}</h2>
          <div className="row wrap gap-sm">
            <button className={`chip ${!cat ? 'active' : ''}`} onClick={() => setCat('')}>All</button>
            {cats.map((c) => <button key={c} className={`chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
          </div>
        </div>
        {loading ? <div className="grid g3"><Skeleton h={300} count={3} /></div> : list.length ? (
          <div className="grid g3">
            {list.map((a) => (
              <Link key={a.id} to={`/activities/${a.id}`} className="card card-hover" style={{ overflow: 'hidden' }}>
                <div className="media" style={{ aspectRatio: '16/10' }}>
                  <Img src={a.image} alt={a.name} />
                  <div className="fav"><WishButton item={{ key: `act:${a.id}`, kind: 'activity', title: a.name, subtitle: a.city, image: a.image, price: a.price, link: `/activities/${a.id}` }} /></div>
                  <span className="badge badge-dark" style={{ position: 'absolute', left: 12, bottom: 12 }}>{a.category}</span>
                </div>
                <div className="tile-body">
                  <h3 style={{ fontSize: 16 }}>{a.name}</h3>
                  <div className="row wrap small muted mb" style={{ gap: 10 }}><span className="row gap-sm"><Clock size={13} /> {a.hours} hrs</span>{a.instant && <span className="row gap-sm green"><Zap size={13} /> Instant confirmation</span>}</div>
                  <div className="row-between"><Rating value={a.rating} count={a.reviews} /><div className="price">{inr(a.price)}</div></div>
                </div>
              </Link>
            ))}
          </div>
        ) : <Empty icon={Mountain} title="No experiences found" />}
      </div>
    </>
  );
}
