import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, X, Send, ArrowUpRight } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const SUGGEST = ['Flights from Delhi to Goa', 'Hotels in Jaipur', 'Honeymoon under ₹60,000', 'How do refunds work?', 'Visa for Dubai'];

export default function Assistant() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState([{ from: 'bot', text: 'Hi! I’m Maya, your travel assistant. Ask me to find flights, stays or holidays — or help with a booking.' }]);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open]);
  if (pathname.startsWith('/pay/')) return null;
  const send = async (m) => {
    const msg = (m ?? text).trim();
    if (!msg) return;
    setText('');
    setMsgs((x) => [...x, { from: 'user', text: msg }]);
    setBusy(true);
    try {
      const r = await api('/assistant', { method: 'POST', body: { message: msg } });
      setMsgs((x) => [...x, { from: 'bot', text: r.reply, actions: r.actions }]);
    } catch {
      setMsgs((x) => [...x, { from: 'bot', text: 'Sorry, I couldn’t reach the server. Please try again.' }]);
    }
    setBusy(false);
  };
  return (
    <>
      {open && (
        <div className="assistant" role="dialog" aria-label="Travel assistant">
          <div className="assistant-head">
            <span className="row gap-sm"><span className="assistant-ava"><Sparkles size={16} /></span><span><b>Maya</b><span className="tiny" style={{ display: 'block', opacity: .75 }}>Travel assistant · online</span></span></span>
            <button onClick={() => setOpen(false)} aria-label="Close assistant" style={{ background: 'none', border: 0, color: '#fff' }}><X size={18} /></button>
          </div>
          <div className="assistant-body">
            {msgs.map((m, i) => (
              <div key={i} className={`msg ${m.from === 'user' ? 'user' : 'agent'}`}>
                {m.text}
                {m.actions?.length > 0 && (
                  <div className="col" style={{ gap: 6, marginTop: 10 }}>
                    {m.actions.map((a) => <Link key={a.to + a.label} to={a.to} onClick={() => window.innerWidth < 720 && setOpen(false)} className="assistant-action">{a.label} <ArrowUpRight size={13} /></Link>)}
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="msg agent"><span className="typing"><i /><i /><i /></span></div>}
            {msgs.length === 1 && <div className="row wrap gap-sm">{SUGGEST.map((s) => <button key={s} className="chip" style={{ fontSize: 12, padding: '6px 10px' }} onClick={() => send(s)}>{s}</button>)}</div>}
            <div ref={end} />
          </div>
          <form className="assistant-in" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input placeholder={user ? `Ask anything, ${user.name.split(' ')[0]}…` : 'Ask anything…'} value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" />
            <button className="btn btn-primary btn-sm" disabled={!text.trim() || busy} aria-label="Send"><Send size={15} /></button>
          </form>
        </div>
      )}
      <button className="assistant-fab" onClick={() => setOpen(!open)} aria-label={open ? 'Close assistant' : 'Open travel assistant'}>
        {open ? <X size={22} /> : <Sparkles size={22} />}
      </button>
    </>
  );
}
