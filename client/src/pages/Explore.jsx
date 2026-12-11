import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Compass, Thermometer, Plane, BedDouble, Globe2 } from 'lucide-react';
import { Hero, Img, Skeleton, Empty, Field } from '../components/UI.jsx';
import { CityPicker } from '../components/SearchForms.jsx';
import { useApi, useTitle, useDebounce } from '../lib/hooks.js';
import { inr, addDays, today, iso } from '../lib/format.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

const months = () => Array.from({ length: 6 }, (_, i) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + i + (i === 0 && new Date().getDate() > 20 ? 1 : 0));
  return [iso(d).slice(0, 7), d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })];
});

export default function Explore() {
  useTitle('Explore by budget');
  const [sp] = useSearchParams();
  const [origin, setOrigin] = useState('DEL');
  const [budget, setBudget] = useState(+sp.get('budget') || 60000);
  const [nights, setNights] = useState(3);
  const [travellers, setTravellers] = useState(2);
  const [month, setMonth] = useState(months()[1][0]);
  const [scope, setScope] = useState('all');
  const db = useDebounce(budget, 300);
  const { data, loading } = useApi('/explore', { origin, budget: db, nights, travellers, month });
  const list = (data || []).filter((d) => scope === 'all' || (scope === 'intl' ? d.intl : !d.intl));
  const date = `${month}-15` < today() ? addDays(today(), 7) : `${month}-15`;
  return (
    <>
      <Hero title={<>Where might you <em>go</em>?</>} sub="Set your budget, dates and crew size — we’ll show every destination that fits, flights and stays included." image={hero('explore')} />
      <div className="container pull-up">
        <div className="search-shell"><div className="search-body" style={{ paddingBottom: 22 }}>
          <div className="search-row" style={{ gridTemplateColumns: '1.2fr 1fr 1fr' }}>
            <CityPicker label="Flying from" value={origin} onChange={setOrigin} />
            <label className="sfield"><div className="label">Month</div><select value={month} onChange={(e) => setMonth(e.target.value)}>{months().map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><div className="sub">Travel window</div></label>
            <label className="sfield"><div className="label">Nights · travellers</div>
              <div className="row" style={{ marginTop: 4 }}><select value={nights} onChange={(e) => setNights(+e.target.value)}>{[2, 3, 4, 5, 6, 7, 10].map((n) => <option key={n} value={n}>{n} nights</option>)}</select><select value={travellers} onChange={(e) => setTravellers(+e.target.value)}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n} pax</option>)}</select></div>
              <div className="sub">Return flights + hotel</div></label>
          </div>
          <div className="mt">
            <Field label={`Total budget · ${inr(budget)}`}><input type="range" min={10000} max={500000} step={5000} value={budget} onChange={(e) => setBudget(+e.target.value)} /></Field>
            <div className="row-between tiny muted"><span>{inr(10000)}</span><span>{inr(500000)}</span></div>
          </div>
        </div></div>
      </div>
      <div className="container section">
        <div className="row-between wrap mb">
          <h2 className="mb-0">{list.length} destinations fit your budget</h2>
          <div className="row gap-sm">{[['all', 'All'], ['india', 'India'], ['intl', 'International']].map(([k, l]) => <button key={k} className={`chip ${scope === k ? 'active' : ''}`} onClick={() => setScope(k)}>{l}</button>)}</div>
        </div>
        {loading ? <div className="grid g4"><Skeleton h={320} count={4} /></div> : list.length ? (
          <div className="grid g4">
            {list.map((d) => (
              <div key={d.code} className="card card-hover" style={{ overflow: 'hidden' }}>
                <div className="media" style={{ aspectRatio: '4/3' }}>
                  <Img src={d.image} alt={d.city} />
                  <span className="badge badge-dark" style={{ position: 'absolute', left: 12, top: 12 }}>{d.intl ? <><Globe2 size={11} /> {d.country}</> : 'India'}</span>
                  <span className="badge" style={{ position: 'absolute', right: 12, top: 12, background: 'rgba(255,255,255,.9)', color: '#141a2e' }}><Thermometer size={11} /> {d.temp}°C</span>
                </div>
                <div className="tile-body">
                  <div className="row-between"><h3 className="mb-0">{d.city}</h3><span className="badge badge-brand">{d.vibe}</span></div>
                  <div className="col small muted mt" style={{ gap: 4 }}>
                    <span className="row gap-sm"><Plane size={13} /> Return flight {inr(d.flightPerPerson)} / person</span>
                    <span className="row gap-sm"><BedDouble size={13} /> Hotels ~{inr(d.hotelPerNight)} / night</span>
                  </div>
                  <div className="row-between mt">
                    <div><div className="tiny muted">Est. total</div><div className="price">{inr(d.total)}</div></div>
                    <div className="meter" style={{ width: 70 }} title={`${Math.round((d.total / budget) * 100)}% of budget`}><i style={{ width: `${Math.min(100, (d.total / budget) * 100)}%` }} /></div>
                  </div>
                  <div className="grid g2 mt" style={{ gap: 8 }}>
                    <Link className="btn btn-outline btn-sm" to={`/flights/search?from=${origin}&to=${d.code}&date=${date}&ret=${addDays(date, nights)}&cabin=economy&adults=${travellers}&children=0&infants=0`}>Flights</Link>
                    <Link className="btn btn-primary btn-sm" to={`/hotels/search?city=${d.code}&in=${date}&out=${addDays(date, nights)}&rooms=${Math.ceil(travellers / 2)}&guests=${travellers}`}>Hotels</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : <Empty icon={Compass} title="Nothing fits just yet" text="Try raising your budget, fewer nights or a different month." />}
      </div>
    </>
  );
}
