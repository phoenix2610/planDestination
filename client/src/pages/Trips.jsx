import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ChevronRight } from 'lucide-react';
import { Skeleton, Empty, StatusBadge } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inrBase as inr, fmtDate, today, TYPE_LABEL } from '../lib/format.js';
import { moduleOf } from '../lib/modules.js';

export default function Trips() {
  useTitle('My Trips');
  const { data, loading } = useApi('/bookings');
  const [tab, setTab] = useState('upcoming');
  const [type, setType] = useState('');
  const t = today();
  const groups = {
    upcoming: (data || []).filter((b) => b.status === 'confirmed' && (!b.serviceDate || b.serviceDate >= t)),
    completed: (data || []).filter((b) => b.status === 'confirmed' && b.serviceDate && b.serviceDate < t),
    cancelled: (data || []).filter((b) => b.status === 'cancelled'),
    pending: (data || []).filter((b) => b.status === 'pending' || b.status === 'failed')
  };
  const list = groups[tab].filter((b) => !type || b.type === type);
  const types = [...new Set((data || []).map((b) => b.type))];
  return (
    <div className="container section">
      <div className="row-between wrap mb"><div><h1 style={{ fontSize: 32, margin: 0 }}>My Trips</h1><p className="muted mb-0">Manage bookings, download tickets and cancel with instant refunds.</p></div>
        <select className="input" style={{ width: 'auto' }} value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type"><option value="">All types</option>{types.map((x) => <option key={x} value={x}>{TYPE_LABEL[x]}</option>)}</select>
      </div>
      <div className="tabs">
        {[['upcoming', 'Upcoming'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['pending', 'Unpaid / Failed']].map(([k, l]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l} ({groups[k].length})</button>)}
      </div>
      {loading ? <Skeleton h={90} count={4} /> : list.length ? (
        <div className="result-list">
          {list.map((b) => {
            const m = moduleOf(b.type);
            return (
              <Link key={b.id} to={`/booking/${b.id}`} className="card trip-card card-hover">
                <span className="trip-ico" style={{ background: m.bg, color: m.color }}><m.icon size={24} /></span>
                <div style={{ minWidth: 0 }}>
                  <div className="row gap-sm wrap"><b>{b.title}</b><StatusBadge status={b.status} /></div>
                  <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.subtitle}</div>
                  <div className="tiny muted">Ref {b.ref}{b.pnr ? ` · PNR ${b.pnr}` : ''} · Booked {fmtDate(b.createdAt)}</div>
                </div>
                <div className="row"><div className="right"><div className="bold">{inr(b.amount)}</div>{b.refund && <div className="tiny green">Refund {inr(b.refund.amount)}</div>}</div><ChevronRight size={18} color="#9aa2b6" /></div>
              </Link>
            );
          })}
        </div>
      ) : <Empty icon={Briefcase} title={`No ${tab} trips`} text="When you book something, it will show up here." action={<Link to="/" className="btn btn-primary">Plan a trip</Link>} />}
    </div>
  );
}
