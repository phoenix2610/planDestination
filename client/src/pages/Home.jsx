import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { recentViews, recentSearches, clearRecent } from '../lib/recent.js';
import { ShieldCheck, Headphones, BadgePercent, Wallet, Copy, ArrowRight, Sparkles, Lock, Smartphone, Zap, Clock, Search, Route, Compass, Gift, Flame } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { SearchWidget } from '../components/SearchForms.jsx';
import { Img, Rating, Accordion, Skeleton, WishButton } from '../components/UI.jsx';
import { MODULES } from '../lib/modules.js';
import { useApi, useTitle } from '../lib/hooks.js';
import { inr, addDays, today } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

const DESTS = [
  ['GOI', 'Goa', 'Beaches & sunsets'], ['JAI', 'Jaipur', 'The Pink City'], ['IXL', 'Leh', 'Land of high passes'], ['UDR', 'Udaipur', 'City of lakes'],
  ['DXB', 'Dubai', 'Skylines & souks'], ['SIN', 'Singapore', 'Garden city'], ['DPS', 'Bali', 'Island of the gods'], ['MLE', 'Maldives', 'Overwater bliss']
];

export function OfferCard({ o, i }) {
  const toast = useToast();
  return (
    <div className="card offer-card card-hover">
      <div className="thumb"><Img src={u(HOTEL[(i * 5 + 2) % HOTEL.length], 300, 300)} alt="" /></div>
      <div className="grow col" style={{ gap: 6 }}>
        <span className="badge badge-brand" style={{ alignSelf: 'flex-start' }}>{o.category}</span>
        <div className="bold">{o.title}</div>
        <div className="small muted">{o.desc}</div>
        <div className="row-between" style={{ marginTop: 'auto' }}>
          <span className="code-pill">{o.code}</span>
          <button className="link small row gap-sm" onClick={() => { navigator.clipboard?.writeText(o.code); toast.success(`Copied ${o.code}`); }}><Copy size={13} /> Copy</button>
        </div>
      </div>
    </div>
  );
}

export function PackageCard({ p }) {
  return (
    <Link to={`/holidays/${p.id}`} className="card card-hover pkg-card" style={{ overflow: 'hidden', display: 'block' }}>
      <div className="media">
        <Img src={p.image} alt={p.name} />
        <div className="fav"><WishButton item={{ key: `holiday:${p.id}`, kind: 'holiday', title: p.name, subtitle: `${p.nights}N/${p.nights + 1}D · ${p.dest}`, image: p.image, price: p.price, link: `/holidays/${p.id}` }} /></div>
        <span className="badge badge-dark" style={{ position: 'absolute', left: 12, bottom: 12 }}>{p.nights}N / {p.nights + 1}D</span>
      </div>
      <div className="tile-body">
        <div className="row-between small"><span className="muted">{p.dest}</span><Rating value={p.rating} /></div>
        <h3 style={{ margin: '8px 0', fontSize: 16 }}>{p.name}</h3>
        <div className="row wrap gap-sm mb">{p.themes.slice(0, 3).map((t) => <span key={t} className="badge">{t}</span>)}</div>
        <div className="row-between">
          <div><span className="strike">{inr(p.originalPrice)}</span><div className="price">{inr(p.price)}<span className="tiny muted" style={{ fontWeight: 600 }}> /person</span></div></div>
          <span className="btn btn-outline btn-sm">View</span>
        </div>
      </div>
    </Link>
  );
}

function FlashSale() {
  const end = () => { const d = new Date(); d.setHours(23, 59, 59, 999); return d; };
  const [left, setLeft] = useState(end() - Date.now());
  useEffect(() => { const t = setInterval(() => setLeft(end() - Date.now()), 1000); return () => clearInterval(t); }, []);
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const sec = Math.floor((left % 60000) / 1000);
  return (
    <div className="flash">
      <div className="row" style={{ gap: 16 }}>
        <span className="flash-ico"><Flame size={22} /></span>
        <div><b style={{ fontSize: 18 }}>The Residences Edit: up to 25% off</b><div className="small" style={{ opacity: .8, fontWeight: 300 }}>Code <b>STAYCATION</b> for hotels, <b>VILLAVIBES</b> for private homes. Until midnight.</div></div>
      </div>
      <div className="row">
        {[[h, 'hrs'], [m, 'min'], [sec, 'sec']].map(([v, l]) => <div key={l} className="flash-t"><b>{String(v).padStart(2, '0')}</b><small>{l}</small></div>)}
        <Link to="/hotels" className="btn btn-dark">Discover</Link>
      </div>
    </div>
  );
}

