# RailBook BD — Authentication API Documentation (Better Auth)

এই ডকুমেন্টে RailBook BD-এর কেন্দ্রীয় Better Auth সিস্টেম, Express API endpoints, Next.js client ব্যবহারবিধি এবং Local ও Production ডোমেইনে Cookie কনফিগারেশন ব্যাখ্যা করা হয়েছে।

## ১. Base URL & Architecture

- **Auth Server:** Express 5 (`server/`)
- **Auth Base Path:** `/api/auth`
- **Client:** Next.js 16 (`src/lib/auth-client.ts`) — কোনো আলাদা Better Auth server বা JWT system নেই।

## ২. Better Auth Endpoints (`/api/auth/*`)

| Endpoint | Method | বিবরণ |
| :--- | :--- | :--- |
| `/api/auth/sign-up/email` | `POST` | Email ও password দিয়ে নতুন `user` রেজিস্ট্রেশন (সর্বদা `role: "user"`) |
| `/api/auth/sign-in/email` | `POST` | Email ও password দিয়ে লগইন ও HTTP-only session cookie সেট |
| `/api/auth/sign-out` | `POST` | বর্তমান session বাতিল ও cookie ক্লিয়ার |
| `/api/auth/get-session` | `GET` | বর্তমান সক্রিয় session ও user তথ্য সংগ্রহ |
| `/api/auth/request-password-reset` | `POST` | Password reset ইমেইল রিকোয়েস্ট |
| `/api/auth/reset-password` | `POST` | Reset token দিয়ে নতুন password সেট |
| `/api/auth/verify-email` | `GET` | ইমেইল ভেরিফিকেশন টোকেন যাচাই |
| `/api/auth/admin/*` | `GET`/`POST` | Admin Plugin endpoints (শুধুমাত্র `admin` role-এর জন্য) |

## ৩. Protected Express API Endpoints (`/api/v1/auth/*`)

| Endpoint | Method | Middleware | বিবরণ |
| :--- | :--- | :--- | :--- |
| `/api/v1/auth/me` | `GET` | `authenticate` | লগইন করা ইউজারের প্রোফাইল |
| `/api/v1/auth/admin-check` | `GET` | `authenticate`, `authorizeAdmin` | Admin role যাচাই |

## ৪. Frontend Integration (`src/lib/auth-client.ts`)

```ts
import { signUp, signIn, signOut, useSession, getSession } from '@/lib/auth-client';
```

Frontend-এ `.env.local` ফাইলে নিচের ভেরিয়েবলটি সেট করুন:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

সব রিকোয়েস্টে `credentials: 'include'` সক্রিয় রয়েছে, যাতে HTTP-only session cookie স্বয়ংক্রিয়ভাবে Express backend-এ যায়।

## ৫. Cookie Configuration (Local vs Production)

### Local Development (`NODE_ENV=development`)
- `CLIENT_URL=http://localhost:3000`
- `BETTER_AUTH_URL=http://localhost:5000`
- Cookie attributes: `httpOnly: true`, `sameSite: "lax"`, `secure: false` (HTTP localhost-এর জন্য)।

### Production (`NODE_ENV=production`)
- `CLIENT_URL=https://railbook-bd.com` (কখনো `*` ব্যবহার করা যাবে না)
- `BETTER_AUTH_URL=https://api.railbook-bd.com`
- Cookie attributes: `httpOnly: true`, `sameSite: "none"`, `secure: true` (HTTPS cross-origin cookie-র জন্য)।
- **গুরুত্বপূর্ণ:** `BETTER_AUTH_SECRET` অবশ্যই কমপক্ষে ৩২ ক্যারেক্টারের cryptographically random string হতে হবে।
