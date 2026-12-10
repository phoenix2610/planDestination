import { useState, useCallback, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Menu, X, User, Briefcase, Wallet, Heart, LifeBuoy, LogOut, LayoutDashboard, Settings, Phone, Mail, Instagram, Twitter, Youtube, Facebook, ArrowRight, Search, Sun, Moon, Route, Gift, Award, Users, LayoutGrid } from 'lucide-react';
import CommandPalette from './CommandPalette.jsx';
import Assistant from './Assistant.jsx';
import { usePrefs } from '../context/PrefsContext.jsx';
import { CURRENCIES } from '../lib/format.js';
import { MODULES } from '../lib/modules.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useClickOutside } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { inr } from '../lib/format.js';

export function Logo({ light }) {
  return (
    <Link to="/" className="logo" style={light ? { color: 'var(--cream)' } : undefined} aria-label="PlanDestination home">
      <span className="logo-mark">PD</span>
      <span className="logo-word"><b>PlanDestination</b><small>Journeys · Est. 2019</small></span>
    </Link>
  );
}

function UserMenu() {
  const { user, logout, unread } = useAuth();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close);
  const nav = useNavigate();
  const toast = useToast();
  if (!user) {
    return (
      <>
        <Link to="/login" className="btn btn-ghost btn-sm hide-sm" style={{ borderBottom: 0 }}>Log in</Link>
        <Link to="/signup" className="btn btn-primary btn-sm">Sign up</Link>
      </>
    );
  }
  const items = [
    ['/account', User, 'My Profile'], ['/trips', Briefcase, 'My Trips'], ['/planner', Route, 'Trip Planner'], ['/wallet', Wallet, 'Wallet'],
    ['/rewards', Award, 'Rewards & tiers'], ['/refer', Gift, 'Refer & earn ₹250'], ['/wishlist', Heart, 'Wishlist'], ['/support', LifeBuoy, 'Help & Support'], ['/account?tab=security', Settings, 'Settings']
  ];
  return (
    <>
      <Link to="/notifications" className="btn-icon bell" style={{ display: 'grid', placeItems: 'center' }} aria-label="Notifications">
        <Bell size={18} />
        {unread > 0 && <span className="dot">{unread > 9 ? '9+' : unread}</span>}
      </Link>
      <div className="menu" ref={ref}>
        <button className="row gap-sm" style={{ background: 'none', border: 0, padding: 0 }} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
          <span className="avatar">{user.name[0]}</span>
          <span className="hide-sm user-label" style={{ textAlign: 'left', lineHeight: 1.2 }}>
            <span className="small bold" style={{ display: 'block' }}>Hi, {user.name.split(' ')[0]}</span>
            <span className="tiny muted">{user.tier} · {inr(user.wallet)}</span>
          </span>
        </button>
        {open && (
          <div className="menu-pop" role="menu" onClick={close}>
            <div className="menu-head">
              <div className="bold">{user.name}</div>
              <div className="tiny muted">{user.email}</div>
              <div className="row mt" style={{ marginTop: 10 }}>
                <span className="badge badge-gold">{user.tier} member</span>
                <span className="badge badge-blue">{user.points} pts</span>
              </div>
            </div>
            {user.role === 'admin' && <Link to="/admin"><LayoutDashboard size={17} /> Admin Console</Link>}
            {items.map(([to, I, l]) => <Link key={to} to={to}><I size={17} /> {l}</Link>)}
            <button onClick={() => { logout(); toast.info('You have been logged out'); nav('/'); }} style={{ color: 'var(--red)' }}><LogOut size={17} /> Log out</button>
          </div>
        )}
      </div>
    </>
  );
}

