import { Gift, Copy, Share2, UserPlus, Wallet, Award, Check } from 'lucide-react';
import { Skeleton, Empty } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inrBase as inr, fmtDate } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';

export default function Refer() {
  useTitle('Refer & earn');
  const toast = useToast();
  const { data, loading } = useApi('/me/referrals');
  const link = data ? `${location.origin}/signup?ref=${data.code}` : '';
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Join me on PlanDestination', text: `Use my code ${data.code} and get ₹250 extra on signup!`, url: link });
      else { await navigator.clipboard.writeText(link); toast.success('Invite link copied'); }
    } catch {}
  };
  return (
    <div className="container section">
      <div className="app-banner" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <span className="eyebrow" style={{ color: 'var(--brand-2)' }}>Refer & earn</span>
          <h2>Give ₹250, get ₹250 — plus 500 points on their first trip.</h2>
          <p style={{ color: '#c9d2ea' }}>Invite friends to PlanDestination. They get ₹750 in their wallet on signup (₹500 welcome + ₹250 referral). You get ₹250 instantly and 500 bonus points when they make their first booking.</p>
          {loading ? <Skeleton h={50} /> : (
            <div className="row wrap mt">
              <span className="code-pill" style={{ fontSize: 20, padding: '10px 18px', background: 'rgba(255,255,255,.1)', color: '#fff', borderColor: '#ff8f3d' }}>{data.code}</span>
              <button className="btn btn-primary" onClick={share}><Share2 size={16} /> Share invite</button>
              <button className="btn" style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }} onClick={() => { navigator.clipboard?.writeText(data.code); toast.success('Code copied'); }}><Copy size={16} /> Copy code</button>
            </div>
          )}
        </div>
        <div className="col" style={{ position: 'relative', zIndex: 1, gap: 14 }}>
          {[[UserPlus, 'Friend signs up with your code'], [Wallet, 'You both get ₹250 instantly'], [Award, 'You earn 500 points on their first booking']].map(([I, t], i) => (
            <div key={t} className="row" style={{ background: 'rgba(255,255,255,.08)', borderRadius: 2, padding: 14 }}><span className="assistant-ava"><I size={16} /></span><span className="small"><b>Step {i + 1}</b><br />{t}</span></div>
          ))}
        </div>
      </div>
      <div className="grid g3 mt-lg">
        <div className="card stat"><div className="k">Friends joined</div><div className="v">{data?.list.length ?? '—'}</div></div>
        <div className="card stat"><div className="k">Earned</div><div className="v">{data ? inr(data.earned) : '—'}</div></div>
        <div className="card stat"><div className="k">First trips booked</div><div className="v">{data?.list.filter((x) => x.booked).length ?? '—'}</div></div>
      </div>
      <div className="card mt-lg">
        <div className="card-pad"><h3 className="mb-0">Your referrals</h3></div>
        {data?.list.length ? (
          <div className="table-wrap"><table className="table"><thead><tr><th>Friend</th><th>Joined</th><th>Reward</th><th>First trip</th></tr></thead>
            <tbody>{data.list.map((r) => <tr key={r.id}><td><b className="small">{r.name}</b></td><td className="small muted">{fmtDate(r.createdAt)}</td><td className="green bold">{inr(r.reward)}</td><td>{r.booked ? <span className="badge badge-green"><Check size={11} /> Booked · +500 pts</span> : <span className="badge">Not yet</span>}</td></tr>)}</tbody></table></div>
        ) : <Empty icon={Gift} title="No referrals yet" text="Share your code — rewards land in your wallet the moment a friend joins." />}
      </div>
    </div>
  );
}
