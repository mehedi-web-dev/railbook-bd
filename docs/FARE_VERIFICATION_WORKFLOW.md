# RailBook BD — Fare Verification Workflow

## 1. State Machine
- `DRAFT`: Initial state for all newly created or imported fares. Editable.
- `PENDING_REVIEW`: Submitted with mandatory source evidence (`sourceDocumentTitle`, `sourceUrl`, `retrievedDate`).
- `VERIFIED`: Approved by a **second administrator** (`reviewedBy !== submittedBy`), `dataSource === 'official_verified'`, and `effectiveUntil` not expired.
- `REJECTED`: Rejected during review with a mandatory `rejectionReason`; can be edited and resubmitted.
- `EXPIRED`: Marked expired or past `effectiveUntil`; excluded from new bookings and blocked during payment initiation.

## 2. Versioning & Audit Trail
- Verified fares cannot be mutated in place; admins use **New Version** (`POST /api/v1/admin/fares/:id/new-version`) to clone into `v(N+1)` `DRAFT`.
- Every create, update, submit, approve, reject, and expire action appends to `Fare.history` and records an `AuditLog` entry (`targetEntity: 'Fare'`).
- Bookings store an immutable `fareBreakdown` snapshot (`fareId`, `fareVersion`, `sourceDocumentTitle`, `sourceUrl`, `verifiedAt`, `effectiveUntil`) so existing bookings do not silently change.
