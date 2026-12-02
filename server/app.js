import express from 'express';
import compression from 'compression';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attachUser } from './routes/middleware.js';
import { securityHeaders, rateLimit } from './lib/security.js';
import { db } from './lib/db.js';
import { HOLIDAYS, CRUISES, VISAS, GUIDES } from './lib/catalog.js';
import auth from './routes/auth.js';
import catalog from './routes/catalog.js';
import bookings from './routes/bookings.js';
import pay from './routes/pay.js';
import account from './routes/account.js';
import support from './routes/support.js';
import admin from './routes/admin.js';
import planner from './routes/planner.js';

const app = express();
const started = Date.now();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(compression());
app.use(securityHeaders);
app.use(express.json({ limit: '1mb' }));
app.use(attachUser);

app.get('/api/health', (req, res) => res.json({ ok: true, uptime: Math.round((Date.now() - started) / 1000), users: db.users.length, bookings: db.bookings.length }));
app.use('/api/auth', rateLimit({ windowMs: 60_000, max: 30, key: 'auth' }), auth);
app.use('/api/pay', rateLimit({ windowMs: 60_000, max: 60, key: 'pay' }), pay);
app.use('/api', rateLimit({ windowMs: 60_000, max: 600, key: 'api' }));
app.use('/api', catalog);
app.use('/api/bookings', bookings);
app.use('/api/me', account);
app.use('/api/support', support);
app.use('/api/admin', admin);
app.use('/api/planner', planner);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /pay/\nDisallow: /admin\nSitemap: ${req.protocol}://${req.get('host')}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => {
  const base = `${req.protocol}://${req.get('host')}`;
  const paths = ['/', '/flights', '/hotels', '/homestays', '/holidays', '/trains', '/buses', '/cabs', '/cruises', '/activities', '/visa', '/insurance', '/forex', '/gift-cards', '/offers', '/flight-status', '/guides', '/explore', '/planner', '/rewards', '/about', '/contact', '/careers', '/terms', '/privacy',
    ...HOLIDAYS.map((h) => `/holidays/${h.id}`), ...CRUISES.map((c) => `/cruises/${c.id}`), ...VISAS.map((v) => `/visa/${v.slug}`), ...GUIDES.map((g) => `/guides/${g.slug}`)];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${base}${p}</loc></url>`).join('')}</urlset>`);
});

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(dist)) {
  app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist, { maxAge: '1h', setHeaders: (res, p) => p.endsWith('sw.js') && res.setHeader('Cache-Control', 'no-cache') }));
  app.get(/^(?!\/api).*/, (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'index.html')); });
}

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
});

export default app;
