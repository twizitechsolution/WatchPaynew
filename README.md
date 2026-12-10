# WatchPay — Full-Stack Application Rebuild

An independently developed, full-stack web application modeled on the documented workflows, navigation structure, and UI/UX design system of WatchPay.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend:** Next.js API Route Handlers + Zod Validation + Middleware Auth Guard
- **Database:** Prisma ORM + SQLite (`prisma/dev.db` for zero-config local execution; PostgreSQL-ready)
- **Authentication:** `bcryptjs` password hashing + HMAC-SHA256 signed HTTP-only session cookies
- **Testing:** Playwright E2E (`tests/e2e.spec.ts`)

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   Copy `.env.example` to `.env` (already pre-configured for local SQLite).
3. **Initialize & seed the database:**
   ```bash
   npx prisma generate
   npx prisma db push
   npx tsx prisma/seed.ts
   ```
4. **Start development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Demo Credentials
- **Mobile:** `9008110631`
- **Password:** `12345678`
- **Bonus Code (Profile):** `WELCOME50` (`₹500` discount on sandbox activation)
- **Demo OTP (Register / Forgot Password):** `123456`

## Production Build & Startup
```bash
npm run build
npm run start
```

## Automated Testing
```bash
npm run test:e2e
```

## Documentation
All reverse engineering and architecture documents are located in [`docs/`](docs/):
- `REVERSE_ENGINEERING_REPORT.md`
- `FEATURES_LIST.md`
- `PAGE_STRUCTURE.md`
- `USER_WORKFLOW.md`
- `UI_DESIGN_SYSTEM.md`
- `TECH_STACK_ANALYSIS.md`
- `DATABASE_SCHEMA.md`
- `IMPLEMENTATION_PLAN.md`
- `API_DOCUMENTATION.md`
