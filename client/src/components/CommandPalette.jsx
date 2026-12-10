import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownLeft, Clock, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { useDebounce } from '../lib/hooks.js';
import { recentSearches } from '../lib/recent.js';

export default function CommandPalette({ open, onClose }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState([]);
  const [hl, setHl] = useState(0);
  const [loading, setLoading] = useState(false);
  const dq = useDebounce(q, 180);
  const nav = useNavigate();
  const input = useRef(null);
  useEffect(() => {
    if (open) {
      setQ('');
      setRes([]);
      setTimeout(() => input.current?.focus(), 20);
    }
  }, [open]);
  useEffect(() => {
    if (dq.trim().length < 2) return setRes([]);
    setLoading(true);
    api('/search', { query: { q: dq } }).then((r) => { setRes(r); setHl(0); }).catch(() => {}).finally(() => setLoading(false));
  }, [dq]);
  if (!open) return null;
  const recent = q ? [] : recentSearches().map((s) => ({ group: 'Recent searches', title: s.title, sub: s.sub, to: s.to, recent: true }));
  const list = q ? res : recent;
  const go = (r) => {
    onClose();
    nav(r.to);
  };
  let last = '';
  return createPortal(
    <div className="modal-bg" style={{ alignItems: 'start', paddingTop: '10vh' }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal palette" role="dialog" aria-label="Search">
        <div className="palette-in">
          <Search size={18} color="var(--muted)" />
          <input ref={input} placeholder="Search cities, holidays, visas, guides, pages…" value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setHl((h) => Math.min(h + 1, list.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setHl((h) => Math.max(h - 1, 0)); }
              if (e.key === 'Enter' && list[hl]) go(list[hl]);
              if (e.key === 'Escape') onClose();
            }} />
          <kbd className="kbd">Esc</kbd>
          <button className="btn-icon only-sm" onClick={onClose} style={{ placeItems: 'center' }} aria-label="Close"><X size={16} /></button>
        </div>
        <div className="palette-list">
          {list.map((r, i) => {
            const head = r.group !== last ? (last = r.group) : null;
            return (
              <div key={r.to + i}>
                {head && <div className="palette-group">{head}</div>}
                <button className={`palette-item ${i === hl ? 'hl' : ''}`} onMouseEnter={() => setHl(i)} onClick={() => go(r)}>
                  {r.recent ? <Clock size={15} color="var(--muted-2)" /> : <Search size={15} color="var(--muted-2)" />}
                  <span className="grow" style={{ minWidth: 0 }}><b className="small">{r.title}</b><span className="tiny muted" style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.sub}</span></span>
                  {i === hl && <CornerDownLeft size={14} color="var(--muted-2)" />}
                </button>
              </div>
            );
          })}
          {q.length >= 2 && !loading && !res.length && <div className="small muted" style={{ padding: 20 }}>No results for “{q}”. Try a city like Goa, a country like Thailand, or a theme like honeymoon.</div>}
          {!q && !recent.length && <div className="small muted" style={{ padding: 20 }}>Try “Goa”, “Bali”, “honeymoon”, “visa”, or “wallet”.</div>}
        </div>
        <div className="palette-foot tiny muted"><span><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> navigate</span><span><kbd className="kbd">↵</kbd> open</span><span><kbd className="kbd">Ctrl</kbd>+<kbd className="kbd">K</kbd> anywhere</span></div>
      </div>
    </div>,
    document.body
  );
}
