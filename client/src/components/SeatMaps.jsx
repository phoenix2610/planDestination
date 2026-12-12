import { Fragment } from 'react';
import { inr } from '../lib/format.js';

export function PlaneSeatMap({ rows, selected, onToggle, max }) {
  return (
    <div>
      <div className="seat-legend mb">
        <span><i /> Free</span>
        <span><i style={{ borderColor: 'var(--gold)' }} /> Paid</span>
        <span><i style={{ background: 'var(--green)', borderColor: 'var(--green)' }} /> Selected</span>
        <span><i style={{ background: '#e5e8f1', borderColor: '#e5e8f1' }} /> Occupied</span>
        <span><i style={{ borderStyle: 'dashed' }} /> Exit row</span>
      </div>
      <div className="plane">
        <div className="plane-row" style={{ marginBottom: 10 }}>
          <span />{['A', 'B', 'C'].map((l) => <span key={l} className="rn">{l}</span>)}<span />{['D', 'E', 'F'].map((l) => <span key={l} className="rn">{l}</span>)}
        </div>
        {rows.map((r) => (
          <div className="plane-row" key={r.row}>
            <span className="rn">{r.row}</span>
            {r.seats.map((s, i) => (
              <Fragment key={s.id}>
                {i === 3 && <span />}
                <button
                  type="button"
                  disabled={s.booked}
                  title={`${s.id} · ${s.price ? inr(s.price) : 'Free'}${s.exit ? ' · Exit row' : ''}`}
                  className={`seat ${s.booked ? 'booked' : ''} ${selected.includes(s.id) ? 'sel' : ''} ${s.price && !s.booked ? 'paid' : ''} ${s.exit ? 'exit' : ''}`}
                  onClick={() => onToggle(s, max)}
                >
                  {s.id}
                </button>
              </Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BusSeatMap({ seats, selected, onToggle, layout }) {
  const decks = layout === 'sleeper' ? ['L', 'U'] : ['L'];
  return (
    <div>
      <div className="seat-legend mb">
        <span><i /> Available</span>
        <span><i style={{ background: 'var(--green)', borderColor: 'var(--green)' }} /> Selected</span>
        <span><i style={{ background: '#e5e8f1', borderColor: '#e5e8f1' }} /> Booked</span>
        <span><i style={{ borderColor: '#f472b6' }} /> Ladies</span>
      </div>
      <div className="seat-wrap">
        {decks.map((d) => {
          const list = seats.filter((s) => s.deck === d);
          const cols = layout === 'sleeper' ? '40px 20px 40px 40px' : '36px 36px 20px 36px 36px';
          return (
            <div className="deck" key={d}>
              <div className="tiny muted bold mb" style={{ textTransform: 'uppercase', letterSpacing: '.08em' }}>{layout === 'sleeper' ? (d === 'L' ? 'Lower deck' : 'Upper deck') : 'Seater'}</div>
              <div className="deck-grid" style={{ gridTemplateColumns: cols }}>
                {list.map((s) => {
                  const col = layout === 'sleeper' ? (s.col === 1 ? 1 : s.col + 1) : s.col;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      style={{ gridColumn: col, gridRow: s.row }}
                      disabled={s.booked}
                      title={`${s.id} · ${inr(s.price)}${s.ladies ? ' · Ladies' : ''}`}
                      className={`seat ${s.kind === 'sleeper' ? 'sleeper' : ''} ${s.booked ? 'booked' : ''} ${selected.includes(s.id) ? 'sel' : ''} ${s.ladies ? 'ladies' : ''}`}
                      onClick={() => onToggle(s)}
                    >
                      {s.id}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
