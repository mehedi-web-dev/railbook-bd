# RailBook BD — Playwright Browser Testing Guide

## 1. Setup
1. Install dependencies from the repository root:
   ```bash
   npm install
   npx playwright install chromium
   ```
2. Ensure local environment files are configured (`server/.env` and `.env.local`).
3. Build both backend and frontend if not already running:
   ```bash
   cd server && npm run build && cd ..
   npm run build
   ```

---

## 2. Configured Viewports (`playwright.config.ts`)
- `desktop-chromium`: `1280x800`
- `tablet-chromium`: `768x1024`
- `mobile-chromium`: `390x844`

`playwright.config.ts` automatically reuses running local servers (`http://127.0.0.1:5000` and `http://127.0.0.1:3000`) or starts them via `webServer`.

---

## 3. Running Browser Tests
```bash
npm run test:e2e
```
To run a single viewport project:
```bash
npx playwright test --project=desktop-chromium
npx playwright test --project=mobile-chromium
```
