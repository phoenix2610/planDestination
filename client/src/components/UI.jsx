import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Star, X, Heart, ChevronDown, Minus, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const seedOf = (src) => {
  let h = 0;
  for (const c of String(src)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

export function Img({ src, alt = '', className = '', style }) {
  const [stage, setStage] = useState(0);
  useEffect(() => setStage(0), [src]);
  const fallback = src && !String(src).includes('picsum') ? `https://picsum.photos/seed/pd${seedOf(src) % 100000}/1000/700` : null;
  const url = stage === 0 ? src : stage === 1 ? fallback : null;
  if (!url) {
    const h = seedOf(src) % 4;
    const tones = [['#cdbfa8', '#e3d8c6'], ['#b9b3a2', '#d8d2c2'], ['#c3b49b', '#ddd1bd'], ['#a9b2a6', '#cdd3c8']];
    return (
      <div className={className} style={{ width: '100%', height: '100%', minHeight: 80, display: 'grid', placeItems: 'center', background: `linear-gradient(160deg, ${tones[h][0]}, ${tones[h][1]})`, ...style }} role="img" aria-label={alt}>
      </div>
    );
  }
  return <img src={url} alt={alt} className={className} style={style} loading="lazy" decoding="async" onError={() => setStage((x) => x + (x === 0 && !fallback ? 2 : 1))} />;
}

export function Stars({ n = 0, size = 14 }) {
  return (
    <span className="stars" aria-label={`${n} star`}>
      {Array.from({ length: n }).map((_, i) => <Star key={i} size={size} fill="currentColor" strokeWidth={0} />)}
    </span>
  );
}

export function Rating({ value, count }) {
  const label = value >= 4.5 ? 'Exceptional' : value >= 4.2 ? 'Excellent' : value >= 3.8 ? 'Very Good' : 'Good';
  return (
    <span className="row gap-sm" style={{ whiteSpace: 'nowrap' }}>
      <span className="rating">{Number(value).toFixed(1)}</span>
      <span className="small" style={{ fontFamily: 'var(--serif)', fontSize: 16, fontStyle: 'italic' }}>{label}</span>
      {count != null && <span className="small muted">({Number(count).toLocaleString('en-IN')})</span>}
    </span>
  );
}

export function Modal({ open, onClose, title, children, footer, size }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', h);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', h);
      document.body.style.overflow = o;
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${size === 'lg' ? 'modal-lg' : ''}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="btn-icon" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Lightbox({ images, index, onClose }) {
  const [i, setI] = useState(index);
  useEffect(() => setI(index), [index]);
  useEffect(() => {
    const h = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % images.length);
      if (e.key === 'ArrowLeft') setI((x) => (x - 1 + images.length) % images.length);
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [images.length, onClose]);
  if (index == null) return null;
  return createPortal(
    <div className="lightbox" onClick={onClose}>
      <button className="nav-btn" style={{ left: 20 }} onClick={(e) => { e.stopPropagation(); setI((i - 1 + images.length) % images.length); }}><ChevronLeft /></button>
      <img src={images[i].replace('/900/600', '/1400/900').replace('w=900', 'w=1800')} alt="" onClick={(e) => e.stopPropagation()} />
      <button className="nav-btn" style={{ right: 20 }} onClick={(e) => { e.stopPropagation(); setI((i + 1) % images.length); }}><ChevronRight /></button>
    </div>,
    document.body
  );
}

export function Counter({ value, onChange, min = 0, max = 9 }) {
  return (
    <div className="counter">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease"><Minus size={14} /></button>
      <span>{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase"><Plus size={14} /></button>
    </div>
  );
}

export function Accordion({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div>
      {items.map(([q, a], i) => (
        <div className="acc" key={q}>
          <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            {q}
            <ChevronDown size={18} style={{ transform: open === i ? 'rotate(180deg)' : 'none', transition: '.2s', flexShrink: 0 }} />
          </button>
          {open === i && <div className="acc-body">{a}</div>}
        </div>
      ))}
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="empty">
      {Icon && <div className="ico"><Icon size={30} /></div>}
      <h3>{title}</h3>
      {text && <p className="muted">{text}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ h = 120, count = 1, style }) {
  return <>{Array.from({ length: count }).map((_, i) => <div key={i} className="skeleton" style={{ height: h, marginBottom: 14, ...style }} />)}</>;
}

export function Spinner({ dark }) {
  return <span className={`spinner ${dark ? 'dark' : ''}`} />;
}

export function Loading() {
  return <div className="container section center"><Spinner dark /></div>;
}

export function ErrorBox({ error, retry }) {
  return (
    <div className="alert alert-error">
      <span className="grow">{error?.message || 'Something went wrong'}</span>
      {retry && <button className="link" onClick={retry}>Retry</button>}
    </div>
  );
}

export function WishButton({ item }) {
  const { user, wish, toggleWish } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const on = wish.includes(item.key);
  return (
    <button
      className={`fav-btn ${on ? 'on' : ''}`}
      aria-label={on ? 'Remove from wishlist' : 'Save to wishlist'}
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) return nav(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
        try {
          const saved = await toggleWish(item);
          toast.success(saved ? 'Saved to wishlist' : 'Removed from wishlist');
        } catch (err) {
          toast.error(err.message);
        }
      }}
    >
      <Heart size={17} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="page-head">
      <div className="container">
        {title && <h1 style={{ fontSize: 'clamp(24px,3vw,34px)', marginBottom: 6 }}>{title}</h1>}
        {sub && <p style={{ color: '#c4cee8', margin: 0 }}>{sub}</p>}
        {children}
      </div>
    </div>
  );
}

export function Hero({ title, sub, image, children, small }) {
  return (
    <section className={`hero ${small ? 'hero-sm' : ''}`}>
      {image && <div className="hero-bg"><Img src={image} alt="" /></div>}
      <div className="container">
        <h1>{title}</h1>
        {sub && <p className="lead">{sub}</p>}
        {children}
      </div>
    </section>
  );
}

export function Field({ label, children, error }) {
  return (
    <div className="field">
      {label && <label>{label}</label>}
      {children}
      {error && <span className="tiny red">{error}</span>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = { confirmed: 'badge-green', cancelled: 'badge-red', pending: 'badge-amber', failed: 'badge-red', open: 'badge-blue', resolved: 'badge-green', 'awaiting customer': 'badge-amber', succeeded: 'badge-green', expired: 'badge-red', canceled: 'badge-red', requires_otp: 'badge-amber', awaiting_upi: 'badge-amber', requires_payment_method: 'badge-amber' };
  const label = { pending: 'Payment pending', requires_payment_method: 'Awaiting payment', requires_otp: 'OTP pending', awaiting_upi: 'UPI pending' }[status] || status;
  return <span className={`badge ${map[status] || ''}`} style={{ textTransform: 'capitalize' }}>{label}</span>;
}
