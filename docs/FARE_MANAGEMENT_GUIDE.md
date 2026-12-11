# RailBook BD — Admin Fare Management Guide

## 1. Overview
Administrators manage official Bangladesh Railway fare records at `/admin/fares`, backed by `/api/v1/admin/fares`.

## 2. How to Add and Verify an Official Fare
1. Obtain the official fare chart from `https://railway.gov.bd/` (Eastern or Western Zone fare list).
2. Open `/admin/fares` → **Create Draft Fare**.
3. Select **Origin Station**, **Destination Station**, **Coach Class**, **Base Fare (BDT)**, optional **VAT** and **Service Charge**, **Effective From** date, and provide **Official Source Document Title**, **Source URL**, and **Retrieved Date**.
4. Click **Submit for Review** (`DRAFT` → `PENDING_REVIEW`).
5. A **different administrator** reviews the source evidence and clicks **Approve & Verify** (`PENDING_REVIEW` → `VERIFIED`) or **Reject** (`PENDING_REVIEW` → `REJECTED`).

## 3. Demo & Sandbox Safety
- Records marked `dataSource: 'demo'` can **never** be approved to `VERIFIED`.
- No official fares are seeded or invented by default.
