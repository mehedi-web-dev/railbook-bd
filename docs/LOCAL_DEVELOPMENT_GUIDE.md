# RailBook BD — Local Development Guide

## 1. Prerequisites
- **Node.js:** `>=22.0.0` (verified on `v24.18.0`; required by `@google/genai@3.9.0`).
- **MongoDB Atlas:** Replica set URI in `server/.env` (transactions are required for seat holds and payment confirmation).

---

## 2. Environment Files

### Frontend (`.env.local` in repo root)
```env
NEXT_PUBLIC_SERVER_BASE_URL=http://localhost:5000
```

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and set:
- `PORT=5000`
- `NODE_ENV=development`
- `CLIENT_URL=http://localhost:3000`
- `BETTER_AUTH_URL=http://localhost:5000`
- `BETTER_AUTH_SECRET=<32+-char-random-secret>`
- `MONGODB_URI=<mongodb-atlas-replica-set-uri>`
- `GEMINI_API_KEY=<google-ai-studio-api-key>`
- `GEMINI_MODEL=gemini-3.5-flash-lite`
- Optional: `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SMTP_*`

---

## 3. Startup Commands (Two Terminals)

### Terminal 1 — Express Backend (`http://localhost:5000`)
```bash
cd server
npm install
npm run dev
```
*(Or from repo root: `npm run dev:server`)*

### Terminal 2 — Next.js Frontend (`http://localhost:3000`)
```bash
npm install
npm run dev
```

---

## 4. Verification & Test Commands

### Backend (`cd server`)
- Unit & API tests (mocked DB/external services): `npm test`
- Live MongoDB Atlas integration & concurrency suite (isolated `railbook_bd_phase12_test` DB): `npm run test:integration`
- Lint / Type-check / Build: `npm run lint`, `npm run type-check`, `npm run build`

### Frontend (repo root)
- Component & UI tests (Vitest + RTL): `npm test`
- Lint / Type-check / Build: `npm run lint`, `npm run type-check`, `npm run build`

---

## 5. Seed Demo Railway Data (Optional)
```bash
cd server
npx tsx src/scripts/seed-railway-data.ts
```
> Demo data is explicitly tagged `dataSource: "demo"` and does not include verified official Bangladesh Railway fares.
