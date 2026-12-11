# RailBook BD — Official Bangladesh Railway Data Research

**Research Date:** 2026-12-11  
**Policy:** Authoritative official Bangladesh Railway / Government of Bangladesh sources only. Unofficial blogs or third-party websites are excluded from authoritative verification.

---

## 1. Official Sources Researched

| # | Source Title | Official URL | Retrieval Date | Information Extracted | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Bangladesh Railway Official Portal | `https://railway.gov.bd/` | 2026-12-11 | Root portal hosting notices, tenders, Eastern & Western zone schedules, and fare lists. | **VERIFIED SOURCE** |
| 2 | All Trains Schedule Page ("সকল ট্রেনের সময়সূচি") | `https://railway.gov.bd/site/page/87e1a3bc-1188-444a-935f-3312c145d5a7/-` | 2026-12-11 | Official entry page for Eastern Zone and Western Zone train timetables. | **VERIFIED SOURCE (PDFs require manual extraction)** |
| 3 | Eastern Zone Train Fare Chart ("পূর্বাঞ্চল ট্রেনের ভাড়ার তালিকা") | `https://railway.gov.bd/site/view/files/পূর্বাঞ্চল-ট্রেনের-ভাড়ার-তালিকা` | 2026-12-11 | Official Eastern Zone fare chart publication link. | **VERIFIED SOURCE (Fares not yet extracted into DB)** |
| 4 | Western Zone Train Fare Chart ("পশ্চিমাঞ্চল ট্রেনের ভাড়ার তালিকা") | `https://railway.gov.bd/site/view/files/পশ্চিমাঞ্চল-ট্রেনের-ভাড়ার-তালিকা` | 2026-12-11 | Official Western Zone fare chart publication link. | **VERIFIED SOURCE (Fares not yet extracted into DB)** |
| 5 | Bangladesh Railway Official E-Ticketing Portal | `https://eticket.railway.gov.bd/` | 2026-12-11 | Official CCSRTS ticketing portal (Shohoz-Synesis-Vincen JV): 10-day advance window, 4-seat per-transaction limit, official seat classes (`AC_B`, `AC_S`, `SNIGDHA`, `F_BERTH`, `F_SEAT`, `F_CHAIR`, `S_CHAIR`, `SHOVAN`, `SHULOV`). | **VERIFIED POLICY / NO OPEN API** |

---

## 2. Official Policies Confirmed
- **Seat Classes:** `AC_B`, `AC_S`, `Snigdha`, `F_Berth`, `F_Seat`, `F_Chair`, `S_Chair`, `Shovon`, `Shulov` match `server/src/constants/railway.ts`.
- **Booking Limits & Window:** Up to 4 seats per transaction; 10-day advance booking window (Western Zone ~08:00 AM, Eastern Zone ~02:00 PM).
- **Passenger ID Requirements:** Official portal requires NID, Birth Certificate (12–18), or Passport.

## 3. Data Not Yet Verified Into Database
- Station-by-station official codes and coordinates across Bangladesh Railway's full network.
- Exact current departure/arrival timings, intermediate station halts, and off-days from downloadable PDFs on `railway.gov.bd`.
- Official BDT fare matrix per origin-destination pair, train category, and coach class.
