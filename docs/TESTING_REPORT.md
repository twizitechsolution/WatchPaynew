# WatchPay — Testing Report

## 1. Production Build Verification
- **Command:** `npm.cmd run build`
- **Result:** Passed (`Compiled successfully`, `Generating static pages (33/33)`, 0 TypeScript/build errors).

## 2. Playwright E2E Test Suite
- **Command:** `npm.cmd run test:e2e` (against `next start -p 3005` with fresh seeded SQLite DB)
- **Result:** **5 / 5 passed (14.3s)**, **0 browser console errors**.

### Verified Test Cases (`tests/e2e.spec.ts`)
1. **Auth Middleware Guard:** Unauthenticated `/user` redirects to `/login`.
2. **Invalid Login Handling:** Wrong password displays `"Invalid mobile number or password"`.
3. **Full Authenticated User Journey:** Login, Information Poster modal, Dashboard Run/Stop toggle, My Accounts + Account Info modal, 4-step Add Account UPI wizard, Withdraw flow, Referral, Transactions, Debit History, Notifications, Support Ticket creation, Profile, and Logout.
4. **Mobile Responsive Layout (`375x812`):** Verifies mobile bottom navigation bar visibility.
5. **Live Order Engine & Bank/UPI Popups:** Toggles `Run Account` ON, verifies automatic `.sms-toast` / `.paytm-toast` notification popup appears, confirms Available Balance & Today's Commission increase, confirms `Just now` transaction appears in Latest Transactions, and toggles `Stop Account` OFF.
