import { Link } from 'react-router-dom';
import { Award, Check, Crown, Gem, Medal } from 'lucide-react';
import { Hero } from '../components/UI.jsx';
import { useTitle } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

const TIERS = [
  { name: 'Silver', min: 0, icon: Medal, color: '#94a3b8', perks: ['1 point per ₹100 spent', 'Member-only prices', 'Price-drop alerts', 'Standard support'] },
  { name: 'Gold', min: 3000, icon: Award, color: '#c8962c', perks: ['Everything in Silver', 'Free seat selection on Flexi fares', 'Early check-in requests', 'Priority support queue', 'Birthday bonus ₹500'] },
  { name: 'Platinum', min: 10000, icon: Crown, color: '#7c3aed', perks: ['Everything in Gold', 'Room upgrades on request', 'Zero convenience fee on flights', 'Dedicated travel concierge', 'Lounge access discounts'] }
];

export default function Rewards() {
  useTitle('Rewards & tiers');
  const { user } = useAuth();
  const pts = user?.points || 0;
  const next = TIERS.find((t) => t.min > pts);
  const cur = [...TIERS].reverse().find((t) => pts >= t.min);
  const prevMin = cur?.min || 0;
  const pct = next ? Math.round(((pts - prevMin) / (next.min - prevMin)) * 100) : 100;
  return (
    <>
      <Hero title={<>PlanDestination <em>Rewards</em></>} sub="Earn on every trip. Unlock better perks as you travel more." image={hero('rewards')} small />
      <div className="container section">
        {user ? (
          <div className="profile-card mb" style={{ marginBottom: 28 }}>
            <div className="row-between wrap" style={{ position: 'relative', zIndex: 1 }}>
              <div><div className="small" style={{ opacity: .8 }}>Your tier</div><div className="price" style={{ color: '#fff', fontSize: 30 }}>{cur.name}</div><div className="small" style={{ opacity: .8 }}>{pts.toLocaleString('en-IN')} points · worth ₹{Math.floor(pts / 4).toLocaleString('en-IN')}</div></div>
              <Link to="/wallet" className="btn btn-primary">Redeem points</Link>
            </div>
            <div style={{ position: 'relative', zIndex: 1, marginTop: 18 }}>
              <div className="meter" style={{ background: 'rgba(255,255,255,.15)' }}><i style={{ width: `${pct}%` }} /></div>
              <div className="small mt" style={{ opacity: .85 }}>{next ? `${(next.min - pts).toLocaleString('en-IN')} points to ${next.name}` : 'You’re at our highest tier — thank you!'}</div>
            </div>
          </div>
        ) : <div className="alert alert-info mb"><Gem size={16} /><span><Link to="/signup" className="link">Join free</Link> to start earning — you’ll get 100 points and ₹500 on signup.</span></div>}
        <div className="grid g3">
          {TIERS.map((t) => (
            <div key={t.name} className={`card plan-card ${cur?.name === t.name ? 'active' : ''}`} style={{ cursor: 'default' }}>
              <div className="row-between"><span className="row gap-sm"><t.icon size={24} color={t.color} /><h3 className="mb-0">{t.name}</h3></span>{cur?.name === t.name && <span className="badge badge-brand">Your tier</span>}</div>
              <div className="small muted">{t.min ? `${t.min.toLocaleString('en-IN')}+ points` : 'On signup'}</div>
              <ul>{t.perks.map((p) => <li key={p}><Check size={16} color="var(--green)" style={{ flexShrink: 0 }} /> {p}</li>)}</ul>
            </div>
          ))}
        </div>
        <div className="card card-pad mt-lg">
          <h3>How points work</h3>
          <div className="grid g4">
            {[['Earn', '1 point for every ₹100 on any booking'], ['Bonus', '500 points when a referred friend books'], ['Redeem', '100 points = ₹25 wallet cash'], ['Keep', 'Cancelled bookings reverse the points earned']].map(([k, v]) => <div key={k}><b>{k}</b><div className="small muted">{v}</div></div>)}
          </div>
        </div>
      </div>
    </>
  );
}
