# RailBook BD — RailBook AI Assistant (Google Gemini)

## 1. Google AI Studio API Key Creation
1. Sign in to **Google AI Studio** (`https://aistudio.google.com/`).
2. Click **Create API key** and copy the generated key.
3. Keep the key strictly on the Express backend (`server/.env` locally, or Render Environment Variables in production).
4. **Never** create `NEXT_PUBLIC_GEMINI_API_KEY` or commit `GEMINI_API_KEY` to Git.

---

## 2. Required Backend Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes (for AI responses) | — | Google AI Studio Gemini API key. |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Supported Gemini model with function calling. |
| `GEMINI_TIMEOUT_MS` | No | `20000` | Upstream Gemini request timeout in ms (`1000..60000`). |
| `GEMINI_MAX_OUTPUT_TOKENS` | No | `1024` | Output token cap per response (`128..4096`). |

---

## 3. Local Development Setup
1. Ensure Node.js `>=22.0.0` is installed (`@google/genai` requires Node 22+).
2. Add `GEMINI_API_KEY=your_gemini_api_key` and `GEMINI_MODEL=gemini-3.5-flash-lite` to `server/.env`.
3. Start the backend (`cd server && npm run dev`) and frontend (`npm run dev`).

---

## 4. Render Environment Configuration
- Add `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite` in **Render Dashboard → Environment**.
- `server/package.json` specifies `"engines": { "node": ">=22.0.0" }`.
- Do **not** add any Gemini key to Vercel frontend environment variables.

---

## 5. API Endpoint
`POST /api/v1/ai/chat`

Request body (validated with Zod):
```json
{
  "message": "ঢাকা থেকে চট্টগ্রামের ট্রেন খুঁজে দিন।",
  "history": [
    { "role": "user", "text": "Hi" },
    { "role": "model", "text": "Hello! How can I help?" }
  ],
  "language": "bn"
}
```
- `message`: 1–1000 chars.
- `history`: max 12 messages; only `user` and `model` roles are permitted.

---

## 6. Function Calling Architecture (Read-Only)
All tools execute through validated backend services (Gemini never runs raw DB queries):
1. `search_trains`: Resolves active stations and calls `searchService.searchTrains`.
2. `get_station_information`: Calls `stationService.list` (active stations only).
3. `get_train_information`: Calls `trainService.list` (active trains only).
4. `get_booking_status`: Requires authenticated Better Auth session; queries `bookingService.listMyBookings(req.user.id)` only.
5. `get_my_tickets`: Requires authenticated Better Auth session; queries `ticketService.listMyTickets(req.user.id)` only.
6. `get_ticket_information`: Calls `ticketService.verifyTicketPublic` (zero PII, includes RailBook BD disclaimer).

---

## 7. Security, Rate Limits & Cost Controls
- **Rate Limiting:** 20 requests/minute per IP on `/api/v1/ai/chat` (in addition to the 300 req/min global `/api/v1` limiter).
- **Token & History Limits:** `maxOutputTokens` capped at `1024` by default; `history` capped at 12 turns (`2000` chars/turn).
- **Read-Only Guardrails:** AI cannot create bookings, hold seats, initiate payments, cancel bookings, or issue tickets.
- **No Secret/PII Logging:** Usage logs emit `{ event, model, toolsUsed, authenticated }` only.

---

## 8. Testing & Troubleshooting
- Automated tests mock `setGeminiClientForTest(...)` so `npm test` runs offline without a real `GEMINI_API_KEY`.
- **503 (`GEMINI_API_KEY is not configured`):** Add `GEMINI_API_KEY` to `server/.env` or Render Environment Variables.
- **429 (Quota/Rate limit):** Wait 60s or verify Google AI Studio quota.
- **504 (Timeout):** Increase `GEMINI_TIMEOUT_MS` up to `60000` if needed.