function MoreMenu() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close);
  const loc = useLocation();
  useEffect(close, [loc.pathname]);
  const rest = MODULES.slice(8);
  const active = rest.some((m) => loc.pathname.startsWith(m.path));
  return (
    <div className="menu" ref={ref}>
      <button className={`nav-more ${active ? 'active' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu">
        More
      </button>
      {open && (
        <div className="menu-pop more-pop" role="menu">
          {rest.map((m) => (
            <Link key={m.key} to={m.path}><span className="more-ico" style={{ background: m.bg, color: m.color }}><m.icon size={16} /></span>{m.label}</Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Prefs() {
  const { currency, setCurrency, resolved, setTheme } = usePrefs();
  return (
    <>
      <select className="cur-select hide-sm" value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label="Currency" title="Display currency">
        {Object.entries(CURRENCIES).map(([k]) => <option key={k} value={k}>{k}</option>)}
      </select>
      <button className="btn-icon hide-sm" style={{ placeItems: 'center' }} onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')} aria-label="Toggle dark mode" title="Toggle theme">
        {resolved === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
      </button>
    </>
  );
}

function Header() {
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const loc = useLocation();
  useEffect(() => setDrawer(false), [loc.pathname]);
  useEffect(() => {
    if (new URLSearchParams(loc.search).get('search')) setPalette(true);
  }, [loc.search]);
  useEffect(() => {
    const h = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      }
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        setPalette(true);
      }
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);
  return (
    <>
      <div className="topbar">
        <div className="container">
          <span>Members enjoy privileged rates · Code <b>WELCOME10</b></span>
          <span className="row" style={{ gap: 18 }}>
            <Link to="/offers">Privileges</Link>
            <Link to="/support">Concierge 24×7</Link>
            <Link to="/flight-status">Flight Status</Link>
            <Link to="/trips">Manage Booking</Link>
          </span>
        </div>
      </div>
      <header className="header">
        <div className="container header-in">
          <button className="btn-icon burger" onClick={() => setDrawer(true)} aria-label="Open menu" style={{ placeItems: 'center' }}><Menu size={18} /></button>
          <Logo />
          <nav className="nav" aria-label="Primary">
            {MODULES.slice(0, 8).map((m) => (
              <NavLink key={m.key} to={m.path}>{m.label}</NavLink>
            ))}
            <MoreMenu />
          </nav>
          <div className="header-actions">
            <button className="search-trigger hide-sm" onClick={() => setPalette(true)} aria-label="Search (Ctrl+K)" title="Search (Ctrl+K)"><Search size={15} /> <span className="st-label">Search</span> <kbd className="kbd">⌘K</kbd></button>
            <button className="btn-icon only-sm" style={{ placeItems: 'center' }} onClick={() => setPalette(true)} aria-label="Search"><Search size={17} /></button>
            <Prefs />
            <UserMenu />
          </div>
        </div>
      </header>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      {drawer && (
        <>
          <div className="drawer-bg" onClick={() => setDrawer(false)} />
          <aside className="drawer">
            <div className="row-between">
              <Logo />
              <button className="btn-icon" onClick={() => setDrawer(false)} aria-label="Close menu" style={{ display: 'grid', placeItems: 'center' }}><X size={18} /></button>
            </div>
            <div className="drawer-grid">
              {MODULES.map((m) => (
                <Link key={m.key} to={m.path}>
                  <m.icon size={20} color={m.color} />
                  {m.label}
                </Link>
              ))}
            </div>
            <hr className="divider" />
            <div className="side-nav" style={{ padding: 0 }}>
              <Link to="/trips"><Briefcase size={17} /> My Trips</Link>
              <Link to="/wallet"><Wallet size={17} /> Wallet</Link>
              <Link to="/wishlist"><Heart size={17} /> Wishlist</Link>
              <Link to="/planner"><Route size={17} /> Trip Planner</Link>
              <Link to="/refer"><Gift size={17} /> Refer & earn</Link>
              <Link to="/group-booking"><Users size={17} /> Group bookings</Link>
              <Link to="/support"><LifeBuoy size={17} /> Support</Link>
              <Link to="/about"><User size={17} /> About us</Link>
            </div>
            <hr className="divider" />
            <DrawerPrefs />
          </aside>
        </>
      )}
    </>
  );
}

function DrawerPrefs() {
  const { currency, setCurrency, theme, setTheme } = usePrefs();
  return (
    <div className="grid g2" style={{ gap: 10 }}>
      <div className="field"><label>Currency</label><select className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>{Object.entries(CURRENCIES).map(([k, v]) => <option key={k} value={k}>{k} · {v.name}</option>)}</select></div>
      <div className="field"><label>Theme</label><select className="input" value={theme} onChange={(e) => setTheme(e.target.value)}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div>
    </div>
  );
}

function Footer() {
  const [email, setEmail] = useState('');
  const toast = useToast();
  const cols = [
    ['Book', [['Flights', '/flights'], ['Hotels', '/hotels'], ['Homestays', '/homestays'], ['Holidays', '/holidays'], ['Trains', '/trains'], ['Buses', '/buses'], ['Cabs', '/cabs']]],
    ['Explore', [['Cruises', '/cruises'], ['Activities', '/activities'], ['Visa', '/visa'], ['Insurance', '/insurance'], ['Forex', '/forex'], ['Gift Cards', '/gift-cards'], ['Explore by budget', '/explore'], ['Travel Guides', '/guides']]],
    ['Account', [['My Trips', '/trips'], ['Trip Planner', '/planner'], ['Wallet', '/wallet'], ['Rewards', '/rewards'], ['Refer & earn', '/refer'], ['Wishlist', '/wishlist'], ['Group bookings', '/group-booking'], ['Flight Status', '/flight-status']]],
    ['Company', [['About us', '/about'], ['Careers', '/careers'], ['Contact', '/contact'], ['Help Centre', '/support'], ['Terms of Use', '/terms'], ['Privacy Policy', '/privacy']]]
  ];
  const subscribe = async (e) => {
    e.preventDefault();
    try {
      await api('/newsletter', { method: 'POST', body: { email } });
      toast.success('Subscribed! Watch your inbox for handpicked deals.');
      setEmail('');
    } catch (err) {
      toast.error(err.message);
    }
  };
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <Logo light />
            <p style={{ marginTop: 22, maxWidth: 340, fontSize: 14, fontWeight: 300, lineHeight: 1.8 }}>Considered journeys since 2019 — from first flight to final night, curated with care, secured by PlanPay and attended to around the clock.</p>
            <form className="newsletter" onSubmit={subscribe}>
              <input type="email" placeholder="Join our private list" value={email} onChange={(e) => setEmail(e.target.value)} required aria-label="Email" />
              <button className="btn btn-primary btn-sm" type="submit"><ArrowRight size={16} /></button>
            </form>
            <div className="row mt" style={{ gap: 14 }}>
              {[Instagram, Twitter, Facebook, Youtube].map((I, i) => <a key={i} href="#" aria-label="Social link" onClick={(e) => e.preventDefault()}><I size={16} strokeWidth={1.4} /></a>)}
            </div>
          </div>
          {cols.map(([h, links]) => (
            <div key={h}>
              <h4>{h}</h4>
              <ul>{links.map(([l, to]) => <li key={to}><Link to={to}>{l}</Link></li>)}</ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span style={{ letterSpacing: '.06em' }}>© {new Date().getFullYear()} PlanDestination Travels Pvt. Ltd.</span>
          <span className="row wrap" style={{ gap: 14 }}>
            <span className="row gap-sm"><Phone size={14} /> 1800-120-7788</span>
            <span className="row gap-sm"><Mail size={14} /> care@plandestination.com</span>
          </span>
          <div className="paybadges"><span>PLANPAY</span><span>VISA</span><span>MASTERCARD</span><span>RUPAY</span><span>AMEX</span><span>UPI</span></div>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  return (
    <>
      <Header />
      <main style={{ minHeight: '60vh' }}><Outlet /></main>
      <Footer />
      <Assistant />
    </>
  );
}
