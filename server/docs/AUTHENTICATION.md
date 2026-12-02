# RailBook BD — Authentication Documentation (Better Auth)

এই ডকুমেন্টে RailBook BD-এর Better Auth ভিত্তিক কেন্দ্রীয় authentication architecture, Express 5 integration, Next.js client ব্যবহারবিধি, Admin provisioning, Email service এবং Local ও Production cookie কনফিগারেশন বিস্তারিতভাবে দেওয়া হলো।

---

## ১. Authentication Architecture

- **Central Auth Server:** Express 5 (`server/`) — সব authentication, session management, HTTP-only cookie, rate limiting এবং role-based authorization এখানেই পরিচালিত হয়।
- **Authentication Client:** Next.js 16 (`src/lib/auth-client.ts`) — শুধুমাত্র client হিসেবে Express API-এর সাথে `credentials: 'include'` দিয়ে যোগাযোগ করে।
- **Database:** Better Auth-এর official MongoDB adapter (`@better-auth/mongo-adapter`) native `MongoClient` ব্যবহার করে `user`, `session`, `account` এবং `verification` collections পরিচালনা করে।
- **No Custom JWT/bcrypt:** কোনো custom JWT বা custom bcrypt ব্যবহার করা হয়নি।

---

## ২. Authentication Endpoints

### Better Auth Built-in Endpoints (`/api/auth/*`)

| Endpoint | Method | বিবরণ |
| :--- | :--- | :--- |
| `/api/auth/sign-up/email` | `POST` | নতুন user রেজিস্ট্রেশন (সর্বদা `role: "user"`) |
| `/api/auth/sign-in/email` | `POST` | Email ও password দিয়ে লগইন ও HTTP-only cookie সেট |
| `/api/auth/sign-out` | `POST` | বর্তমান session বাতিল ও cookie ক্লিয়ার |
| `/api/auth/get-session` | `GET` | বর্তমান সক্রিয় session ও user তথ্য সংগ্রহ |
| `/api/auth/request-password-reset` | `POST` | Password reset ইমেইল রিকোয়েস্ট |
| `/api/auth/reset-password` | `POST` | Reset token দিয়ে নতুন password সেট |
| `/api/auth/verify-email` | `GET` | Email verification token যাচাই |
| `/api/auth/admin/*` | `GET`/`POST` | Better Auth Admin Plugin endpoints (শুধুমাত্র `admin` role-এর জন্য) |

### Protected Express API Endpoints (`/api/v1/auth/*`)

| Endpoint | Method | Middleware | বিবরণ |
| :--- | :--- | :--- | :--- |
| `/api/v1/auth/me` | `GET` | `authenticate` | বর্তমান authenticated user-এর প্রোফাইল |
| `/api/v1/auth/admin-check` | `GET` | `authenticate`, `authorizeAdmin` | Server-side admin role যাচাই |

---

## ৩. Registration, Login & Logout Flow

1. **Registration:** Frontend `signUp.email({ name, email, password, phone, preferredLanguage })` কল করলে Express backend `POST /api/auth/sign-up/email` হ্যান্ডেল করে। Public registration থেকে `role` সেট করা যায় না; Admin Plugin `defaultRole: "user"` প্রয়োগ করে।
2. **Login:** Frontend `signIn.email({ email, password })` কল করলে `POST /api/auth/sign-in/email` ভেরিফাই করে HTTP-only session cookie সেট করে।
3. **Session Retrieval:** Frontend `useSession()` বা `getSession()` ব্যবহার করে, আর Express routes `authenticate` middleware-এ `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })` ব্যবহার করে।
4. **Logout:** Frontend `signOut()` কল করলে `POST /api/auth/sign-out` session বাতিল করে এবং cookie মুছে ফেলে।

---

## ৪. Admin Authorization & Initial Admin Provisioning

- `authenticate` এবং `authorizeAdmin` middleware (`server/src/middlewares/auth.middleware.ts`) সবসময় server-side Better Auth session থেকে `user.role` যাচাই করে—কখনো client request body বা header থেকে role বিশ্বাস করে না।
- **Initial Admin Provisioning (`server/src/scripts/provision-admin.ts`):**
  - কোনো hardcoded credentials নেই।
  - MongoDB সংযোগের পর নিচের কমান্ড দিয়ে trusted server-side admin তৈরি করা যায়:
    ```bash
    cd server
    ADMIN_NAME="RailBook Admin" ADMIN_EMAIL="admin@railbook-bd.com" ADMIN_PASSWORD="your-strong-12+-char-password" npx tsx src/scripts/provision-admin.ts
    ```
  - Duplicate provisioning হলে নিরাপদে skip করে।
  - Existing non-admin user-কে promote করতে চাইলে identity যাচাই করে `ADMIN_PROMOTE_EXISTING=true` সেট করতে হয়।

---

## ৫. Frontend Integration (`src/lib/auth-client.ts`)

```ts
import { signUp, signIn, signOut, useSession, getSession } from '@/lib/auth-client';
```

Frontend `.env.local` ফাইলে backend URL সেট করুন:

```env
NEXT_PUBLIC_SERVER_BASE_URL=http://localhost:5000
```

---

## ৬. Environment Variables

### Backend (`server/.env`)
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
MONGODB_URI=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:5000
LOG_LEVEL=dev
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=noreply@railbook-bd.local
```

### Frontend (`.env.local`)
```env
NEXT_PUBLIC_SERVER_BASE_URL=http://localhost:5000
```

---

## ৭. Cookie Configuration (Local vs Production)

- **Local Development (`NODE_ENV=development`):**
  - `CLIENT_URL=http://localhost:3000`, `BETTER_AUTH_URL=http://localhost:5000`
  - Cookie attributes: `httpOnly: true`, `sameSite: "lax"`, `secure: false`
- **Production (`NODE_ENV=production`):**
  - `CLIENT_URL=https://railbook-bd.com`, `BETTER_AUTH_URL=https://api.railbook-bd.com`
  - Cookie attributes: `httpOnly: true`, `sameSite: "none"`, `secure: true`
  - `BETTER_AUTH_SECRET` অবশ্যই ৩২+ ক্যারেক্টারের high-entropy random string হতে হবে।

---

## ৮. Email Provider Configuration

`server/src/services/email.service.ts` email verification ও password reset-এর জন্য abstraction প্রদান করে। `SMTP_HOST`, `SMTP_USER` এবং `SMTP_PASS` কনফিগার করা না থাকলে ইমেইল পাঠানো skip করে এবং `{ delivered: false, reason: 'SMTP_NOT_CONFIGURED' }` রিটার্ন করে। কোনো reset token বা secret production log-এ প্রিন্ট করা হয় না।
