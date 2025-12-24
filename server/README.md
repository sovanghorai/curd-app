User Authentication (Email + Phone OTP) — Express + MongoDB

Quick setup

1. Copy `.env.example` to `.env` and set values (MongoDB URI, `JWT_SECRET`).
2. Install dependencies:

```bash
cd server
npm install
```

3. Run in dev:

```bash
npm run dev
```

API Overview (prefix: `/api/auth`)

- POST `/register` — body: `{ email, phone, password }` -> sends OTP to phone and returns 200.
- POST `/verify-register` — body: `{ phone, otp }` -> verifies OTP, marks account verified, returns `{ token }`.
- POST `/login` — body: `{ email, password }` -> returns `{ token }` on success.
- POST `/send-login-otp` — body: `{ phone }` -> sends OTP for login.
- POST `/verify-login-otp` — body: `{ phone, otp }` -> verifies OTP and returns `{ token }`.

Notes

- The `server/utils/dltService.js` currently logs the SMS to console; replace `sendSMS` with your DLT/SMS provider integration.
- For production, consider hashing OTPs, rate-limiting, and stricter validation.
