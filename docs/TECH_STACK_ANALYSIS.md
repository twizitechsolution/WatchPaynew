# WatchPay — Technical Architecture & Stack Analysis

## 1. Observed Reference Stack (Confirmed via REA)
- **Hosting / CDN:** Hostinger CDN (`x-hcdn-cache-status`, `x-hcdn-request-id`, `panel`, `platform` response headers).
- **Backend:** PHP (`x-powered-by`, `.php` endpoints: `login.php`, `register.php`, `forgot_password.php`, `logout.php`, `/api/get_broadcasts.php`, `/api/popup-control.php`, `/api/push_config.php`, `/api/credit-engine.php`, `/api/withdrawal-alert.php`, `/api/get-account.php`, `/api/auto_activity.php`).
- **Frontend:** Server-rendered PHP HTML + custom CSS (`style.css?v=25`, `paytm-popup.css?v=6`) + vanilla JS (`app.js?v=20261117-withdrawal-exact-1`) implementing `?ajax=1` partial navigation caching, CSRF meta-token injection, audio preloading (`paytm-notification.mp3`, `truecaller-notification.mp3`), and Web Push subscription polling.
- **Session & Security:** Cookie-based PHP session (`credentials: 'same-origin'`), CSRF token (`<meta name="csrf-token">` + hidden form inputs), `Content-Security-Policy` header.
- **Analytics:** Google Tag Manager / Google Ads (`AW-18526231325`).

## 2. Recommended Modern Rebuild Stack
Following the Phase 4 specification, we will build the independent application using:
- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS + Lucide Icons.
- **Backend:** Next.js Route Handlers (`app/api/...`) with Zod schema validation.
- **Database:** PostgreSQL + Prisma ORM (with SQLite/Postgres compatibility or local PostgreSQL; let's check local PostgreSQL availability during setup, or use PostgreSQL with Prisma!).
- **Authentication:** Custom HTTP-only HMAC-signed / database-backed session cookies + `bcryptjs` password hashing + middleware route protection.
- **Charts & Testing:** Recharts (for dashboard/analytics) + Playwright (for end-to-end verification).

## 3. Architecture Overview
- `src/app/(auth)/` — `/login`, `/register`, `/forgot-password` (public, redirects to `/user` if authenticated).
- `src/app/user/` — Authenticated shell (`Header`, `Sidebar`, `BottomNav`, `FloatingSupport`, `PosterModal`, `ToastProvider`) + all 12 subpages.
- `src/app/api/` — RESTful JSON endpoints for auth, dashboard stats, linked accounts CRUD/toggle/activate, withdrawals, transactions, referrals, notifications, support tickets, and profile/settings.
- `src/lib/` — Prisma client, session/auth helpers, Zod validators, formatting utilities (`₹` currency, masked numbers, relative time).
