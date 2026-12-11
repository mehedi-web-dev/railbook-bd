# RailBook BD — Railway Data Verification Report

**Audit Date:** 2026-12-11  
**Baseline:** `server/src/scripts/seed-railway-data.ts` (7 demo stations, 6 demo trains, 6 demo routes, 6 demo schedules).

Classification: **VERIFIED** | **UNVERIFIED** | **DEMO** | **EXPIRED**

---

## 1. Summary by Entity

| Entity | Current Count | Provenance (`dataSource`) | `lastVerifiedAt` | Classification |
| :--- | :---: | :---: | :---: | :--- |
| **Stations** | 7 | Reference seed (`DA`, `CGP`, `CXB`, `SYL`, `RAJ`, `KHL`, `COM`) | `null` | **DEMO / UNVERIFIED** |
| **Trains** | 6 | `demo` (`701` Suborno Express, etc.) | `null` | **DEMO / UNVERIFIED** |
| **Routes** | 6 | Reference seed | `null` | **DEMO / UNVERIFIED** |
| **Schedules** | 6 | `demo` | `null` | **DEMO / UNVERIFIED** |
| **Fares** | 0 | `fareStatus: 'UNAVAILABLE'` (`totalAmount: null`) | `null` | **UNVERIFIED (Payment Blocked)** |

---

## 2. Difference & Gap Analysis
1. **Station Codes:** Demo seed uses `DA`, `CGP`, `CXB`, `SYL`, `RAJ`, `KHL`, `COM`. Official Bangladesh Railway station codes from the `railway.gov.bd` timetable/fare charts have not yet been audited against every station record, so all 7 remain **DEMO / UNVERIFIED** and were **not** overwritten.
2. **Train Numbers, Operating Days & Timings:** Even though `Suborno Express (701/702)` is a real Bangladesh Railway service on Dhaka–Chattogram, its exact current departure/arrival times, off-days, and all 5 other demo trains (`701`–`788` etc.) have not been extracted from a current official `railway.gov.bd` timetable PDF. Therefore, all 6 trains, routes, and schedules remain tagged `dataSource: 'demo'` and `lastVerifiedAt: null`.
3. **Fares:** Zero BDT fares are seeded. Payment initiation remains strictly blocked (`400`) when `fareStatus === 'UNAVAILABLE'`.
4. **Seat Classes (`COACH_CLASSES`):** The 9 coach class identifiers in `server/src/constants/railway.ts` match Bangladesh Railway's official e-ticket classes (**VERIFIED**).