function Recent() {
  const [views, setViews] = useState(recentViews());
  const [searches, setSearches] = useState(recentSearches());
  if (!views.length && !searches.length) return null;
  return (
    <section className="section" style={{ paddingBottom: 0 }}>
      <div className="container">
        <div className="section-head"><div><span className="eyebrow">Welcome back</span><h2>Continue your journey</h2></div><button className="link small" onClick={() => { clearRecent(); setViews([]); setSearches([]); }}>Clear history</button></div>
        {searches.length > 0 && (
          <div className="row wrap gap-sm mb">
            {searches.slice(0, 6).map((r) => <Link key={r.to} to={r.to} className="recent-chip"><Search size={14} /><span><b>{r.title}</b><small>{r.sub}</small></span></Link>)}
          </div>
        )}
        {views.length > 0 && (
          <div className="strip">
            {views.slice(0, 8).map((v) => (
              <Link key={v.key} to={v.link} className="card card-hover" style={{ overflow: 'hidden' }}>
                <div className="media" style={{ aspectRatio: '16/10' }}><Img src={v.image} alt="" /><span className="badge badge-dark" style={{ position: 'absolute', left: 10, top: 10, textTransform: 'capitalize' }}><Clock size={11} /> {v.kind}</span></div>
                <div className="tile-body"><b className="small">{v.title}</b><div className="tiny muted">{v.subtitle}</div>{v.price && <div className="small bold mt" style={{ marginTop: 6 }}>from {inr(v.price)}</div>}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  const { user } = useAuth();
  useTitle('');
  const offers = useApi('/offers');
  const pkgs = useApi('/holidays');
  const guides = useApi('/guides');
  const [offerTab, setOfferTab] = useState('All');
  const cats = ['All', 'Flights', 'Hotels', 'Holidays', 'Trains', 'Buses', 'Cabs'];
  const shown = (offers.data || []).filter((o) => offerTab === 'All' || o.category === offerTab);
  const cin = addDays(today(), 7);
  const cout = addDays(today(), 9);

  return (
    <>
      <section className="hero hero-home">
        <div className="hero-bg"><Img src={hero('home', 2400)} alt="" /></div>
        <div className="container">
          <span className="eyebrow">PlanDestination · Private Travel</span>
          <h1>The world, <em>thoughtfully</em> arranged.</h1>
          <p className="lead">Flights, residences and journeys composed with care, reserved in moments, remembered for a lifetime.</p>
        </div>
      </section>
      <div className="container pull-up"><SearchWidget /></div>

      <div className="container">
        <div className="quicklinks">
          {MODULES.slice(7).map((m) => (
            <Link key={m.key} to={m.path}><m.icon size={16} color={m.color} /> {m.label}</Link>
          ))}
        </div>
      </div>

      <Recent />

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="container"><FlashSale /></div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Privileges</span><h2>Offers of the <em>season</em></h2></div>
            <div className="row wrap gap-sm">
              {cats.map((c) => <button key={c} className={`chip ${offerTab === c ? 'active' : ''}`} onClick={() => setOfferTab(c)}>{c}</button>)}
              <Link to="/offers" className="btn btn-ghost btn-sm">View all <ArrowRight size={14} /></Link>
            </div>
          </div>
          {offers.loading ? <div className="grid g3"><Skeleton h={150} count={3} /></div> : (
            <div className="grid g3">{shown.slice(0, 6).map((o, i) => <OfferCard key={o.code} o={o} i={i} />)}</div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">The collection</span><h2>Every way to travel</h2></div></div>
          <div className="module-grid">
            {MODULES.map((m) => (
              <Link key={m.key} to={m.path} className="module">
                <span className="ico" style={{ background: m.bg, color: m.color }}><m.icon size={24} /></span>
                {m.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="grid g3">
            {[[Route, 'Trip Planner', 'Build day-by-day itineraries, track your budget and share with friends.', '/planner', 'Start planning', '#0f766e'], [Compass, 'Explore by budget', 'Tell us your budget — we’ll show every destination that fits, flights and stays included.', '/explore', 'Explore now', '#b45309'], [Gift, user ? 'Refer & earn ₹250' : 'Join & get ₹500', user ? 'Invite friends — you both get ₹250, plus 500 points on their first trip.' : 'Sign up free for ₹500 in your wallet, member prices and rewards.', user ? '/refer' : '/signup', user ? 'Invite friends' : 'Create account', '#db2777']].map(([I, t, d, to, cta, c]) => (
              <Link key={t} to={to} className="card card-pad card-hover promo">
                <span className="promo-ico" style={{ background: `${c}1a`, color: c }}><I size={22} /></span>
                <h3 style={{ margin: '12px 0 6px' }}>{t}</h3>
                <p className="small muted">{d}</p>
                <span className="link small row gap-sm">{cta} <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Destinations</span><h2>Places of <em>distinction</em></h2></div>
            <Link to="/hotels" className="btn btn-ghost btn-sm">Explore stays <ArrowRight size={14} /></Link>
          </div>
          <div className="grid g4">
            {DESTS.map(([code, name, tag], i) => (
              <Link key={code} to={`/hotels/search?city=${code}&in=${cin}&out=${cout}&rooms=1&guests=2`} className="dest-card">
                <Img src={city(code, 700, 930)} alt={name} />
                <div className="overlay">
                  <span className="tiny" style={{ opacity: .8, textTransform: 'uppercase', letterSpacing: '.12em', fontWeight: 700 }}>{tag}</span>
                  <h3>{name}</h3>
                  <span className="small" style={{ opacity: .85 }}>From {inr(1800 + i * 650)} a night</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: 'var(--card)' }}>
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Signature journeys</span><h2>Composed, end to end</h2><p>Flights, residences, transfers and private experiences — arranged as one.</p></div>
            <Link to="/holidays" className="btn btn-outline btn-sm">All packages <ArrowRight size={14} /></Link>
          </div>
          {pkgs.loading ? <div className="grid g4"><Skeleton h={320} count={4} /></div> : (
            <div className="strip">{(pkgs.data || []).slice(0, 8).map((p) => <PackageCard key={p.id} p={p} />)}</div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">Our standard</span><h2>Travel, without compromise</h2></div></div>
          <div className="why">
            {[
              [BadgePercent, 'Privileged rates', 'Member rates and quiet price-drop alerts on every route and residence.'],
              [ShieldCheck, 'PlanPay, our own', 'Bank-grade encryption, 3-D Secure verification and instant refunds.'],
              [Headphones, 'A concierge, always', 'Travel specialists by chat or telephone — at any hour, in any time zone.'],
              [Wallet, 'Rewarded, quietly', 'One point for every ₹100, redeemable into your wallet whenever you wish.']
            ].map(([I, t, d]) => (
              <div className="card" key={t}><div className="ico"><I size={22} /></div><h3>{t}</h3><p className="muted small mb-0">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="app-banner">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <span className="eyebrow" style={{ color: 'var(--brand-2)' }}>Introducing PlanPay</span>
              <h2>Payment, held to a <em>higher</em> standard.</h2>
              <p style={{ color: '#c9d2ea' }}>Pay with cards, UPI, net banking, wallet, EMI or Pay Later — all inside one secure, beautifully simple checkout. Get an extra 5% off with code <b style={{ color: '#fff' }}>PLANPAY5</b>.</p>
              <div className="row wrap" style={{ gap: 16, marginTop: 18 }}>
                {[[Lock, 'PCI-grade security'], [Zap, 'One-tap UPI'], [Smartphone, '3-D Secure OTP'], [Sparkles, 'Instant refunds']].map(([I, t]) => (
                  <span key={t} className="row gap-sm small" style={{ color: '#e3e9f8' }}><I size={16} color="var(--brand-2)" /> {t}</span>
                ))}
              </div>
            </div>
            <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'center' }}>
              <div className="cc cc-visa" style={{ width: '100%', margin: 0, transform: 'rotate(-4deg)' }}>
                <div className="row-between"><span className="chip-ic" /><span className="brand-n">PlanPay</span></div>
                <div className="num">4111 •••• •••• 1111</div>
                <div className="row-between small"><span>A. SHARMA</span><span>12/29</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">The journal</span><h2>Stories from the road</h2></div>
            <Link to="/guides" className="btn btn-ghost btn-sm">Read more <ArrowRight size={14} /></Link>
          </div>
          <div className="grid g4">
            {(guides.data || []).slice(0, 4).map((g) => (
              <Link key={g.slug} to={`/guides/${g.slug}`} className="card card-hover" style={{ overflow: 'hidden' }}>
                <div className="media" style={{ aspectRatio: '16/10' }}><Img src={g.image} alt="" /></div>
                <div className="tile-body">
                  <span className="badge badge-blue">{g.tag}</span>
                  <h3 style={{ fontSize: 16, margin: '10px 0 6px' }}>{g.title}</h3>
                  <span className="tiny muted">{g.read} min read · {g.author}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container narrow">
          <div className="center mb"><span className="eyebrow">Enquiries</span><h2>Frequently asked</h2></div>
          <div className="card card-pad">
            <Accordion items={[
              ['How do I pay for my booking?', 'All payments run through PlanPay, our in-house gateway. Choose card, UPI, net banking, wallet, EMI or Pay Later. Card and bank payments are verified with an OTP.'],
              ['Can I cancel and get a refund?', 'Yes. Go to My Trips, open a booking and tap Cancel. You will see the exact refund before confirming. Wallet refunds are instant; refunds to source take 5–7 working days.'],
              ['What are reward points?', 'You earn 1 point for every ₹100 spent. Every 100 points can be redeemed for ₹25 in your wallet.'],
              ['Is there a test card I can use?', 'Use 4111 1111 1111 1111 with any future expiry and CVV. 4000 0000 0000 0002 simulates a declined card. For UPI, any ID works; IDs starting with “fail” simulate a declined request.'],
              ['How do I reach support?', 'Open Help & Support to chat with us or raise a ticket against a booking. We respond within 4 hours, 24×7.']
            ]} />
          </div>
        </div>
      </section>
    </>
  );
}
