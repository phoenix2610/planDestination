import { Link } from 'react-router-dom';
import { BadgePercent, Heart, ShieldCheck, Coffee, KeyRound, Trees, Users, Sparkles } from 'lucide-react';
import Landing from '../components/Landing.jsx';
import { StaySearch } from '../components/SearchForms.jsx';
import { Img } from '../components/UI.jsx';
import { useTitle } from '../lib/hooks.js';
import { addDays, today } from '../lib/format.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

const HOTEL_CITIES = [['GOI', 'Goa'], ['JAI', 'Jaipur'], ['UDR', 'Udaipur'], ['BOM', 'Mumbai'], ['DEL', 'New Delhi'], ['BLR', 'Bengaluru'], ['DXB', 'Dubai'], ['SIN', 'Singapore']];
const STAY_CITIES = [['GOI', 'Goa'], ['COK', 'Kochi'], ['IXL', 'Leh'], ['SXR', 'Srinagar'], ['UDR', 'Udaipur'], ['DPS', 'Bali'], ['IXC', 'Chandigarh'], ['PNQ', 'Pune']];

export default function Stays({ kind }) {
  const hotel = kind === 'hotel';
  useTitle(hotel ? 'Hotels' : 'Homestays & Villas');
  const cin = addDays(today(), 7);
  const cout = addDays(today(), 9);
  const cities = hotel ? HOTEL_CITIES : STAY_CITIES;
  return (
    <Landing
      key={kind}
      eyebrow={hotel ? 'Hotels' : 'Homestays & Villas'}
      title={hotel ? <>Residences of <em>character</em>.</> : <>Private homes, <em>beautifully</em> kept.</>}
      sub={hotel ? 'From boutique heritage hotels to five-star resorts — with free cancellation on most stays.' : 'Private villas, cottages and treehouses hosted by locals who love their homes.'}
      image={hero(hotel ? 'hotels' : 'homestays')}
      search={<StaySearch kind={kind} />}
      category={hotel ? 'Hotels' : 'Homestays'}
      features={hotel ? [
        [BadgePercent, 'Member prices', 'Up to 15% off with STAYCATION on 3,000+ properties.'],
        [ShieldCheck, 'Free cancellation', 'Flexible plans on most stays — cancel up to 24 hours before.'],
        [Coffee, 'Meal plans', 'Room only, breakfast or half-board — your call.'],
        [Heart, 'Wishlist', 'Save favourites and compare later.']
      ] : [
        [KeyRound, 'Entire homes', 'Have the whole place to yourself, with kitchens and living spaces.'],
        [Trees, 'Unique stays', 'Treehouses, farmhouses, havelis and lakeside chalets.'],
        [Users, 'Great for groups', 'Homes that fit 4 to 10 guests comfortably.'],
        [Sparkles, 'Verified hosts', 'Superhosts with consistent 4.5+ ratings.']
      ]}
      faqs={[
        ['What time is check-in and check-out?', 'Standard check-in is 2 PM and check-out is 11 AM. Early check-in is subject to availability.'],
        ['Are taxes included in the price shown?', 'Prices shown are per night before taxes. The full breakup is shown at checkout.'],
        ['Can I modify my dates?', 'Cancel the existing booking (free on flexible plans) and rebook new dates, or contact support for help.']
      ]}
    >
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">Popular</span><h2>{hotel ? 'Top hotel destinations' : 'Where to stay like a local'}</h2></div></div>
          <div className="grid g4">
            {cities.map(([c, n]) => (
              <Link key={c} to={`/${hotel ? 'hotels' : 'homestays'}/search?city=${c}&in=${cin}&out=${cout}&rooms=1&guests=2`} className="card card-hover" style={{ overflow: 'hidden' }}>
                <div className="media" style={{ aspectRatio: '4/3' }}><Img src={city(c, 700, 525)} alt={n} /></div>
                <div className="tile-body"><b>{n}</b><div className="tiny muted">{hotel ? '16 hotels' : '12 homes'} · Free cancellation</div></div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </Landing>
  );
}
