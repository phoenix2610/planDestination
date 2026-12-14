import { useSearchParams } from 'react-router-dom';
import { TreePalm } from 'lucide-react';
import { HolidaySearch } from '../components/SearchForms.jsx';
import { Skeleton, Empty, Hero } from '../components/UI.jsx';
import { PackageCard } from './Home.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { useState } from 'react';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

const THEMES = ['Honeymoon', 'Family', 'Adventure', 'Beach', 'Mountains', 'Luxury', 'Heritage', 'Nature', 'Friends'];

export default function Holidays() {
  useTitle('Holiday Packages');
  const [sp, setSp] = useSearchParams();
  const theme = sp.get('theme') || '';
  const region = sp.get('region') || '';
  const q = sp.get('q') || '';
  const [sort, setSort] = useState('popular');
  const { data, loading } = useApi('/holidays', { theme, region, q });
  const set = (k, v) => {
    v ? sp.set(k, v) : sp.delete(k);
    setSp(sp);
  };
  const list = [...(data || [])].sort({ popular: (a, b) => b.reviewsCount - a.reviewsCount, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, short: (a, b) => a.nights - b.nights }[sort]);
  return (
    <>
      <Hero title={<>Journeys, <em>handcrafted</em>.</>} sub="All-inclusive packages with stays, transfers, sightseeing and 24×7 on-trip support." image={hero('holidays')} />
      <div className="container pull-up"><div className="search-shell"><div className="search-body"><HolidaySearch /></div></div></div>
      <div className="container section">
        <div className="row-between wrap mb">
          <div className="row wrap gap-sm">
            {[['', 'All'], ['india', 'India'], ['intl', 'International']].map(([k, l]) => <button key={k} className={`chip ${region === k ? 'active' : ''}`} onClick={() => set('region', k)}>{l}</button>)}
            <span style={{ width: 1, height: 24, background: 'var(--line)' }} />
            {THEMES.map((t) => <button key={t} className={`chip ${theme === t ? 'active' : ''}`} onClick={() => set('theme', theme === t ? '' : t)}>{t}</button>)}
          </div>
          <select className="input" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="popular">Most popular</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="short">Shortest first</option>
          </select>
        </div>
        {q && <p className="muted">Showing results for “{q}” <button className="link" onClick={() => set('q', '')}>Clear</button></p>}
        {loading ? <div className="grid g4"><Skeleton h={340} count={4} /></div> : list.length ? (
          <div className="grid g4">{list.map((p) => <PackageCard key={p.id} p={p} />)}</div>
        ) : <Empty icon={TreePalm} title="No packages found" text="Try another destination or theme." />}
      </div>
    </>
  );
}
