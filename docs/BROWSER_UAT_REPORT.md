# RailBook BD — Phase 17 Browser UAT Report

**Test Runner:** Playwright `1.65.2` (Chromium)  
**Viewports Tested:** Desktop (`1280x800`), Tablet (`768x1024`), Mobile (`390x844`)  
**Servers:** Frontend `http://localhost:3000`, Backend `http://localhost:5000`

Status legend: **PASS** | **FAIL** | **BLOCKED** | **NOT TESTED**

---

## 1. Automated Playwright Browser Suite (`e2e/railbook.spec.ts`)

| Test Case | Desktop | Tablet | Mobile | Notes |
| :--- | :---: | :---: | :---: | :--- |
| 1. Homepage renders, EN/BN toggle, zero console/page errors, zero horizontal overflow | **PASS** | **PASS** | **PASS** | Verified `scrollWidth <= clientWidth + 2` and zero runtime/hydration errors. |
| 2. Unauthenticated `/dashboard` & `/admin` redirect to `/login` | **PASS** | **PASS** | **PASS** | Protected routes enforce auth redirect. |
| 3. Login & Registration form rendering and validation | **PASS** | **PASS** | **PASS** | Form inputs and empty submit validation verified. |
| 4. `/search` loads cleanly without overflow | **PASS** | **PASS** | **PASS** | Responsive layout verified across all 3 viewports. |
| 5. `/ticket/verify/TKT-INVALID-000000` shows invalid state + RailBook BD disclaimer (no PII) | **PASS** | **PASS** | **PASS** | Disclaimer rendered cleanly. |
| 6. `RailBookAiWidget` opens, sends message, handles response/error state | **PASS** | **PASS** | **PASS** | Responsive drawer/panel verified on mobile and desktop. |

**Total Automated Playwright Result:** **18 passed, 0 failed** (6 tests x 3 viewports).

---

## 2. Bugs Discovered & Fixed During Browser Testing
1. **`server/.env` Resolution When Started From Repo Root (`server/src/config/env.ts`):**
   - **Root Cause:** Running `node server/dist/server.js` from repo root caused `dotenv/config` to look for `.env` in `process.cwd()` instead of `server/.env`, leaving `GEMINI_API_KEY` unset during Playwright's `webServer` boot.
   - **Fix:** Updated `server/src/config/env.ts` to resolve `server/.env` relative to `import.meta.url` (`../../.env`) and configured `cwd: "./server"` in `playwright.config.ts`.
2. **CORS Origin Mismatch in Playwright (`127.0.0.1:3000` vs `localhost:3000`):**
   - **Root Cause:** `server/.env` `CLIENT_URL` allows `http://localhost:3000`, while Playwright initially used `http://127.0.0.1:3000`.
   - **Fix:** Standardized `playwright.config.ts` to `http://localhost:3000`.

---

## 3. Remaining Blocked / Untested Browser Flows
- **Live SSLCommerz Checkout Redirect in Browser:** **BLOCKED** (no `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` and no verified railway fares).
- **Live SMTP Email Delivery:** **BLOCKED** (no `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD`).
- **Safari / Firefox Cross-Browser Runs:** **NOT TESTED** (Chromium Desktop, Tablet, and Mobile executed).
