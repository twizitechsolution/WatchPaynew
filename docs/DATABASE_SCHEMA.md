# WatchPay — Database Schema Design

## Core Entities (Prisma / PostgreSQL)

1. **User**
   - `id` (Int, PK, autoincrement)
   - `uid` (String, unique, 5-char uppercase e.g. `KDQWP`)
   - `name` (String)
   - `mobile` (String, unique, 10 digits)
   - `passwordHash` (String)
   - `role` (Enum: `USER`, `ADMIN`, default `USER`)
   - `avatarUrl` (String, nullable)
   - `isPremium` (Boolean, default true)
   - `accountStatus` (Enum: `ACTIVE`, `STOPPED`, default `STOPPED`)
   - `availableBalance` (Decimal / Float, default `0`)
   - `todayCommission` (Decimal / Float, default `0`)
   - `todayVolume` (Decimal / Float, default `0`)
   - `totalCommission` (Decimal / Float, default `0`)
   - `totalWithdraw` (Decimal / Float, default `0`)
   - `referredById` (Int, nullable, FK → `User.id`)
   - `activeBonusCode` (String, nullable)
   - `bonusDiscount` (Float, default `0`)
   - `pushEnabled` (Boolean, default false)
   - `createdAt`, `updatedAt`

2. **Session**
   - `id` (String, PK, UUID/token)
   - `userId` (Int, FK → `User.id`)
   - `expiresAt` (DateTime)
   - `createdAt` (DateTime)

3. **LinkedAccount**
   - `id` (Int, PK, autoincrement)
   - `userId` (Int, FK → `User.id`)
   - `type` (Enum: `SAVING`, `CURRENT`, `CORPORATE`, `UPI`)
   - `status` (Enum: `PENDING_ACTIVATION`, `INACTIVE`, `ACTIVE`)
   - `holderName` (String, nullable)
   - `bankName` (String, nullable)
   - `accountNumber` (String, nullable)
   - `ifscCode` (String, nullable)
   - `branchName` (String, nullable)
   - `registeredMobile` (String)
   - `upiApp` (String, nullable)
   - `upiId` (String, nullable)
   - `accountPinHash` (String)
   - `securityDepositAmount` (Float, default `2000`)
   - `createdAt`, `updatedAt`

4. **Transaction**
   - `id` (Int, PK, autoincrement)
   - `userId` (Int, FK → `User.id`)
   - `linkedAccountId` (Int, nullable, FK → `LinkedAccount.id`)
   - `type` (Enum: `CREDIT`, `DEBIT`, `WITHDRAWAL`, `COMMISSION`, `DEPOSIT`)
   - `title` (String)
   - `amount` (Float)
   - `direction` (Enum: `IN`, `OUT`)
   - `status` (Enum: `COMPLETED`, `PENDING`, `FAILED`, default `COMPLETED`)
   - `referenceId` (String, unique)
   - `createdAt` (DateTime)

5. **Withdrawal**
   - `id` (Int, PK, autoincrement)
   - `userId` (Int, FK → `User.id`)
   - `linkedAccountId` (Int, FK → `LinkedAccount.id`)
   - `amount` (Float)
   - `methodLabel` (String, e.g. `Bank · ••••9164`)
   - `status` (Enum: `COMPLETED`, `PENDING`, `REJECTED`, default `COMPLETED`)
   - `createdAt` (DateTime)

6. **Notification**
   - `id` (Int, PK, autoincrement)
   - `userId` (Int, FK → `User.id`)
   - `title` (String)
   - `message` (String)
   - `category` (String)
   - `isRead` (Boolean, default false)
   - `createdAt` (DateTime)

7. **SupportTicket**
   - `id` (Int, PK, autoincrement)
   - `userId` (Int, FK → `User.id`)
   - `category` (String)
   - `uidRef` (String, nullable)
   - `transactionRef` (String, nullable)
   - `subject` (String)
   - `description` (String)
   - `attachmentUrl` (String, nullable)
   - `status` (Enum: `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, default `OPEN`)
   - `createdAt`, `updatedAt`

8. **SupportMessage** (for pre-login / ticket replies)
   - `id` (Int, PK, autoincrement)
   - `ticketId` (Int, nullable, FK → `SupportTicket.id`)
   - `senderRole` (Enum: `USER`, `SUPPORT`)
   - `message` (String)
   - `createdAt` (DateTime)
