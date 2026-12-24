# PlanDestination

A full-stack travel booking platform: flights, hotels, homestays, holidays, trains, buses, cabs, cruises, activities, visa, insurance, forex and gift cards, with its own payment gateway, **PlanPay**.

## Stack

- **Frontend:** React 18, React Router 6, Vite, Lucide icons, hand-written CSS design system (no UI framework)
- **Backend:** Node.js + Express 5, file-backed JSON database, HMAC-signed auth tokens, scrypt password hashing
- **Payments:** PlanPay, the in-house gateway (payment intents, card Luhn/expiry/CVV validation, brand detection, 3-D Secure-style OTP, UPI collect + QR, net banking, wallet, card EMI, Pay Later, saved tokenised cards, retries, expiry, refunds)

## Run it

```bash
npm install
npm run dev        # API on :4000 + web on :5173 (open http://localhost:5173)
```

Production:

```bash
npm run build
APP_SECRET=$(openssl rand -hex 32) npm start     # serves the app + API on http://localhost:4000
```

Other scripts: `npm test` (API test suite), `npm run reset-db` (restore seed data).

## Deploy

The app is a single Node service: Express serves the API and the built React app, and data lives in one JSON file at `DATA_DIR`. It needs a persistent disk, so pick a host with volumes (Render, Railway, Fly.io, a VPS). Serverless hosts like Vercel won't keep the data.

**Render (one click):** push this repo, then in Render choose *New → Blueprint* and select it. `render.yaml` creates a Docker web service with a 1 GB disk at `/data`, a generated `APP_SECRET`, and a health check.

**Docker anywhere:**

```bash
docker build -t plandestination .
docker run -d -p 4000:4000 -e APP_SECRET=change-me -v pd-data:/data plandestination
```

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | HTTP port |
| `APP_SECRET` | dev value | Signs login tokens and OTPs. **Set this in production.** |
| `DATA_DIR` | `server/data` | Where `db.json` is stored |
| `NODE_ENV` | — | `production` enables HSTS + Content-Security-Policy |

Production hardening included: gzip compression, security headers + CSP, per-IP rate limits on auth/payments/API, atomic DB writes, immutable asset caching, `/api/health`, `robots.txt`, `sitemap.xml`, graceful shutdown, and a non-root Docker user. CI (`.github/workflows/ci.yml`) runs the tests, builds, and smoke-tests the production server on every push.

## Demo accounts

| Role      | Email                        | Password   |
|-----------|------------------------------|------------|
| Traveller | demo@plandestination.com     | demo1234   |
| Admin     | admin@plandestination.com    | admin1234  |

## PlanPay test credentials

| Method | Value | Result |
|---|---|---|
| Card | `4111 1111 1111 1111` | Success (OTP) |
| Card | `5555 5555 5555 4444` | Success, Mastercard (OTP) |
| Card | `4000 0000 0000 0002` | Declined |
| Card | `4000 0000 0000 9995` | Insufficient funds |
| UPI | any `name@bank` | Auto-approves after ~7s |
| UPI | `fail@bank` | Declined |

The OTP is shown on screen as a simulated SMS. Use any future expiry and any CVV.

## Modules (45+ pages)

1. Home · 2. Flights (one-way, round trip, fare families, seat map, price alerts) · 3. Hotels · 4. Hotel details (gallery, rooms, meal plans, reviews, map) · 5. Homestays & villas · 6. Holiday packages · 7. Package details (itinerary) · 8. Trains (availability, classes, PNR status) · 9. Buses (sleeper/seater seat layouts, boarding points) · 10. Cabs (outstation, round trip, airport, rentals) · 11. Cruises · 12. Cruise details · 13. Activities · 14. Activity details · 15. Visa · 16. Visa details · 17. Travel insurance · 18. Forex · 19. Gift cards · 20. Offers & coupons · 21. Flight status · 22. Travel guides · 23. Guide article · 24. Checkout · 25. PlanPay gateway · 26. Booking confirmation / e-ticket (print to PDF, cancel with refund preview) · 27. My Trips · 28. Login / Signup / Forgot password · 29. Account (profile, saved travellers, saved cards, price alerts, security) · 30. Wallet & rewards (top-up, gift card redemption, points conversion) · 31. Wishlist · 32. Notifications · 33. Help & support (FAQ, tickets with chat threads) · 34. Admin console (revenue, bookings, payments, users, tickets) · 35. About / Contact / Careers / Terms / Privacy · 36. 404

### Added in v2

- **Trip Planner** – day-by-day itineraries, budget meter with category split, packing checklist, notes, import confirmed bookings, public share links (`/plan/:id`), print
- **Explore by budget** – every destination that fits your budget, month, nights and group size, with flight + hotel estimates
- **Maya, the travel assistant** – chat widget that understands "flights from Delhi to Goa", "honeymoon under 60k", refunds, visas, PNR and more, with deep links
- **Global search** – command palette (`Ctrl/⌘ + K` or `/`) across cities, holidays, cruises, visas, guides and pages, plus recent searches
- **Fare calendar** – month view of the lowest fare per day, cheap/expensive days highlighted
- **Hotel compare** – pick up to 3 properties and compare price, rating, policies and every amenity side by side
- **Web check-in & boarding passes** with QR codes · **GST tax invoice** page · **Add to calendar** (.ics) · **Share** trips
- **Live tracking** for cab and bus bookings (route map, ETA, driver, SOS) · **Live train running status**
- **Split payments** – use wallet balance for part of any booking, pay the rest via PlanPay
- **OTP login** · **Refer & earn** (₹250 each + 500 points on a friend's first trip) · **Rewards tiers** page
- **Luxury design system** (v3): ivory, forest-ink and brass palette, Cormorant Garamond + Jost type, hairline borders, editorial layouts, curated Unsplash photography with graceful fallbacks
- **Dark mode** (system/light/dark) · **Multi-currency display** (INR, USD, EUR, GBP, AED, SGD)
- **Notification preferences** and **export my data** · **Group booking** requests
- **Recently viewed** and **flash sale** countdown on the home page
- **Admin:** coupon management, refund processing, CSV export
- **Installable PWA** with offline fallback

Prices are recomputed on the server for every quote and booking, so the client can't tamper with them.
