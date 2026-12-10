# WatchPay — User Workflows

## 1. Authentication Workflow
1. User opens `/login`.
2. Enters 10-digit mobile number and password (optional eye icon toggles password visibility).
3. Submits form → `POST /api/auth/login` validates credentials against hashed password in PostgreSQL.
4. On success: sets HTTP-only signed session cookie and redirects to `/user`.
5. On `/user` initial load: Information Poster modal displays slides; user clicks `Confirm & Next` / `Confirm` to dismiss.

## 2. Registration & Forgot Password Workflows
- **Register:** User enters Name, 10-digit Mobile, Password (≥6 chars), optional Referral Code (`?ref=`). Submits → simulated/verified OTP step → creates user with unique `UID` (`KDQWP`-style 5-char code), initial balance `₹0.00`, and links referrer if valid.
- **Forgot Password:** User enters registered 10-digit Mobile → OTP verification step → sets new password.

## 3. Linked Account & Activation Workflow
1. User navigates to **Add Account** (`/user/add-account`).
2. **Step 1:** Selects `Savings Account`, `Current Account`, `Corporate Account`, or `UPI ID`.
3. **Step 2:**
   - For Bank accounts: fills Holder Name, Bank Name, Account Number, Confirm Account Number (must match), IFSC Code, optional Branch, 10-digit Mobile, optional UPI ID, 4–6 digit Account PIN.
   - For UPI ID: selects UPI App (`Google Pay`, `PhonePe`, `Paytm`, `Amazon Pay`, `CRED`, `Other`), enters UPI ID (`name@upi`), 10-digit Mobile, 4–6 digit PIN.
4. **Step 3 & 4:** Submits → `POST /api/accounts` creates account with `status: PENDING_ACTIVATION` → displays Done confirmation with link to `My Accounts` or `Activate Account`.
5. **Activation:** User clicks `Security Deposit` on a `Pending Activation` account → navigates to `/user/activate-account?account_id=<id>` → completes sandbox security deposit (`₹2,000.00`, discounted if bonus code applied) → account transitions to `INACTIVE` (ready to run).
6. **Run / Stop Account:** On Dashboard or My Accounts, user clicks `Run Account` / `Stop Account` → `POST /api/accounts/[id]/toggle` toggles `ACTIVE` ↔ `STOPPED` and updates UI status indicator immediately.

## 4. Withdrawal Workflow
1. User navigates to **Withdraw** (`/user/withdraw`).
2. Opens custom account selector; pending-activation accounts are visible but disabled.
3. Selects an approved bank/UPI account and enters amount (`>= ₹200.00` and `<= availableBalance`).
4. Submits → `POST /api/withdrawals` validates balance & account ownership in a database transaction, deducts `availableBalance`, increments `totalWithdraw`, creates `Withdrawal` + `Transaction` (`WITHDRAWAL`) records, and prepends to Withdrawal History.

## 5. Referral Workflow
1. User opens **Refer & Earn** (`/user/referral`).
2. Copies Referral Code (`KDQWP`) or Referral Link (`/register?ref=KDQWP`), or shares via WhatsApp.
3. When a new user registers with `?ref=KDQWP`, a `Referral` record is created (`PENDING_ACTIVATION`), and when activated, transitions to `ACTIVATED` and credits 20% referral commission.

## 6. Online Customer Support Ticket Workflow
1. User opens **Customer Support** → **Online Customer Support** (`/user/online-support`).
2. Can expand FAQ accordions or switch between `Create New Ticket`, `My Active Tickets`, and `Ticket History`.
3. In `Create New Ticket`: selects Category, optional UID/Transaction ID, enters Subject & Description, optionally attaches an image (JPG/PNG/WEBP ≤ 5 MB), and submits → `POST /api/support/tickets`.
4. Ticket appears under `My Active Tickets` with status `OPEN` and can be viewed/resolved.

## 7. Profile & Settings Workflow
1. User opens **Profile** (`/user/profile`).
2. **Edit Profile:** Updates Name (Mobile is read-only) → `PATCH /api/profile`.
3. **Change Password:** Enters Current, New, and Confirm Password → `POST /api/profile/password`.
4. **Bonus Code:** Enters code (e.g., `WELCOME50`) → `POST /api/profile/bonus-code` validates and stores active discount on activation fee.
5. **Logout:** Clicks `Logout` → `POST /api/auth/logout` clears session and redirects to `/login`.
