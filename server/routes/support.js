import { Router } from 'express';
import { db, save, uid, now, notify } from '../lib/db.js';
import { requireAuth, bad } from './middleware.js';

const r = Router();
r.use(requireAuth);

const autoReply = (category) => ({
  Cancellation: 'Thanks for reaching out. You can cancel eligible bookings instantly from My Trips — refunds to wallet are instant. An agent will review your request within 4 hours.',
  Refund: 'We have received your refund query. Refunds to the original payment method take 5–7 working days. Our team is checking the status with your bank.',
  Payment: 'Sorry about the payment trouble! If money was debited but the booking failed, it is auto-refunded within 48 hours. An agent will confirm shortly.',
  'Date Change': 'We can help you reschedule. Please share the new preferred date and time; fare difference (if any) will apply.',
  General: 'Thanks for contacting PlanDestination support. A travel expert will get back to you within 4 hours.'
}[category] || 'Thanks for contacting PlanDestination support. A travel expert will get back to you shortly.');

r.get('/tickets', (req, res) => res.json(db.tickets.filter((t) => t.userId === req.user.id)));

r.post('/tickets', (req, res) => {
  const { subject, category = 'General', bookingId, message } = req.body || {};
  if (!subject || String(subject).trim().length < 4) throw bad('Please add a subject');
  if (!message || String(message).trim().length < 10) throw bad('Please describe your issue (10+ characters)');
  const t = {
    id: uid('TK'), userId: req.user.id, subject: String(subject).trim(), category, bookingId: bookingId || null, status: 'open', priority: category === 'Payment' ? 'high' : 'normal',
    messages: [{ from: 'user', text: String(message).trim(), at: now() }, { from: 'agent', name: 'Maya (PlanDestination Assist)', text: autoReply(category), at: now() }],
    createdAt: now(), updatedAt: now()
  };
  db.tickets.unshift(t);
  notify(req.user.id, `Ticket ${t.id} created`, `We have received your request: “${t.subject}”.`, `/support?ticket=${t.id}`);
  save();
  res.json(t);
});

r.post('/tickets/:id/reply', (req, res) => {
  const t = db.tickets.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!t) throw bad('Ticket not found', 404);
  const text = String(req.body.text || '').trim();
  if (!text) throw bad('Message cannot be empty');
  t.messages.push({ from: 'user', text, at: now() });
  t.status = 'open';
  t.updatedAt = now();
  save();
  res.json(t);
});

r.post('/tickets/:id/close', (req, res) => {
  const t = db.tickets.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!t) throw bad('Ticket not found', 404);
  t.status = 'resolved';
  t.updatedAt = now();
  save();
  res.json(t);
});

export default r;
