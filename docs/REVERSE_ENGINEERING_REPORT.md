# WatchPay — Reverse Engineering Report

## 1. Investigation Scope & Methodology
- **Target Application:** `https://watchpay.live` (Login: `https://watchpay.live/login.php`)
- **Primary Methodology:** REA (Reverse Engineering Agent) via `capture_browser_scenario` and `export_evidence_bundle` (`ev_3c6792d79b50c642713df2ec1e33fc91c7f43db596f98ad28a2978128955d29a`, `ev_c70b82b552663b4decd87fdd9e03c2d4dc553ec30b08433dccdf21d1fb1258cd`, `ev_4eb76babc1601cd7a2ad2cd96c213c2740e2a3fcab5b4c7d3c76a337d7db3bc8`, `ev_e954ffc766fa3c80f747d6f630e810f2104e09af889beda70a8b68622a077869`), supplemented by authorized interactive browser exploration (`browser` subagent).
- **Boundaries Respected:** Only publicly accessible and authorized user-level endpoints were inspected using the provided demo credentials (`9008110631` / `12345678`). No destructive mutations, real financial transfers, security bypasses, or admin-panel probing were performed.

## 2. Executive Summary of Confirmed Findings
WatchPay is a server-rendered PHP web application hosted behind Hostinger CDN (`x-hcdn-cache-status`, `panel`, `platform`, `x-powered-by`), enhanced with a custom vanilla JavaScript SPA-like partial page loader (`?page=<name>&ajax=1`) and background polling (`app.js?v=20261117-withdrawal-exact-1`).

### Key Functional Domains Discovered
1. **Authentication & Onboarding:** Mobile + Password login (`login.php`), OTP-based registration with referral code support (`register.php`), and OTP-based password recovery (`forgot_password.php`), plus logout (`logout.php`).
2. **Dashboard (`/user/`):** Greeting & UID copy pill, Available Balance with privacy mask toggle, Account Status (`STOPPED`/`ACTIVE`) with `Run Account` / `Stop Account` controls, 4 KPI cards (Today's Commission, Today's Volume, Total Commission, Total Withdraw), scrolling notice banner, 4-slide Information Poster modal, Refer & Earn banner, and Latest Transactions feed.
3. **Linked Accounts (`?page=accounts`, `?page=add-account`, `?page=activate-account`):** View linked bank/UPI accounts, inspect unmasked details modal (`get-account.php`), toggle account active/stopped state (`auto_activity.php`), 4-step Add Account wizard (Savings, Current, Corporate, UPI ID), and Security Deposit activation screen.
4. **Withdrawals (`?page=withdraw`):** Available balance display, minimum payout enforcement (`₹200.00`), custom account selector (disabling pending-approval accounts), withdrawal request form, and withdrawal history list.
5. **Transactions & Debit History (`?page=transactions`, `?page=today-volume-pay`):** Full chronological Credit/Debit feed and dedicated Auto Pay Debit History with Today's Total Volume & Total Debited summary.
6. **Referral Program (`?page=referral`):** Referral KPIs (Total Referrals, Activated, Pending Activation), copyable referral code & link, WhatsApp/native share actions, 3-step explainer, and Referred Users table.
7. **Notifications & Live Alerts (`?page=notifications`):** Device Web Push subscription toggle (`/api/push_config.php`, `push_subscribe.php`), live activity feed, plus background polling for broadcasts (`/api/get_broadcasts.php`), credit engine (`credit-engine.php`), and withdrawal alerts (`withdrawal-alert.php`) with audio notifications (`paytm-notification.mp3`, `truecaller-notification.mp3`).
8. **Customer Support (`?page=support`, `?page=online-support`):** 4 support channels (Telegram Support, Online Support, Official Channel, Work Proof Channel), FAQ accordion, and a full Online Support Ticketing system (`view=create`, `view=active`, `view=history`) with screenshot upload. Also includes a pre-login 3-step live chat launcher (`#wpChatLauncher`) on `login.php`.
9. **Profile & Account Settings (`?page=profile`):** Profile summary (`UID`, `Member since`, `PREMIUM MEMBER` badge), Edit Profile modal, Change Password modal, Bonus Code modal, How to Activate Account tutorial modal, APK download link, and Logout.

## 3. Unverified / Backend-Inaccessible Functionality
Because the reference server's PHP source code and database are inaccessible:
- **Server-side OTP delivery:** Exact SMS/WhatsApp provider used by `register.php` (`send_registration_otp`) and `forgot_password.php` (`send_otp`) is unverified.
- **Payment Gateway Integration:** Clicking `PAY SECURITY DEPOSIT` on `?page=activate-account` was intentionally avoided to prevent real financial transactions; exact gateway provider/webhook flow is unverified.
- **Credit Engine & Auto-Pay Rules:** `credit-engine.php` and `auto_activity.php` server-side matching/commission calculation intervals and bank-sync mechanisms are unverified.
- **Admin Panel:** No administrative routes were accessible or tested with the user-level credentials.
- **Broadcasts Endpoint:** `GET /api/get_broadcasts.php` returned `{"success":false,"message":"Server error"}` during observation, so its non-error payload schema is inferred from `app.js` (`broadcast_dismiss.php`).
