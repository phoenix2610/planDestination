import { Link, useParams } from 'react-router-dom';
import { Share2 } from 'lucide-react';
import { Img, Skeleton, ErrorBox } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { fmtDate } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';

export default function GuideDetail() {
  const { slug } = useParams();
  const toast = useToast();
  const { data: g, loading, error } = useApi(`/guides/${slug}`);
  useTitle(g?.title);
  if (loading) return <div className="container section narrow"><Skeleton h={400} /></div>;
  if (error) return <div className="container section narrow"><ErrorBox error={error} /></div>;
  return (
    <article className="container section narrow">
      <Link to="/guides" className="link small">← All guides</Link>
      <span className="badge badge-blue mt" style={{ display: 'inline-flex', marginTop: 16 }}>{g.tag}</span>
      <h1 style={{ marginTop: 12 }}>{g.title}</h1>
      <div className="row-between wrap mb">
        <div className="row"><span className="avatar">{g.author[0]}</span><div><b className="small">{g.author}</b><div className="tiny muted">{fmtDate(g.date)} · {g.read} min read</div></div></div>
        <button className="btn btn-outline btn-sm" onClick={() => { navigator.clipboard?.writeText(location.href); toast.success('Link copied'); }}><Share2 size={14} /> Share</button>
      </div>
      <div className="media" style={{ aspectRatio: '16/8', borderRadius: 2, marginBottom: 28 }}><Img src={g.image} alt="" /></div>
      <div className="article">{g.body.map((p, i) => <p key={i}>{p}</p>)}</div>
      <div className="card card-pad row-between wrap mt-lg" style={{ background: 'var(--navy)', color: '#fff' }}>
        <div><h3 style={{ color: '#fff' }}>Inspired? Start planning.</h3><span className="small" style={{ color: '#c4cee8' }}>Find flights, stays and curated holidays.</span></div>
        <div className="row"><Link to="/holidays" className="btn btn-primary">Explore holidays</Link></div>
      </div>
    </article>
  );
}
