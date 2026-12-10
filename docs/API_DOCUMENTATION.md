# WatchPay API Documentation

All authenticated endpoints require a valid `wp_session` HTTP-only cookie.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Authenticate with `mobile` (10 digits) and `password` |
| `POST` | `/api/auth/register` | Register account with optional `ref` code and `otp` (`123456` demo) |
| `POST` | `/api/auth/forgot-password` | Reset password via `mobile`, `otp`, and `newPassword` |
| `POST` | `/api/auth/logout` | Destroy current session and clear cookie |
| `GET` | `/api/auth/me` | Return current user profile and unread notification count |
| `GET` | `/api/dashboard` | Return dashboard KPIs, 7-day analytics, and latest 5 transactions |
| `POST` | `/api/dashboard` | Toggle global account status (`{ action: "run" | "stop" }`) |
| `GET` | `/api/accounts` | List user's linked bank and UPI accounts |
| `POST` | `/api/accounts` | Create a new linked account (`SAVING`, `CURRENT`, `CORPORATE`, `UPI`) |
| `GET` | `/api/accounts/[id]` | Get full unmasked details for a specific linked account |
| `POST` | `/api/accounts/[id]/toggle` | Toggle individual linked account `ACTIVE` ↔ `INACTIVE` |
| `POST` | `/api/accounts/[id]/activate` | Complete sandbox security deposit activation |
| `GET` | `/api/withdrawals` | Return available balance, accounts, and withdrawal history |
| `POST` | `/api/withdrawals` | Submit a withdrawal (`min ₹200`), atomically updating balance & ledger |
| `GET` | `/api/transactions` | List transactions with optional `type` and `q` search filters |
| `GET` | `/api/referrals` | Return referral KPIs, code, and referred users list |
| `GET` | `/api/notifications` | Return recent notifications and push subscription state |
| `POST` | `/api/notifications` | `toggle_push` or `mark_all_read` |
| `GET` | `/api/support/tickets` | List user's support tickets |
| `POST` | `/api/support/tickets` | Create a new support ticket |
| `PATCH` | `/api/profile` | Update user's display name |
| `POST` | `/api/profile` | `change_password` or `apply_bonus` (`WELCOME50`, `WATCHPAY25`, `VIP100`) |
