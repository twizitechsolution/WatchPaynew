# WatchPay — Implementation Plan

## Phase A: Project Scaffolding & Database
1. Initialize Next.js 15 (App Router, TypeScript, Tailwind CSS, ESLint) in `c:\Users\beher\Desktop\Project\whtchpay`.
2. Install dependencies: `prisma`, `@prisma/client`, `bcryptjs`, `@types/bcryptjs`, `zod`, `lucide-react`, `recharts`, and `@playwright/test` for verification.
3. Configure `.env` and `.env.example` (`DATABASE_URL`, `SESSION_SECRET`).
4. Write `prisma/schema.prisma`, run migrations, and create `prisma/seed.ts` with realistic demo data matching the verified WatchPay reference state (User `Abhinav Meena`, mobile `9008110631`, password `12345678`, UID `KDQWP`, balance `₹33,565.00`, 3 linked accounts, withdrawal history, transactions, notifications, referrals).

## Phase B: Backend API & Authentication
1. Implement `src/lib/auth.ts` (HMAC-signed HTTP-only session cookie + DB session lookup, `bcryptjs` password verification, `getCurrentUser()`).
2. Implement `src/middleware.ts` to guard `/user/*` and redirect authenticated users away from `/login` & `/register`.
3. Implement all API route handlers with Zod validation:
   - `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/forgot-password`, `POST /api/auth/logout`, `GET /api/auth/me`
   - `GET /api/dashboard` (KPIs, recent transactions, analytics series)
   - `GET/POST /api/accounts`, `GET /api/accounts/[id]`, `POST /api/accounts/[id]/toggle`, `POST /api/accounts/[id]/activate`
   - `GET/POST /api/withdrawals`
   - `GET /api/transactions` (with type & search filters)
   - `GET /api/referrals`
   - `GET/POST /api/notifications` (list, mark-read, push toggle)
   - `GET/POST /api/support/tickets`, `POST /api/support/tickets/[id]/reply`
   - `PATCH /api/profile`, `POST /api/profile/password`, `POST /api/profile/bonus-code`

## Phase C: UI/UX & All Pages (Exact Design Replication)
1. Implement `globals.css` with exact WatchPay CSS variables (`#0F172A`, `#1E293B`, `#334155`, `#3B82F6`, `#00D9FF`, `#10B981`, `#F59E0B`, `#EF4444`) and glassmorphic/neon-border utilities.
2. Build Auth pages (`/login`, `/register`, `/forgot-password`) including the pre-login 3-step Support Chat Launcher.
3. Build Authenticated Shell (`/user/layout.tsx`) with `64px` Top Header (live clock, notification bell with badge, profile pill), `240px` Left Sidebar (`200px` tablet), `≤768px` Mobile Bottom Nav with elevated `+` FAB, and Floating Support Button.
4. Build all 12 authenticated pages and their interactive modals:
   - Dashboard (Poster modal, Notice marquee, Greeting/UID copy, Balance mask toggle, Run/Stop Account, 4 KPI cards, Recharts analytics summary, Referral banner, Latest Transactions)
   - My Accounts + Account Info Modal + Run/Stop Toggle
   - Activate Account (Security Deposit sandbox flow)
   - Add Account (4-step Bank & UPI wizard + UPI App selector modal)
   - Withdraw (Custom account selector + validation + history)
   - Refer & Earn (KPIs, Copy/Share, 3-step guide, Referred Users table)
   - Transactions & Debit History
   - Notifications (Push toggle + live feed)
   - Customer Support & Online Support (FAQ accordion + Create/Active/History tickets)
   - Profile (Edit Profile, Change Password, Bonus Code, Tutorial Videos modals, Logout)

## Phase D: Testing & Verification
1. Run `npm run build` and verify zero TypeScript/build errors.
2. Run Playwright end-to-end tests covering Login, Logout, Dashboard interactions, Add Account wizard, Account Info & Toggle, Withdraw validation & submission, Support ticket creation, Profile modals, and responsive Desktop/Mobile viewports.
3. Document test results and final deliverables.
