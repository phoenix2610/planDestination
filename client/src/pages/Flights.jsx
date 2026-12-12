import { Link } from 'react-router-dom';
import { Plane, BadgePercent, Armchair, BellRing, ArrowRight } from 'lucide-react';
import Landing from '../components/Landing.jsx';
import { FlightSearch } from '../components/SearchForms.jsx';
import { useTitle } from '../lib/hooks.js';
import { addDays, today } from '../lib/format.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

const ROUTES = [['DEL', 'BOM', 'Delhi', 'Mumbai'], ['BOM', 'GOI', 'Mumbai', 'Goa'], ['BLR', 'DEL', 'Bengaluru', 'Delhi'], ['DEL', 'DXB', 'Delhi', 'Dubai'], ['BOM', 'SIN', 'Mumbai', 'Singapore'], ['MAA', 'BKK', 'Chennai', 'Bangkok'], ['DEL', 'IXL', 'Delhi', 'Leh'], ['CCU', 'IXZ', 'Kolkata', 'Port Blair'], ['HYD', 'LHR', 'Hyderabad', 'London']];

export default function Flights() {
  useTitle('Flights');
  const d = addDays(today(), 10);
  return (
    <Landing
      eyebrow="Flights"
      title={<>Flights, <em>elegantly</em> chosen.</>}
      sub="Compare 7 airlines across 28 cities. Choose your fare, pick your seat and pay securely with PlanPay."
      image={hero('flights')}
      search={<FlightSearch />}
      category="Flights"
      features={[
        [BadgePercent, 'Lowest fares', 'Real-time prices with Saver, Flexi and Super Flexi fare families.'],
        [Armchair, 'Choose your seat', 'Interactive seat maps with window, aisle and extra-legroom picks.'],
        [Plane, 'Round-trip combos', 'Mix and match onward and return flights for the best deal.'],
        [BellRing, 'Price alerts', 'Track a route and get notified when fares drop.']
      ]}
      faqs={[
        ['What is the difference between Saver, Flexi and Super Flexi?', 'Saver is the lowest fare with standard charges for changes. Flexi includes a free date change and lower cancellation fee. Super Flexi offers free cancellation, free seats and meals.'],
        ['Can I select seats after booking?', 'Seats can be chosen during checkout. Unselected seats are auto-assigned at confirmation.'],
        ['How do infant fares work?', 'Infants under 2 travel on an adult’s lap and pay 10% of the base fare.']
      ]}
    >
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">Popular routes</span><h2>Where travellers are flying</h2></div></div>
          <div className="grid g3">
            {ROUTES.map(([f, t, a, b]) => (
              <Link key={f + t} to={`/flights/search?from=${f}&to=${t}&date=${d}&cabin=economy&adults=1&children=0&infants=0`} className="card card-pad card-hover row-between">
                <div className="row">
                  <span className="module" style={{ padding: 10, border: 0, background: 'var(--blue-soft)', color: 'var(--blue)' }}><Plane size={20} /></span>
                  <div><div className="bold">{a} → {b}</div><div className="tiny muted">{f} – {t} · One way</div></div>
                </div>
                <ArrowRight size={18} color="#9aa2b6" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </Landing>
  );
}
