# RailBook BD — Railway Data Provenance & Import Strategy

## 1. Current Data Status
- **Mode:** Demo / Unverified (`dataSource: 'demo'`).
- RailBook BD does **not** currently hold an authorized API integration with Bangladesh Railway.
- Accordingly:
  - Demo records are labeled `demo` and must not be represented as official live Bangladesh Railway schedules or fares.
  - Bookings without verified fares remain `fareStatus: 'UNAVAILABLE'` (`totalAmount: null`), and payment initiation is intentionally blocked.
  - Public ticket verification displays the RailBook BD disclaimer noting it is not an official Bangladesh Railway verification.

## 2. Official Data Provenance Requirements
Every official station, train, route, schedule, and fare record imported into production must include:
- `sourceName`: Official authority or publication name
- `sourceReference`: Document reference, circular number, or authorized API URL
- `verificationDate`: ISO date when the record was verified
- `verifiedBy`: Admin/operator identifier
- `effectiveDate`: Schedule/fare effective date
- `dataStatus`: `'official_verified'` or `'demo'`

## 3. Safe Admin Import Workflow
Two admin-only endpoints are provided (`authenticate` + `authorizeAdmin`):
1. **`POST /api/v1/admin/import/preview`**:
   - Validates provenance metadata, station codes, train numbers, route references, and schedule references.
   - Detects intra-payload duplicates and collisions with existing DB records.
   - Returns `canApply`, `requiresOverwriteApproval`, `errors`, `duplicates`, and `summary`.
2. **`POST /api/v1/admin/import/apply`**:
   - Re-validates the payload; rejects with `400` on validation errors.
   - Rejects with `409` if existing station codes, train numbers, or route codes would be overwritten unless `allowOverwrite: true` is explicitly supplied.
   - Records an `AuditLog` entry (`targetEntity: 'RailwayDataImport'`) for every applied import.
