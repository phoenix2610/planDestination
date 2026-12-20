import { Link } from 'react-router-dom';
import { useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Empty, Skeleton } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { timeAgo } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Notifications() {
  useTitle('Notifications');
  const { setUnread } = useAuth();
  const { data, loading, setData } = useApi('/me/notifications');
  const readAll = async () => {
    await api('/me/notifications/read', { method: 'POST', body: {} });
    setData((data || []).map((n) => ({ ...n, read: true })));
    setUnread(0);
  };
  useEffect(() => { if (data?.some((n) => !n.read)) setUnread(data.filter((n) => !n.read).length); }, [data]);
  const open = async (n) => {
    if (n.read) return;
    await api('/me/notifications/read', { method: 'POST', body: { ids: [n.id] } });
    setData(data.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    setUnread((u) => Math.max(0, u - 1));
  };
  return (
    <div className="container section narrow">
      <div className="row-between mb"><h1 style={{ fontSize: 32, margin: 0 }}>Notifications</h1><button className="btn btn-outline btn-sm" onClick={readAll}><CheckCheck size={15} /> Mark all read</button></div>
      {loading ? <Skeleton h={70} count={5} /> : data?.length ? (
        <div className="card">
          {data.map((n) => {
            const Inner = (
              <div className="row" style={{ padding: 18, borderBottom: '1px solid var(--line-2)', alignItems: 'flex-start', background: n.read ? 'var(--card)' : 'var(--surface-2)' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', marginTop: 6, background: n.read ? 'transparent' : 'var(--brand)', flexShrink: 0 }} />
                <div className="grow"><b className="small">{n.title}</b><div className="small muted">{n.body}</div></div>
                <span className="tiny muted" style={{ whiteSpace: 'nowrap' }}>{timeAgo(n.createdAt)}</span>
              </div>
            );
            return n.link ? <Link key={n.id} to={n.link} onClick={() => open(n)}>{Inner}</Link> : <div key={n.id} onClick={() => open(n)}>{Inner}</div>;
          })}
        </div>
      ) : <Empty icon={Bell} title="You’re all caught up" />}
    </div>
  );
}
