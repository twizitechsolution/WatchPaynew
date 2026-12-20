import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.user.findUnique({ where: { mobile: "9008110631" } });
  if (existing) {
    console.log("Seed data already exists.");
    return;
  }

  const passwordHash = await bcrypt.hash("12345678", 10);
  const pinHash = await bcrypt.hash("1234", 10);

  const mainUser = await prisma.user.create({
    data: {
      uid: "KDQWP",
      name: "Abhinav Meena",
      mobile: "9008110631",
      passwordHash,
      plainPassword: "12345678",
      role: "USER",
      isPremium: true,
      accountStatus: "STOPPED",
      availableBalance: 33565.0,
      todayCommission: 588.0,
      todayVolume: 0.0,
      totalCommission: 208385.0,
      totalWithdraw: 175000.0,
      isActivated: true,
      pushEnabled: false,
    },
  });

  // 3 Linked Accounts matching observed WatchPay reference
  const upiAcc = await prisma.linkedAccount.create({
    data: {
      userId: mainUser.id,
      type: "UPI",
      status: "PENDING_ACTIVATION",
      registeredMobile: "9008110631",
      upiApp: "PhonePe",
      upiId: "rajbir@ybl",
      accountPinHash: pinHash,
      securityDepositAmount: 2000,
    },
  });

  const currentAcc = await prisma.linkedAccount.create({
    data: {
      userId: mainUser.id,
      type: "CURRENT",
      status: "INACTIVE",
      holderName: "Vinod Kumar",
      bankName: "Sbi Bank",
      accountNumber: "389100459164",
      ifscCode: "SBIN0001523",
      branchName: "Jaipur Main",
      registeredMobile: "9008110631",
      upiId: "aehhdjd@ybl",
      accountPinHash: pinHash,
      securityDepositAmount: 2000,
    },
  });

  const savingAcc = await prisma.linkedAccount.create({
    data: {
      userId: mainUser.id,
      type: "SAVING",
      status: "ACTIVE",
      holderName: "Krishna Hardware",
      bankName: "State Bank of India",
      accountNumber: "441200892764",
      ifscCode: "SBIN0012345",
      branchName: "Kota Branch",
      registeredMobile: "9008110631",
      upiId: "krishnasaini342@ybl",
      accountPinHash: pinHash,
      securityDepositAmount: 2000,
    },
  });

  // Seed default Withdrawal Account for payouts
  await prisma.withdrawalAccount.create({
    data: {
      userId: mainUser.id,
      type: "BANK",
      holderName: "Abhinav Meena",
      bankName: "Sbi Bank",
      accountNumber: "389100459164",
      ifscCode: "SBIN0001523",
    },
  });

  // Withdrawal History (7 completed records)
  const withdrawalsData = [
    { amount: 18000, methodLabel: "Bank · ••••9164", daysAgo: 9, accId: currentAcc.id },
    { amount: 25000, methodLabel: "Bank · ••••9164", daysAgo: 14, accId: currentAcc.id },
    { amount: 32000, methodLabel: "Bank · ••••2764", daysAgo: 18, accId: savingAcc.id },
    { amount: 40000, methodLabel: "Bank · ••••9164", daysAgo: 22, accId: currentAcc.id },
    { amount: 28000, methodLabel: "Bank · ••••2764", daysAgo: 27, accId: savingAcc.id },
    { amount: 26000, methodLabel: "Bank · ••••9164", daysAgo: 31, accId: currentAcc.id },
    { amount: 6000, methodLabel: "Bank · ••••2764", daysAgo: 36, accId: savingAcc.id },
  ];

  for (const w of withdrawalsData) {
    await prisma.withdrawal.create({
      data: {
        userId: mainUser.id,
        linkedAccountId: w.accId,
        amount: w.amount,
        methodLabel: w.methodLabel,
        status: "COMPLETED",
        createdAt: new Date(Date.now() - w.daysAgo * 86400000),
      },
    });
  }

  // Transactions (Credits, Commissions, Auto Pay Debits, Withdrawals)
  const txList = [
    {
      type: "DEBIT",
      title: "Debit with Auto Pay - Current account (Today's Volume)",
      amount: 3750,
      direction: "OUT",
      daysAgo: 3,
      accId: currentAcc.id,
    },
    {
      type: "CREDIT",
      title: "Credit - Current",
      amount: 48,
      direction: "IN",
      daysAgo: 3,
      accId: currentAcc.id,
    },
    {
      type: "CREDIT",
      title: "Credit - Current",
      amount: 540,
      direction: "IN",
      daysAgo: 4,
      accId: currentAcc.id,
    },
    {
      type: "DEBIT",
      title: "Debit with Auto Pay - Current account (Today's Volume)",
      amount: 12500,
      direction: "OUT",
      daysAgo: 5,
      accId: currentAcc.id,
    },
    {
      type: "COMMISSION",
      title: "12% Commission Credited - Saving",
      amount: 1500,
      direction: "IN",
      daysAgo: 6,
      accId: savingAcc.id,
    },
    {
      type: "WITHDRAWAL",
      title: "Withdrawal - Bank · ••••9164",
      amount: 18000,
      direction: "OUT",
      daysAgo: 9,
      accId: currentAcc.id,
    },
  ];

  for (let i = 0; i < txList.length; i++) {
    const t = txList[i];
    await prisma.transaction.create({
      data: {
        userId: mainUser.id,
        linkedAccountId: t.accId,
        type: t.type,
        title: t.title,
        amount: t.amount,
        direction: t.direction,
        status: "COMPLETED",
        referenceId: `WP-TXN-${1000 + i}`,
        createdAt: new Date(Date.now() - t.daysAgo * 86400000),
      },
    });
  }

  // Notifications
  const notifList = [
    {
      title: "Debit with Auto Pay",
      message: "₹3,750.00 debited from Current account (••••9164) via Auto Pay.",
      category: "DEBIT",
      daysAgo: 3,
    },
    {
      title: "Commission Credited",
      message: "₹48.00 commission credited to your available balance.",
      category: "COMMISSION",
      daysAgo: 3,
    },
    {
      title: "Account Credited",
      message: "₹540.00 credited from Current account settlement.",
      category: "ACTIVITY",
      daysAgo: 4,
    },
    {
      title: "Commission Credited",
      message: "₹1,500.00 (12% commission) credited from Saving account.",
      category: "COMMISSION",
      daysAgo: 6,
    },
  ];

  for (const n of notifList) {
    await prisma.notification.create({
      data: {
        userId: mainUser.id,
        title: n.title,
        message: n.message,
        category: n.category,
        isRead: false,
        createdAt: new Date(Date.now() - n.daysAgo * 86400000),
      },
    });
  }

  // Referred Users (sample network)
  const referredNames = [
    { name: "Rahul Sharma", mobile: "9812345001", uid: "RHL01", activated: true, daysAgo: 2 },
    { name: "Priya Verma", mobile: "9812345002", uid: "PRY02", activated: true, daysAgo: 5 },
    { name: "Amit Patel", mobile: "9812345003", uid: "AMT03", activated: false, daysAgo: 7 },
    { name: "Suresh Yadav", mobile: "9812345004", uid: "SRS04", activated: false, daysAgo: 10 },
    { name: "Neha Gupta", mobile: "9812345005", uid: "NHG05", activated: true, daysAgo: 12 },
    { name: "Vikram Singh", mobile: "9812345006", uid: "VKM06", activated: false, daysAgo: 15 },
    { name: "Deepak Joshi", mobile: "9812345007", uid: "DPK07", activated: false, daysAgo: 18 },
    { name: "Karan Malhotra", mobile: "9812345008", uid: "KRN08", activated: false, daysAgo: 21 },
  ];

  for (const r of referredNames) {
    await prisma.user.create({
      data: {
        uid: r.uid,
        name: r.name,
        mobile: r.mobile,
        passwordHash,
        role: "USER",
        referredById: mainUser.id,
        isActivated: r.activated,
        createdAt: new Date(Date.now() - r.daysAgo * 86400000),
      },
    });
  }

  // Also create an Admin user for RBAC testing
  await prisma.user.create({
    data: {
      uid: "ADMIN",
      name: "WatchPay Admin",
      mobile: "9999999999",
      passwordHash,
      role: "ADMIN",
      isActivated: true,
    },
  });

  // Seed default Login Popup slides (manageable from Admin Panel)
  await prisma.loginPopup.createMany({
    data: [
      {
        badge: "SECURITY NOTICE",
        title: "Protect Your Account & Earnings",
        message:
          "Never share your password, Account PIN, or OTP with anyone. All account activations and deposits happen exclusively inside 1XPay.",
        buttonText: "Confirm & Next",
        isActive: true,
        sortOrder: 1,
      },
      {
        badge: "COMMISSION UPDATE",
        title: "Earn 12% Commission + 20% Referral",
        message:
          "Keep your account active to receive live UPI & bank settlement orders and earn 20% referral commission on every team activation.",
        buttonText: "Confirm & Next",
        isActive: true,
        sortOrder: 2,
      },
      {
        badge: "WITHDRAWAL POLICY",
        title: "Instant Verified Bank Payouts",
        message:
          "Minimum withdrawal is ₹200.00. Ensure your linked bank account or UPI ID is active before submitting a payout request.",
        buttonText: "Confirm",
        isActive: true,
        sortOrder: 3,
      },
    ],
  });

  const defaultSettings = [
    { key: "USDT_INR_RATE", value: "100" },
    { key: "rate_SAVING", value: "12" },
    { key: "rate_CURRENT", value: "13" },
    { key: "rate_CORPORATE", value: "15" },
    { key: "rate_UPI", value: "12" },
    { key: "rate_USDT_TRC20", value: "14" },
    { key: "rate_USDT_BEP20", value: "14" },
    { key: "deposit_SAVING", value: "2000" },
    { key: "deposit_CURRENT", value: "2000" },
    { key: "deposit_CORPORATE", value: "2000" },
    { key: "deposit_UPI", value: "2000" },
    { key: "deposit_USDT_TRC20", value: "2000" },
    { key: "deposit_USDT_BEP20", value: "2000" },
    { key: "running_SAVING", value: "500" },
    { key: "running_CURRENT", value: "500" },
    { key: "running_CORPORATE", value: "1000" },
    { key: "running_UPI", value: "500" },
    { key: "running_USDT_TRC20", value: "500" },
    { key: "running_USDT_BEP20", value: "500" },
    { key: "telegram_support_url", value: "https://t.me/1XPaypannel" },
    { key: "online_support_url", value: "/user/online-support" },
    { key: "official_channel_url", value: "https://t.me/+9pQXe_qqZL84YWU9" },
    { key: "work_panel_channel_url", value: "https://t.me/1XPaypannel" },
    { key: "work_proof_channel_url", value: "https://t.me/+3J8Lp3VOzVA4ZGE1" },
    { key: "watchpay_enabled", value: "0" },
    { key: "watchpay_base_url", value: "https://watchpay.cc" },
    { key: "watchpay_api_key", value: "" },
    { key: "watchpay_api_secret", value: "" },
    { key: "site_base_url", value: "https://1xpay.cc" },
  ];
  for (const s of defaultSettings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  const defaultBonusCodes = [
    { code: "WELCOME50", discountAmount: 500, maxUses: 100, isActive: true },
    { code: "1XPAY25", discountAmount: 250, maxUses: 100, isActive: true },
    { code: "VIP100", discountAmount: 1000, maxUses: 50, isActive: true },
  ];
  for (const b of defaultBonusCodes) {
    await prisma.bonusCode.upsert({
      where: { code: b.code },
      update: {},
      create: b,
    });
  }

  console.log("WatchPay seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
