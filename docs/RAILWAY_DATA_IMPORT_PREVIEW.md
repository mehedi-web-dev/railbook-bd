# RailBook BD — Railway Data Import Preview & Safeguards

**Template Dataset:** `server/data/verified-import-template.v1.json` (version `1.0.0`, `dataStatus: "demo"`, `allowOverwrite: false`).

---

## 1. Import Pipeline Architecture (`server/src/modules/admin/admin.import.ts`)
- **Preview Endpoint:** `POST /api/v1/admin/import/preview` (Admin only)
- **Apply Endpoint:** `POST /api/v1/admin/import/apply` (Admin only)
- **Provenance Metadata Required:** `sourceName`, `sourceReference`, `verificationDate`, `verifiedBy`, `effectiveDate`, `dataStatus`.

## 2. Validation & Conflict Safeguards (Verified in `server/tests/data.import.test.ts`)
1. **Intra-payload & DB Duplicate Detection:** Flags duplicate station codes, train numbers, and route codes.
2. **Overwrite Protection:** Sets `requiresOverwriteApproval: true` and blocks `apply()` with HTTP `409` unless `allowOverwrite: true` is explicitly provided.
3. **Referential Integrity:** Rejects routes with identical origin/destination or unknown station codes, and rejects schedules referencing unknown `trainNumber`, `routeCode`, or station codes.
4. **Audit Logging:** Every `apply()` writes an `AuditLog` entry (`targetEntity: 'RailwayDataImport'`).
5. **No Automatic Overwrite:** Existing database records were **not** modified during Phase 18.
