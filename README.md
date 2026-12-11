# RailBook BD

Full-stack Bangladesh Railway ticket search, seat reservation, booking, digital ticketing, admin management, and AI assistant platform.

> **Disclaimer:** RailBook BD is an independent software platform. Current station, train, route, and schedule records are **demo/unverified** data, and official Bangladesh Railway ticket issuance and live payments are **not** enabled.

---

## Architecture

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui (`src/`)
- **Backend:** Express 5, Node.js 22+, TypeScript, Mongoose (`server/`)
- **Database:** MongoDB Atlas Replica Set (required for multi-document seat-hold transactions)
- **Authentication:** Better Auth (session cookies, role-based admin access, password reset)
- **Payments:** SSLCommerz (`sandbox` mode only; blocked when verified fares are unavailable)
- **Digital Tickets:** `pdfkit` PDF generation, `qrcode` public verification (`/ticket/verify/[ticketReference]`)
- **AI Assistant:** RailBook AI via `@google/genai` (`server/src/modules/ai/`) with read-only database tools

---

## Local Development

### 1. Backend (`server/`)
```bash
cd server
npm install
npm run dev
```
Runs on `http://localhost:5000` (health check: `GET /api/v1/health`).

### 2. Frontend (root)
```bash
npm install
npm run dev
```
Runs on `http://localhost:3000`.

See [docs/LOCAL_DEVELOPMENT_GUIDE.md](docs/LOCAL_DEVELOPMENT_GUIDE.md) for full `.env` and `.env.local` setup.

---

## Verification & Testing

### Backend
```bash
cd server
npm test                 # 128 unit & API tests (node --test)
npm run lint             # ESLint
npm run type-check       # TypeScript (tsc --noEmit)
npm run build            # Production build (tsc -> dist/)
npm run test:integration # Live MongoDB Atlas integration & concurrency suite
```

### Frontend & E2E
```bash
npm test                 # 47 unit/component tests (vitest)
npm run lint             # ESLint
npm run type-check       # TypeScript (tsc --noEmit)
npm run build            # Next.js production build
npm run test:e2e         # 18 Playwright E2E tests (desktop, tablet, mobile)
```

---

## Release Status & Limitations

- **Verified Locally:** Authentication & RBAC, Dhaka–Chattogram & multi-station search (EN/BN/Banglish), atomic MongoDB seat holds & 5-way concurrency race, fare draft/review/two-admin approval workflow, unverified-fare payment block, PDF/QR ticket issuance & verification, admin dashboard & audit logs, and live `gemini-3.5-flash-lite` AI tool calling.
- **Not Tested Live / Missing Credentials:**
  - Live SSLCommerz sandbox/production checkout (no `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD`, and no verified official fares).
  - Live SMTP email delivery (no `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD`; outbox and templates verified via mocks).
- **Official Railway Limitations:** No public Bangladesh Railway API or verified official fare dataset is connected. Demo data cannot be marked `VERIFIED` without authoritative evidence.
- **Staging & Deployment Guides:**
  - [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md)
  - [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
  - [docs/RENDER_BACKEND_DEPLOYMENT.md](docs/RENDER_BACKEND_DEPLOYMENT.md)
  - [docs/PRODUCTION_GO_LIVE_CHECKLIST.md](docs/PRODUCTION_GO_LIVE_CHECKLIST.md)
