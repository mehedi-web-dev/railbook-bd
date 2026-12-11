# RailBook BD — Security Remediation Report

| Finding ID | Severity | Component | Remediation Applied | Verification |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-21-01** | **MEDIUM** | `email.templates.ts`, `email.service.ts` | Escaped all dynamic fields (`escapeHtml`) before HTML interpolation. | Verified by `server/tests/security.hardening.test.ts` test #10. |
| **SEC-21-02** | **LOW** | `email.service.ts` | Removed `input.to` email PII from `console.warn` when SMTP is unconfigured. | Inspected `email.service.ts`; `npm run lint` & `npm test` pass. |
| **SEC-21-03** | **INFO** | `package.json` (`vitest`) | Documented dev-only advisories; avoided risky breaking major upgrade. | Backend `npm audit --omit=dev` reports 0 vulnerabilities. |
