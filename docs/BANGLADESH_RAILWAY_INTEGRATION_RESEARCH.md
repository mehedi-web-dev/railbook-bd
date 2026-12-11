# RailBook BD — Bangladesh Railway Official Integration Research

**Research Date:** 2026-12-11

---

## 1. Official Ticketing Infrastructure
- Bangladesh Railway's Centrally Computerized Seat Reservation & Ticketing System (**CCSRTS**) powers `https://eticket.railway.gov.bd/` and the **Rail Sheba** mobile application, operated under contract by **Shohoz-Synesis-Vincen JV**.

## 2. Public / Partner API Availability
- **Public API:** **NOT AVAILABLE** — Bangladesh Railway does not publish a public API for third-party applications to query live seat availability, lock seats, or issue official tickets.
- **Scraping / Unauthorized Access:** Explicitly avoided and prohibited; RailBook BD will never scrape restricted portals or bypass authentication.

## 3. Requirements for Official Integration
To transition RailBook BD from `demo` mode to an authorized official ticketing platform, the following approvals are required:
1. Formal commercial & technical partnership agreement with **Bangladesh Railway (Ministry of Railways)** and the authorized CCSRTS operator.
2. Provisioned partner API credentials (mTLS/OAuth/signed partner tokens) for live station, train, schedule, fare, seat inventory, reservation, and PNR/ticket issuance endpoints.
3. Compliance with Bangladesh Railway passenger ID verification (NID / Birth Certificate / Passport) and settlement/reconciliation rules.

## 4. Current Capability Boundary
- **Demo-Only Today:** Train search, coach/seat layout, hold reservations, and digital ticket PDFs operate against RailBook BD's local MongoDB database (`dataSource: 'demo'`).
- **Official Issuance Disclaimer:** Public verification and PDF tickets explicitly state that RailBook BD verification is **not** an official Bangladesh Railway verification unless an authorized railway integration is established.
