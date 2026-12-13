import { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, MapPin, Hotel, X, Check, GitCompareArrows, Minus } from 'lucide-react';
import { Modal } from '../components/UI.jsx';
import { addRecentSearch } from '../lib/recent.js';
import { StaySearch } from '../components/SearchForms.jsx';
import { Img, Stars, Rating, Skeleton, Empty, ErrorBox, WishButton } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr, fmtDay, nightsBetween } from '../lib/format.js';

export default function StayResults({ kind }) {
  const [sp] = useSearchParams();
  const q = Object.fromEntries(sp);
  const hotel = kind === 'hotel';
  const { data, loading, error, reload } = useApi(hotel ? '/hotels' : '/homestays', { city: q.city });
  useTitle(`${hotel ? 'Hotels' : 'Homestays'} in ${data?.city?.city || q.city}`);
  const [modify, setModify] = useState(false);
  const [sort, setSort] = useState('popular');
  const [showF, setShowF] = useState(false);
  const blank = { stars: [], minRating: 0, amen: [], maxPrice: null, freeCancel: false, couples: false, search: '' };
  const [f, setF] = useState(blank);
  useEffect(() => { setModify(false); setF(blank); }, [sp.toString()]);
  const [cmp, setCmp] = useState([]);
  const [cmpOpen, setCmpOpen] = useState(false);
  useEffect(() => {
    if (data?.city) addRecentSearch({ title: `${hotel ? 'Hotels' : 'Homestays'} in ${data.city.city}`, sub: `${fmtDay(q.in)} – ${fmtDay(q.out)} · ${q.guests || 2} guests`, to: `/${hotel ? 'hotels' : 'homestays'}/search?${sp.toString()}`, kind });
  }, [data]);
  const toggleCmp = (e, h) => {
    e.preventDefault();
    e.stopPropagation();
    setCmp((c) => (c.find((x) => x.id === h.id) ? c.filter((x) => x.id !== h.id) : c.length >= 3 ? [...c.slice(1), h] : [...c, h]));
  };
  const list = data?.results || [];
  const nights = Math.max(1, nightsBetween(q.in, q.out));
  const maxP = Math.max(0, ...list.map((x) => x.price));
  const minP = list.length ? Math.min(...list.map((x) => x.price)) : 0;
  const shown = useMemo(() => {
    let out = list.filter((h) =>
      (!f.stars.length || f.stars.includes(h.stars)) && h.rating >= f.minRating &&
      f.amen.every((a) => h.amenities.includes(a)) && (!f.maxPrice || h.price <= f.maxPrice) &&
      (!f.freeCancel || h.freeCancel) && (!f.couples || h.couplesFriendly) &&
      (!f.search || `${h.name} ${h.area}`.toLowerCase().includes(f.search.toLowerCase()))
    );
    const by = { popular: (a, b) => b.reviewsCount - a.reviewsCount, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, rating: (a, b) => b.rating - a.rating };
    return [...out].sort(by[sort]);
  }, [list, f, sort]);
  const toggle = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  const base = hotel ? 'hotels' : 'homestays';
  const qs = `in=${q.in}&out=${q.out}&rooms=${q.rooms || 1}&guests=${q.guests || 2}`;

  return (
    <>
      <div className="page-head">
        <div className="container">
          {!modify ? (
            <div className="modify-bar">
              <div className="mb-item"><small>{hotel ? 'City' : 'Destination'}</small><b>{data?.city?.city || q.city}</b></div>
              <div className="mb-item"><small>Check-in</small><b>{fmtDay(q.in)}</b></div>
              <div className="mb-item"><small>Check-out</small><b>{fmtDay(q.out)}</b></div>
              <div className="mb-item"><small>Guests</small><b>{q.rooms || 1} room · {q.guests || 2} guests</b></div>
              <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setModify(true)}>Modify search</button>
            </div>
          ) : <div className="search-shell"><div className="search-body"><StaySearch kind={kind} initial={q} /></div></div>}
        </div>
      </div>
      <div className="container">
        <div className="layout" style={modify ? { paddingTop: 48 } : undefined}>
          <aside className={`filters-wrap sticky ${showF ? 'open' : ''}`}>
            <div className="card filters">
              <div className="row-between mb"><h3 className="mb-0">Filters</h3><div className="row gap-sm"><button className="link small" onClick={() => setF(blank)}>Clear</button><button className="btn-icon only-sm" onClick={() => setShowF(false)} style={{ placeItems: 'center' }}><X size={16} /></button></div></div>
              <input className="input" placeholder="Search by name or area" value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })} />
              <h4 style={{ marginTop: 18 }}>Price per night · up to {inr(f.maxPrice || maxP)}</h4>
              {list.length > 0 && <input type="range" min={minP} max={maxP} step={100} value={f.maxPrice || maxP} onChange={(e) => setF({ ...f, maxPrice: +e.target.value })} />}
              <h4>Star rating</h4>
              <div className="row wrap gap-sm">{[5, 4, 3].map((s) => <button key={s} className={`chip ${f.stars.includes(s) ? 'active' : ''}`} onClick={() => toggle('stars', s)}>{s}★</button>)}</div>
              <h4>Guest rating</h4>
              <div className="row wrap gap-sm">{[[0, 'Any'], [4, '4+'], [4.5, '4.5+']].map(([v, l]) => <button key={v} className={`chip ${f.minRating === v ? 'active' : ''}`} onClick={() => setF({ ...f, minRating: v })}>{l}</button>)}</div>
              <h4>Popular filters</h4>
              <label className="check"><input type="checkbox" checked={f.freeCancel} onChange={() => setF({ ...f, freeCancel: !f.freeCancel })} /> Free cancellation</label>
              <label className="check"><input type="checkbox" checked={f.couples} onChange={() => setF({ ...f, couples: !f.couples })} /> Couple friendly</label>
              <h4>Amenities</h4>
              {['Swimming Pool', 'Free Wi-Fi', 'Spa', 'Breakfast', 'Parking', 'Gym', 'Pet Friendly', 'Kitchen'].map((a) => (
                <label className="check" key={a}><input type="checkbox" checked={f.amen.includes(a)} onChange={() => toggle('amen', a)} /> {a}</label>
              ))}
            </div>
          </aside>
          <div>
            <div className="row-between wrap mb">
              <h2 className="mb-0" style={{ fontSize: 22 }}>{shown.length} {hotel ? 'properties' : 'homes'} in {data?.city?.city || q.city}</h2>
              <div className="row gap-sm">
                <button className="btn btn-outline btn-sm only-sm" onClick={() => setShowF(!showF)}><SlidersHorizontal size={14} /> Filters</button>
                <select className="input" style={{ width: 'auto', padding: '8px 12px' }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
                  <option value="popular">Popularity</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="rating">Guest rating</option>
                </select>
              </div>
            </div>
            {error && <ErrorBox error={error} retry={reload} />}
            {loading ? <Skeleton h={210} count={4} /> : shown.length ? (
              <div className="result-list">
                {shown.map((h) => (
                  <Link key={h.id} to={`/${base}/${h.id}?${qs}`} className="card hotel-card card-hover">
                    <div className="media">
                      <Img src={h.images[0]} alt={h.name} />
                      <div className="fav"><WishButton item={{ key: `stay:${h.id}`, kind, title: h.name, subtitle: `${h.area}, ${h.city}`, image: h.images[0], price: h.price, link: `/${base}/${h.id}?${qs}` }} /></div>
                    </div>
                    <div className="info">
                      <div className="row gap-sm"><Stars n={h.stars} />{h.host?.superhost && <span className="badge badge-gold">Superhost</span>}{h.couplesFriendly && <span className="badge">Couple friendly</span>}</div>
                      <h3 className="mb-0">{h.name}</h3>
                      <div className="small muted row gap-sm"><MapPin size={13} /> {h.area}, {h.city}</div>
                      <div className="amen">{h.amenities.slice(0, 5).map((a) => <span key={a}>{a}</span>)}{h.amenities.length > 5 && <span>+{h.amenities.length - 5}</span>}</div>
                      {h.freeCancel && <div className="small green row gap-sm"><Check size={14} /> Free cancellation till 24 hrs before check-in</div>}
                      <div className="small muted">{h.rooms[0].name} · {h.rooms[0].size}</div>
                    </div>
                    <div className="side">
                      <Rating value={h.rating} count={h.reviewsCount} />
                      <div>
                        <div className="strike">{inr(h.originalPrice)}</div>
                        <div className="price">{inr(h.price)}</div>
                        <div className="tiny muted">per night + taxes</div>
                        <div className="tiny bold mt" style={{ marginTop: 4 }}>{inr(h.price * nights * (+q.rooms || 1))} for {nights} night{nights > 1 ? 's' : ''}</div>
                      </div>
                      <label className="check tiny" onClick={(e) => toggleCmp(e, h)}><input type="checkbox" readOnly checked={!!cmp.find((x) => x.id === h.id)} /> Compare</label>
                    </div>
                  </Link>
                ))}
              </div>
            ) : <Empty icon={Hotel} title="No properties match" text="Try relaxing filters." action={<button className="btn btn-outline" onClick={() => setF(blank)}>Clear filters</button>} />}
          </div>
        </div>
      </div>
      {cmp.length > 0 && (
        <div className="rt-bar">
          <div className="container row-between wrap">
            <div className="row wrap gap-sm">
              {cmp.map((h) => <span key={h.id} className="badge" style={{ background: 'rgba(255,255,255,.12)', color: '#fff', padding: '6px 10px' }}>{h.name} <button onClick={(e) => toggleCmp(e, h)} style={{ background: 'none', border: 0, color: '#fff', padding: 0, marginLeft: 4 }} aria-label="Remove"><X size={12} /></button></span>)}
              {cmp.length < 2 && <span className="small" style={{ color: '#9fb0d8' }}>Select at least 2 to compare</span>}
            </div>
            <div className="row"><button className="link small" style={{ color: '#9fb0d8' }} onClick={() => setCmp([])}>Clear</button><button className="btn btn-primary" disabled={cmp.length < 2} onClick={() => setCmpOpen(true)}><GitCompareArrows size={16} /> Compare {cmp.length}</button></div>
          </div>
        </div>
      )}
      <Modal open={cmpOpen} onClose={() => setCmpOpen(false)} title="Compare properties" size="lg">
        <div className="table-wrap">
          <table className="table cmp-table">
            <tbody>
              <tr><th></th>{cmp.map((h) => <td key={h.id}><div className="media" style={{ aspectRatio: '4/3', borderRadius: 2 }}><Img src={h.images[0]} alt="" /></div><b className="small" style={{ display: 'block', marginTop: 8 }}>{h.name}</b><div className="tiny muted">{h.area}</div></td>)}</tr>
              {[['Price / night', (h) => <b>{inr(h.price)}</b>], ['Total stay', (h) => inr(h.price * nights * (+q.rooms || 1))], ['Stars', (h) => <Stars n={h.stars} />], ['Guest rating', (h) => <Rating value={h.rating} count={h.reviewsCount} />],
                ['Free cancellation', (h) => (h.freeCancel ? <Check size={16} color="var(--green)" /> : <Minus size={16} color="var(--muted-2)" />)], ['Couple friendly', (h) => (h.couplesFriendly ? <Check size={16} color="var(--green)" /> : <Minus size={16} color="var(--muted-2)" />)],
                ['Top room', (h) => <span className="small">{h.rooms[h.rooms.length - 1].name}</span>]].map(([k, fn]) => <tr key={k}><th>{k}</th>{cmp.map((h) => <td key={h.id}>{fn(h)}</td>)}</tr>)}
              {[...new Set(cmp.flatMap((h) => h.amenities))].sort().map((a) => <tr key={a}><th className="tiny">{a}</th>{cmp.map((h) => <td key={h.id}>{h.amenities.includes(a) ? <Check size={16} color="var(--green)" /> : <Minus size={16} color="var(--muted-2)" />}</td>)}</tr>)}
              <tr><th></th>{cmp.map((h) => <td key={h.id}><Link className="btn btn-primary btn-sm" to={`/${base}/${h.id}?${qs}`}>View</Link></td>)}</tr>
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
}
