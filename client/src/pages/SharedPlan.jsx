import { useParams, Link } from 'react-router-dom';
import { CalendarDays, Users, Route } from 'lucide-react';
import { Skeleton, Empty, Img } from '../components/UI.jsx';
import { PlanDays, BudgetMeter } from '../components/PlanView.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { fmtDate } from '../lib/format.js';

export default function SharedPlan() {
  const { shareId } = useParams();
  const { data: t, loading, error } = useApi(`/planner/shared/${shareId}`);
  useTitle(t?.name || 'Shared trip');
  if (loading) return <div className="container section"><Skeleton h={300} /></div>;
  if (error) return <div className="container section"><Empty icon={Route} title="This plan isn’t available" text={error.message} action={<Link to="/planner" className="btn btn-primary">Plan your own trip</Link>} /></div>;
  return (
    <>
      <section className="hero hero-sm" style={{ paddingBottom: 40 }}>
        <div className="hero-bg"><Img src={t.cover} alt="" /></div>
        <div className="container">
          <span className="eyebrow" style={{ color: 'var(--brand-2)' }}>Shared by {t.owner}</span>
          <h1>{t.name}</h1>
          <div className="row wrap" style={{ gap: 18 }}><span className="row gap-sm"><CalendarDays size={16} /> {fmtDate(t.start, { day: 'numeric', month: 'short' })} – {fmtDate(t.end)}</span><span className="row gap-sm"><Users size={16} /> {t.travellers} travellers</span></div>
        </div>
      </section>
      <div className="container">
        <div className="layout-r mt-lg">
          <PlanDays trip={t} />
          <aside className="col sticky">
            <BudgetMeter trip={t} />
            {t.notes && <div className="card summary"><span className="label">Notes</span><p className="small mt mb-0" style={{ whiteSpace: 'pre-wrap' }}>{t.notes}</p></div>}
            <Link to="/planner" className="btn btn-primary">Plan your own trip</Link>
          </aside>
        </div>
      </div>
    </>
  );
}
