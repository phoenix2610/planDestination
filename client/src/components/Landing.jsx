import { Link } from 'react-router-dom';
import { Accordion, Img } from './UI.jsx';
import { OfferCard } from '../pages/Home.jsx';
import { useApi } from '../lib/hooks.js';

export default function Landing({ eyebrow, title, sub, image, search, category, features = [], faqs = [], children }) {
  const offers = useApi('/offers');
  const list = (offers.data || []).filter((o) => o.category === category || o.category === 'All').slice(0, 3);
  return (
    <>
      <section className="hero">
        <div className="hero-bg"><Img src={image} alt="" /></div>
        <div className="container">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1>{title}</h1>
          {sub && <p className="lead">{sub}</p>}
        </div>
      </section>
      <div className="container pull-up">
        <div className="search-shell"><div className="search-body">{search}</div></div>
      </div>
      {features.length > 0 && (
        <section className="section" style={{ paddingTop: 64 }}>
          <div className="container">
            <div className="why">
              {features.map(([I, t, d]) => <div className="card" key={t}><div className="ico"><I size={22} /></div><h3>{t}</h3><p className="small muted mb-0">{d}</p></div>)}
            </div>
          </div>
        </section>
      )}
      {children}
      {list.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="section-head"><div><span className="eyebrow">Offers</span><h2>Save more on {category === 'All' ? 'your trip' : category.toLowerCase()}</h2></div><Link to="/offers" className="btn btn-ghost btn-sm">All offers</Link></div>
            <div className="grid g3">{list.map((o, i) => <OfferCard key={o.code} o={o} i={i + 3} />)}</div>
          </div>
        </section>
      )}
      {faqs.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container narrow">
            <h2 className="center">Frequently asked questions</h2>
            <div className="card card-pad mt"><Accordion items={faqs} /></div>
          </div>
        </section>
      )}
    </>
  );
}
