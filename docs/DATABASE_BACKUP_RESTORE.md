# RailBook BD — Database Backup & Restore Procedure

## 1. Backup Policy (MongoDB Atlas)
- **Frequency:** Continuous Cloud Backup or automated snapshots every **6 hours** (plus daily/weekly retention).
- **Retention:**
  - Hourly/6-hour snapshots: 7 days
  - Daily snapshots: 30 days
  - Weekly/Monthly snapshots: 90 days (for financial/audit compliance)
- **Point-in-Time Recovery (PITR):** Enable oplog-based PITR on the production replica set.

## 2. Production Access Restrictions
- Never commit `MONGODB_URI` or database credentials to Git.
- Restrict MongoDB Atlas Network Access to production backend static egress IPs / VPC peering only (never `0.0.0.0/0` in production).
- Use least-privilege DB roles (`readWrite` on the application database only; separate read-only/admin credentials for break-glass ops).

## 3. Restore Steps
1. **Pause writes / enable maintenance mode** on the backend service if performing a full database restore.
2. In **MongoDB Atlas → Backup → Snapshots**, select the target snapshot or PITR timestamp.
3. Restore to a **staging/recovery cluster first** (recommended) or directly to the target cluster using Atlas automated restore.
4. If restoring via `mongorestore` from an encrypted archive:
   ```bash
   mongorestore --uri="<TARGET_MONGODB_URI>" --gzip --archive=railbook-backup.archive.gz --nsInclude="railbook_bd.*"
   ```
5. Ensure indexes are intact (`SeatReservation` partial unique index, `Ticket.booking` unique index, `NotificationOutbox.idempotencyKey` unique index).

## 4. Recovery Verification
- Run `GET /api/v1/health/ready` and confirm `database: "connected"` with HTTP `200`.
- Verify counts and recent records in `bookings`, `paymenttransactions`, `tickets`, and `auditlogs`.
- Perform a read-only smoke test on `/api/v1/search` and `/admin` before reopening public traffic.
