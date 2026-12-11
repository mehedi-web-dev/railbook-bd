# RailBook BD — UI/UX Audit Report

**Scope:** Homepage (`/`), Search (`/search`), Book (`/book`), Auth (`/login`, `/register`, `/forgot-password`), Dashboard (`/dashboard`), Ticket Verification (`/ticket/verify/[ticketReference]`), Admin (`/admin/*`), and `RailBookAiWidget`.

---

## 1. Design System & Branding Consistency
- **Palette:** Preserves `#087443` (Primary Green), `#064E32` (Dark Green), `#E9F6EF` (Light Green), and `#FFFFFF` (White).
- **Typography:** Uses `Plus Jakarta Sans` (`--font-jakarta`) and `Noto Sans Bengali` (`--font-bengali`) across English and Bangla views.
- **Bilingual Toggle:** Navbar EN / বাংলা toggle updates navigation, search form, auth pages, dashboard, tickets, admin, and RailBook AI chat widget.

## 2. Usability, Accessibility & Error States
- **Forms:** Zod/client-side validation on Login, Register, Search, Booking, and AI Chat; submit buttons disable while pending.
- **AI Chat Widget:** Accessible `aria-label`, `aria-expanded`, `Enter` to send, `Shift+Enter` for newline, `Escape` to close, auto-scroll, Clear Chat, and Retry on error.
- **Public Ticket Verification:** Clearly separates `Valid`, `Cancelled`, `Refunded`, `Invalid`, and `Unavailable` states, hides PII, and displays the RailBook BD disclaimer.
- **Responsive Layout:** Desktop (`1280x800`), Tablet (`768x1024`), and Mobile (`390x844`) verified via Playwright overflow checks (`scrollWidth <= clientWidth + 2`).
