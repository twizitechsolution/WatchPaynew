# WatchPay — Complete Features List

## 1. Authentication & Security
- **Login (`login.php`):** Mobile number (`10` digits) + Password with show/hide toggle, CSRF token protection, and session cookie authentication.
- **Registration (`register.php`):** Name, 10-digit Mobile Number, Password (`minlength="6"`), optional Referral Code (`?ref=CODE`), OTP verification step (`send_registration_otp`).
- **Forgot Password (`forgot_password.php`):** Registered 10-digit Mobile Number + CSRF token + OTP reset flow (`send_otp`).
- **Logout (`logout.php`):** Destroys user session and redirects to login.
- **Auth Guard:** Unauthenticated `/user/*` requests redirect to login; authenticated visits to `login.php` / `register.php` / `forgot_password.php` redirect to `/user/`.

## 2. Dashboard (`/user/`)
- **Information Poster Carousel Modal:** Multi-slide security/announcement modal (`Confirm & Next` / `Confirm`) on dashboard load.
- **Scrolling Notice Marquee:** Configurable announcement banner (`12% Commission on every approved transaction...`).
- **Greeting & Identity Card:** Time-aware greeting, user full name, one-click copyable `UID` pill with toast feedback, and `ACCOUNT ACTIVE` status badge.
- **Balance & Account Control Card:**
  - Available Balance with eye toggle (masks/unmasks `₹33,565.00` ↔ `••••••`).
  - Today's delta chip (`+₹0.00 Today`).
  - `ACCOUNT STATUS` indicator (`STOPPED` / `ACTIVE`) with `Run Account` and `Stop Account` actions.
  - Summary chips for Total Commission and Total Withdraw.
- **4 KPI Stat Cards:** Today's Commission, Today's Volume (with `Debit History` quick link), Total Commission, Total Withdraw (with `Minimum Withdrawal 200` badge).
- **Refer & Earn Promo Banner:** Quick link to `?page=referral` displaying user's referral code.
- **Latest Transactions Widget:** 5 most recent transactions with `View All` link to `?page=transactions`.

## 3. Linked Accounts (`?page=accounts`, `?page=add-account`, `?page=activate-account`)
- **Account Cards List:** Displays Savings, Current, Corporate, and UPI accounts with status badges (`Pending Activation`, `Inactive`, `Active`), masked account numbers (`••••9164`), IFSC, and UPI ID.
- **Account Info Modal:** Fetches and displays full unmasked account details (`get-account.php`).
- **Run / Stop Account Toggle:** Calls `auto_activity.php` per account ID to start/stop automated collection.
- **4-Step Add Account Wizard (`?page=add-account`):**
  - Step 1: Select Type (`Savings Account`, `Current Account`, `Corporate Account`, `UPI ID`).
  - Step 2 (Bank): Account Holder Name, Bank Name, Account Number, Confirm Account Number, IFSC Code, Branch Name (optional), Registered Mobile, UPI ID (optional), 4–6 digit Account PIN.
  - Step 2 (UPI): UPI App selector modal (`Google Pay`, `PhonePe`, `Paytm`, `Amazon Pay`, `CRED`, `Other`), UPI ID, Registered Mobile, 4–6 digit Account PIN.
  - Step 3 & 4: Review/Submit and Confirmation.
- **Account Activation / Security Deposit (`?page=activate-account`):** Displays account summary and `₹2,000.00` security deposit payment flow (implemented in sandbox/simulated mode for local rebuild).

## 4. Withdrawals (`?page=withdraw`)
- **Available Balance & Minimum Payout Card:** Enforces `₹200.00` minimum and available balance maximum.
- **Custom Account Selector:** Lists approved bank/UPI accounts as selectable and disables pending-approval accounts.
- **Withdrawal Request Form:** Validates amount and target account, deducts balance, creates withdrawal & transaction records.
- **Withdrawal History:** Lists past withdrawals with status (`Completed`, `Pending`), masked account method, amount, and date.

## 5. Transactions & Debit History
- **Transactions (`?page=transactions`):** Full chronological list of Credits and Debits with direction indicators, timestamps, signed amounts, and type badges. (Enhanced in rebuild with search/filter support while preserving exact card layout.)
- **Debit History (`?page=today-volume-pay`):** Displays Today's Total Volume, Total Debited, linked account summary, and Auto Pay debit history.

## 6. Refer & Earn (`?page=referral`)
- **Referral KPIs:** Total Referrals, Activated count, Pending Activation count.
- **Share & Earn Panel:** Copyable Referral Code, copyable Referral Link (`/register?ref=CODE`), WhatsApp share, and Web Share API button.
- **How It Works:** 3-step visual guide (`20% Commission`).
- **Referred Users Table:** Lists referred users with avatar initial, name, masked phone, code, status, activation status, and date.

## 7. Notifications & Live Alerts (`?page=notifications`)
- **Device Push Alerts Card:** Web Push / browser notification permission & subscription toggle.
- **Recent Activity Feed:** Timestamped feed of commissions, credits, and auto-pay debits.
- **Background Polling & Audio/Toast Alerts:** Broadcasts, credit-engine notifications, and withdrawal alerts.

## 8. Customer Support (`?page=support`, `?page=online-support`)
- **Support Channel Hub (`?page=support`):** 4 channel cards (Telegram Support, Online Customer Support, Official Channel, Work Proof Channel).
- **Online Support Center (`?page=online-support`):**
  - 3 quick-action cards: Create New Ticket, My Active Tickets (count), Ticket History (count).
  - Expandable FAQ accordion (`Security Deposit`, etc.).
  - **Create Ticket (`view=create`):** Category, optional UID, optional Transaction ID, Subject, Description, Attachment upload (JPG/PNG/WEBP ≤ 5 MB).
  - **Active Tickets (`view=active`) & Ticket History (`view=history`):** Ticket list and detail/reply view.
- **Pre-login Support Chat Widget (`#wpChatLauncher`):** 3-step guided chat wizard on `login.php`.

## 9. Profile & Settings (`?page=profile`)
- **Profile Overview Card:** Avatar, Name, masked mobile (`+91 9008******`), copyable UID, Member Since date, `PREMIUM MEMBER` badge.
- **Balance Summary Card:** Available Balance, Commission, Withdraw.
- **Profile Actions & Modals:** Edit Profile (name + avatar), Change Password, Apply Bonus Code, How to Activate Account (tutorial videos), Download App, Telegram Support, Logout.
