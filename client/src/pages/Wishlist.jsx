import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Img, Empty, Skeleton, WishButton } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { inr } from '../lib/format.js';

export default function Wishlist() {
  useTitle('Wishlist');
  const { wish } = useAuth();
  const { data, loading } = useApi('/me/wishlist');
  const list = (data || []).filter((w) => wish.includes(w.key));
  return (
    <div className="container section">
      <h1 style={{ fontSize: 32 }}>Your wishlist</h1>
      <p className="muted">Places and experiences you’ve saved for later.</p>
      {loading ? <div className="grid g4"><Skeleton h={260} count={4} /></div> : list.length ? (
        <div className="grid g4">
          {list.map((w) => (
            <Link key={w.id} to={w.link} className="card card-hover" style={{ overflow: 'hidden' }}>
              <div className="media" style={{ aspectRatio: '4/3' }}><Img src={w.image} alt="" /><div className="fav"><WishButton item={w} /></div></div>
              <div className="tile-body"><span className="badge" style={{ textTransform: 'capitalize' }}>{w.kind}</span><h3 style={{ fontSize: 16, margin: '8px 0 2px' }}>{w.title}</h3><div className="small muted">{w.subtitle}</div>{w.price && <div className="bold mt">from {inr(w.price)}</div>}</div>
            </Link>
          ))}
        </div>
      ) : <Empty icon={Heart} title="Nothing saved yet" text="Tap the heart on any hotel, holiday or experience to save it here." action={<Link to="/hotels" className="btn btn-primary">Explore stays</Link>} />}
    </div>
  );
}
