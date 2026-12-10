# WatchPay — Page Structure & Navigation Map

## 1. Public / Unauthenticated Routes
| Reference URL | Rebuild Route | Title | Purpose |
| :--- | :--- | :--- | :--- |
| `/login.php` | `/login` | `Login - WatchPay` | Mobile + Password sign-in, links to Forgot Password & Register, pre-login support chat widget |
| `/register.php` | `/register` | `Register - WatchPay` | Account creation with Name, Mobile, Password, Referral Code (`?ref=`), OTP verification |
| `/forgot_password.php` | `/forgot-password` | `Forgot Password - WatchPay` | Mobile OTP password reset flow |
| `/logout.php` | `/api/auth/logout` | — | Clears session cookie and redirects to `/login` |

## 2. Authenticated Application Shell (`/user/*`)
- **Top Header (`64px` desktop, `60px` mobile):**
  - Left: `W WatchPay` logo → `/user`
  - Center (desktop only): Live clock (`hh:mm am/pm`)
  - Right: Notifications bell with unread badge → `/user?page=notifications` + Profile pill (avatar + name) → `/user?page=profile`
- **Desktop Left Sidebar (`240px` at `>1024px`, `200px` at `769px–1024px`, hidden at `≤768px`):**
  1. `Dashboard` → `/user`
  2. `My Accounts` → `/user?page=accounts`
  3. `Add Account` → `/user?page=add-account`
  4. `Withdraw` → `/user?page=withdraw`
  5. `Refer & Earn` → `/user?page=referral`
  6. `Customer Support` → `/user?page=support`
  7. `Profile` → `/user?page=profile`
  8. `Logout` → `/logout`
- **Mobile Bottom Navigation (`≤768px`):**
  1. `Home` → `/user`
  2. `My Accounts` → `/user?page=accounts`
  3. Center elevated `+` FAB → `/user?page=add-account`
  4. `Withdraw` → `/user?page=withdraw`
  5. `Profile` → `/user?page=profile`
- **Floating Support Button (all authenticated pages):**
  - Fixed bottom-right circular icon → `/user?page=support`

## 3. Authenticated Subpages
| Reference Query | Rebuild Route | Title | Key Sections |
| :--- | :--- | :--- | :--- |
| `/user/` | `/user` | `Dashboard - WatchPay` | Poster Modal, Notice Marquee, Greeting/UID Card, Balance & Run/Stop Card, 4 KPI Cards, Referral Banner, Latest Transactions |
| `?page=accounts` | `/user/accounts` | `My Accounts - WatchPay` | Linked Account Cards, Run/Stop toggle, Account Info Modal, Security Deposit link |
| `?page=activate-account&account_id=X` | `/user/activate-account` | `Activate Account - WatchPay` | Account summary, Security Deposit (`₹2,000.00`), Payment CTA |
| `?page=add-account` | `/user/add-account` | `Add Account - WatchPay` | 4-step wizard (Type → Details [Bank/UPI] → Submit → Done) |
| `?page=withdraw` | `/user/withdraw` | `Withdraw - WatchPay` | Available Balance Card, Custom Account Dropdown, Amount Input, Withdrawal History |
| `?page=referral` | `/user/referral` | `Refer & Earn - WatchPay` | Hero Banner, 3 KPI Cards, Share & Earn Card, 3-Step Explainer, Referred Users Table |
| `?page=transactions` | `/user/transactions` | `Transactions - WatchPay` | Full Credit/Debit Transaction List |
| `?page=today-volume-pay` | `/user/debit-history` | `Debit History - WatchPay` | Today's Volume & Total Debited Card, Account Info Card, Auto Pay Debit List |
| `?page=notifications` | `/user/notifications` | `Notifications - WatchPay` | Live Updates Badge, Device Push Alerts Card, Recent Activity Feed |
| `?page=support` | `/user/support` | `Customer Support - WatchPay` | Support Hero Banner, 4 Support Channel Cards |
| `?page=online-support` | `/user/online-support` | `Online Customer Support - WatchPay` | Hero, 3 Ticket Cards, FAQ Accordion, Sub-views (`create`, `active`, `history`) |
| `?page=profile` | `/user/profile` | `Profile - WatchPay` | Profile Card, Balance Card, 7 Action Rows + 4 Modals (Edit Profile, Change Password, Bonus Code, Tutorial Videos) |
