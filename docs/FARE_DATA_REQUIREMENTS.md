# RailBook BD — Official Fare Data Requirements

Every fare record intended for `VERIFIED` status must satisfy:
1. **Route & Class:** Valid `originStation` != `destinationStation`, valid `coachClass` (`AC_B`, `AC_S`, `Snigdha`, `F_Berth`, `F_Seat`, `F_Chair`, `S_Chair`, `Shovon`, `Shulov`), optional `train` or `trainType`.
2. **Monetary Integrity:** `baseFare > 0`, `vat >= 0`, `serviceCharge >= 0`, `totalFare` computed server-side (`baseFare + vat + serviceCharge`), `currency: 'BDT'`.
3. **Effective Dates:** `effectiveFrom` required; if `effectiveUntil` is set, `effectiveUntil > effectiveFrom`.
4. **Authoritative Source Evidence:** `sourceDocumentTitle`, valid `sourceUrl` (official `railway.gov.bd` publication), `retrievedDate`, optional `sourcePublicationDate`, and `dataSource: 'official_verified'`.
