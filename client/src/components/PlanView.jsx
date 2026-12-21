import { Link } from 'react-router-dom';
import { Plane, BedDouble, Mountain, UtensilsCrossed, Bus, Landmark, StickyNote, Trash2, Clock } from 'lucide-react';
import { inr, fmtDay } from '../lib/format.js';

export const KIND = {
  flight: [Plane, 'var(--brand)', 'Flight'], stay: [BedDouble, 'var(--brand)', 'Stay'], activity: [Mountain, 'var(--brand)', 'Activity'], food: [UtensilsCrossed, 'var(--brand)', 'Food'],
  transport: [Bus, 'var(--brand)', 'Transport'], sightseeing: [Landmark, 'var(--brand)', 'Sightseeing'], note: [StickyNote, 'var(--brand)', 'Note']
};

export function PlanDays({ trip, onDelete, renderAdd }) {
  return (
    <div className="col gap-lg">
      {trip.days.map((d, i) => {
        const total = d.items.reduce((a, x) => a + (x.cost || 0), 0);
        return (
          <div key={d.id} className="card card-pad plan-day">
            <div className="row-between wrap">
              <div className="row"><span className="day-num">Day {i + 1}</span><b>{fmtDay(d.date)}</b></div>
              {total > 0 && <span className="small muted">Day spend <b style={{ color: 'var(--ink)' }}>{inr(total)}</b></span>}
            </div>
            {d.items.length ? (
              <div className="plan-items">
                {d.items.map((it) => {
                  const [I, c, l] = KIND[it.kind] || KIND.note;
                  const body = (
                    <>
                      <span className="plan-ico" ><I size={17} /></span>
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className="row gap-sm wrap"><b className="small">{it.title}</b><span className="badge" style={{ fontSize: 10.5 }}>{l}</span></div>
                        <div className="tiny muted row gap-sm wrap">{it.time && <span className="row gap-sm"><Clock size={11} /> {it.time}</span>}{it.note && <span>{it.note}</span>}</div>
                      </div>
                      {it.cost > 0 && <span className="small bold">{inr(it.cost)}</span>}
                    </>
                  );
                  return (
                    <div key={it.id} className="plan-item">
                      {it.link ? <Link to={it.link} className="row grow" style={{ minWidth: 0 }}>{body}</Link> : <div className="row grow" style={{ minWidth: 0 }}>{body}</div>}
                      {onDelete && <button className="btn-icon" style={{ display: 'grid', placeItems: 'center', width: 32, height: 32 }} onClick={() => onDelete(d, it)} aria-label="Remove item"><Trash2 size={14} /></button>}
                    </div>
                  );
                })}
              </div>
            ) : <div className="small muted mt">Nothing planned yet.</div>}
            {renderAdd && renderAdd(d)}
          </div>
        );
      })}
    </div>
  );
}

export function BudgetMeter({ trip }) {
  const spent = trip.days.reduce((a, d) => a + d.items.reduce((s, i) => s + (i.cost || 0), 0), 0);
  const pct = trip.budget ? Math.min(100, Math.round((spent / trip.budget) * 100)) : 0;
  const over = trip.budget && spent > trip.budget;
  const byKind = {};
  trip.days.forEach((d) => d.items.forEach((i) => { byKind[i.kind] = (byKind[i.kind] || 0) + (i.cost || 0); }));
  return (
    <div className="card summary">
      <div className="row-between"><span className="label">Budget</span>{trip.budget ? <span className={`badge ${over ? 'badge-red' : 'badge-green'}`}>{over ? 'Over budget' : `${100 - pct}% left`}</span> : null}</div>
      <div className="price mt" style={{ fontSize: 26 }}>{inr(spent)} <span className="small muted">/ {trip.budget ? inr(trip.budget) : 'no limit'}</span></div>
      {trip.budget > 0 && <div className="meter mt"><i style={{ width: `${pct}%`, background: over ? 'var(--red)' : undefined }} /></div>}
      <div className="small muted mt">{inr(Math.round(spent / Math.max(1, trip.travellers)))} per traveller · {trip.travellers} traveller{trip.travellers > 1 ? 's' : ''}</div>
      {Object.keys(byKind).length > 0 && (
        <div className="col mt" style={{ gap: 6 }}>
          {Object.entries(byKind).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => {
            const [I, c, l] = KIND[k] || KIND.note;
            return <div key={k} className="row-between small"><span className="row gap-sm"><I size={14} color={c} /> {l}</span><b>{inr(v)}</b></div>;
          })}
        </div>
      )}
    </div>
  );
}
