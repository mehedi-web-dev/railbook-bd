# RailBook BD — Railway Database & REST API Documentation

এই ডকুমেন্টে RailBook BD-এর Phase 05 Railway Database Models, Relationships, Public ও Admin REST API (`/api/v1`), Validation, Pagination, Security এবং Idempotent Seed নির্দেশিকা দেওয়া হলো।

---

## 1. Database Models & Relationships

All models use Mongoose with MongoDB `ObjectId` references (no unnecessary nested duplication).

| Model | Collection | Key Fields & Uniqueness | Relationships |
| :--- | :--- | :--- | :--- |
| **Station** | `stations` | `name`, `nameBn`, `code` (unique uppercase), `division`, `district`, `address`, `coordinates?`, `isActive` | Referenced by `Route` & `Schedule` |
| **Train** | `trains` | `name`, `nameBn`, `trainNumber` (unique), `trainType`, `coachClasses`, `operatingDays`, `isActive`, `dataSource` (`official_verified` \| `demo`), `lastVerifiedAt` | Referenced by `Route`, `Schedule`, `Coach`, `Seat` |
| **Route** | `routes` | `train`, `originStation`, `destinationStation`, `intermediateStations[{ station, sequence }]`, `distance`, `estimatedDuration`, `routeCode` (unique), `isActive` | Belongs to `Train`; references `Station` |
| **Schedule** | `schedules` | `train`, `route`, `departureStation`, `arrivalStation`, `departureTime` (`HH:mm`), `arrivalTime` (`HH:mm`), `journeyDuration`, `operatingDays`, `effectiveFrom`, `effectiveUntil`, `isActive`, `dataSource`, `lastVerifiedAt` | Belongs to `Train`, `Route`, `Station` |
| **Coach** | `coaches` | `train`, `coachCode` (unique per train), `coachClass`, `totalSeats`, `seatLayout`, `isActive` | Belongs to `Train`; has many `Seat` |
| **Seat** | `seats` | `coach`, `train`, `seatNumber` (unique per coach), `seatType`, `seatPosition`, `isActive` | Belongs to `Coach` & `Train` |

---

## 2. Authentication & Authorization

- **Public Endpoints (`GET`)**: Authentication ছাড়াই অ্যাক্সেসযোগ্য। Inactive records ডিফল্টভাবে public list/search-এ দেখানো হয় না।
- **Admin Endpoints (`POST`, `PATCH`, `DELETE`)**: Better Auth session (`authenticate`) এবং server-side `role: "admin"` (`authorizeAdmin`) বাধ্যতামূলক। Unauthenticated রিকোয়েস্টে `401`, এবং normal user রিকোয়েস্টে `403` রিটার্ন করে।

---

## 3. API Endpoints (`/api/v1`)

### Stations (`/api/v1/stations`)
- `GET /api/v1/stations` — Paginated list (`page`, `limit`, `search`, `division`, `sortBy`, `sortOrder`, `isActive`)
- `GET /api/v1/stations/search?q=dhaka&limit=10` — Safe regex search across `name`, `nameBn`, `code`, `district`, `division`
- `GET /api/v1/stations/:id` — Single station by ObjectId
- `POST /api/v1/stations` *(Admin)* — Create station
- `PATCH /api/v1/stations/:id` *(Admin)* — Update station
- `DELETE /api/v1/stations/:id` *(Admin)* — Delete station

### Trains (`/api/v1/trains`)
- `GET /api/v1/trains` — Paginated list (`page`, `limit`, `search`, `trainType`, `coachClass`, `dataSource`, `sortBy`, `sortOrder`, `isActive`)
- `GET /api/v1/trains/search?q=suborno&limit=10` — Safe regex search across active trains
- `GET /api/v1/trains/:id` — Single train by ObjectId
- `POST /api/v1/trains` *(Admin)* — Create train
- `PATCH /api/v1/trains/:id` *(Admin)* — Update train
- `DELETE /api/v1/trains/:id` *(Admin)* — Delete train

### Routes (`/api/v1/routes`)
- `GET /api/v1/routes` — Paginated list with populated `train`, `originStation`, `destinationStation`, `intermediateStations.station`
- `GET /api/v1/routes/:id` — Single route by ObjectId
- `POST /api/v1/routes` *(Admin)* — Create route (validates `originStation !== destinationStation` and valid DB references)
- `PATCH /api/v1/routes/:id` *(Admin)* — Update route
- `DELETE /api/v1/routes/:id` *(Admin)* — Delete route

### Schedules (`/api/v1/schedules`)
- `GET /api/v1/schedules` — Paginated list (`train`, `route`, `departureStation`, `arrivalStation`, `day`, `page`, `limit`)
- `GET /api/v1/schedules/:id` — Single schedule by ObjectId
- `POST /api/v1/schedules` *(Admin)* — Create schedule (supports overnight journeys; validates `HH:mm`, `effectiveUntil >= effectiveFrom`, and train/route ownership)
- `PATCH /api/v1/schedules/:id` *(Admin)* — Update schedule
- `DELETE /api/v1/schedules/:id` *(Admin)* — Delete schedule

### Coaches (`/api/v1/coaches`)
- `GET /api/v1/coaches/train/:trainId` — Paginated coaches for a train
- `POST /api/v1/coaches` *(Admin)* — Create coach (validates `coachClass` against `train.coachClasses` & `seatLayout` capacity)
- `PATCH /api/v1/coaches/:id` *(Admin)* — Update coach
- `DELETE /api/v1/coaches/:id` *(Admin)* — Delete coach

### Seats (`/api/v1/seats`)
- `GET /api/v1/seats/coach/:coachId` — Paginated seats for a coach
- `POST /api/v1/seats/bulk` *(Admin)* — Bulk create seats for a coach (validates uniqueness & coach `totalSeats` limit)
- `PATCH /api/v1/seats/:id` *(Admin)* — Update seat
- `DELETE /api/v1/seats/:id` *(Admin)* — Delete seat

---

## 4. Standard Response & Error Format

**Success (`200` / `201`):**
```json
{
  "success": true,
  "message": "Stations retrieved successfully",
  "data": {
    "items": [],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

**Error (`400` / `401` / `403` / `404` / `409`):**
```json
{
  "success": false,
  "message": "Validation error",
  "errors": [
    {
      "field": "params.id",
      "message": "Invalid MongoDB ObjectId"
    }
  ]
}
```

---

## 5. Seed Script

Idempotent demo/reference seed script:
```bash
cd server
npx tsx src/scripts/seed-railway-data.ts
```
- Inserts only if missing (`$setOnInsert`) — safe to run repeatedly.
- Marks seeded trains and schedules as `dataSource: "demo"` with `lastVerifiedAt: null`.
