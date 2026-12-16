import { useParams, Link } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { Skeleton, ErrorBox } from '../components/UI.jsx';
import { useApi, useTitle } from '../lib/hooks.js';
import { inrBase as inr, fmtDate, TYPE_LABEL } from '../lib/format.js';

const words = (n) => {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (x) => (x < 20 ? a[x] : `${b[Math.floor(x / 10)]} ${a[x % 10]}`).trim();
  const three = (x) => (x >= 100 ? `${a[Math.floor(x / 100)]} Hundred ${two(x % 100)}` : two(x)).trim();
  if (!n) return 'Zero';
  const parts = [];
  const cr = Math.floor(n / 1e7); n %= 1e7;
  const l = Math.floor(n / 1e5); n %= 1e5;
  const t = Math.floor(n / 1e3); n %= 1e3;
  if (cr) parts.push(`${three(cr)} Crore`);
  if (l) parts.push(`${two(l)} Lakh`);
  if (t) parts.push(`${two(t)} Thousand`);
  if (n) parts.push(three(n));
  return parts.join(' ');
};

export default function Invoice() {
  const { id } = useParams();
  const { data: b, loading, error } = useApi(`/bookings/${id}`);
  useTitle(b ? `Invoice ${b.ref}` : 'Invoice');
  if (loading) return <div className="container section narrow"><Skeleton h={500} /></div>;
  if (error) return <div className="container section narrow"><ErrorBox error={error} /></div>;
  const service = b.lines.reduce((a, l) => a + (/tax|gst|fee|charges/i.test(l.label) ? 0 : l.amount), 0);
  const taxes = b.subtotal - service;
  const intra = true;
  return (
    <div className="invoice-page">
      <div className="row-between no-print" style={{ maxWidth: 820, margin: '0 auto 16px' }}>
        <Link to={`/booking/${b.id}`} className="btn btn-outline btn-sm"><ArrowLeft size={14} /> Back to booking</Link>
        <button className="btn btn-dark btn-sm" onClick={() => window.print()}><Printer size={14} /> Print / Save PDF</button>
      </div>
      <div className="invoice">
        <div className="row-between wrap" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="logo"><span className="logo-mark"><b style={{ fontSize: 18 }}>P</b></span><span><b>Plan</b>Destination</span></div>
            <div className="tiny muted mt">PlanDestination Travels Pvt. Ltd.<br />4th Floor, Horizon Tower, Outer Ring Road, Bengaluru 560103<br />GSTIN 29AAPCP4821K1Z6 · CIN U63040KA2019PTC123456</div>
          </div>
          <div className="right">
            <h2 style={{ margin: 0 }}>Tax Invoice</h2>
            <div className="small">Invoice no. <b>INV-{b.ref.slice(2)}</b></div>
            <div className="small">Date {fmtDate(b.payment?.paidAt || b.createdAt)}</div>
            <div className="small">Booking ref <b>{b.ref}</b></div>
          </div>
        </div>
        <hr className="divider" />
        <div className="grid g2">
          <div><div className="label">Billed to</div><b>{b.travellers[0]?.name || b.contact.email}</b><div className="small muted">{b.contact.email}<br />+91 {b.contact.phone}{b.contact.gst && <><br />GSTIN {b.contact.gst}</>}</div></div>
          <div><div className="label">Service</div><b>{TYPE_LABEL[b.type]} · {b.title}</b><div className="small muted">{b.subtitle}</div></div>
        </div>
        <table className="table mt-lg">
          <thead><tr><th>#</th><th>Description</th><th>SAC</th><th className="right">Amount</th></tr></thead>
          <tbody>
            {b.lines.map((l, i) => <tr key={l.label}><td>{i + 1}</td><td>{l.label}</td><td className="small muted">{b.type === 'hotel' || b.type === 'homestay' ? '996311' : b.type === 'flight' ? '996425' : '998551'}</td><td className="right">{inr(l.amount)}</td></tr>)}
            {b.coupon && <tr><td></td><td>Discount ({b.coupon.code})</td><td></td><td className="right green">−{inr(b.coupon.discount)}</td></tr>}
          </tbody>
        </table>
        <div className="grid g2 mt">
          <div className="small muted">
            <div>Taxable value: {inr(service)}</div>
            {intra ? <><div>CGST: {inr(taxes / 2)}</div><div>SGST: {inr(taxes / 2)}</div></> : <div>IGST: {inr(taxes)}</div>}
            <div className="mt">Amount in words: <b style={{ color: 'var(--ink)' }}>Rupees {words(Math.round(b.amount))} Only</b></div>
          </div>
          <div>
            <div className="sum-line"><span>Subtotal</span><span>{inr(b.subtotal)}</span></div>
            {b.coupon && <div className="sum-line"><span>Discount</span><span>−{inr(b.coupon.discount)}</span></div>}
            <div className="sum-total"><span>Total paid</span><span>{inr(b.amount)}</span></div>
            <div className="tiny muted mt">Paid via {b.payment?.label || '—'} · {b.payment?.paymentId}</div>
          </div>
        </div>
        {b.refund && <div className="alert alert-info mt small">Booking cancelled. Refund of {inr(b.refund.amount)} ({b.refund.status}). A credit note will be issued separately.</div>}
        <hr className="divider" />
        <div className="tiny muted">This is a computer-generated invoice and does not require a signature. For queries write to care@plandestination.com.</div>
      </div>
    </div>
  );
}
