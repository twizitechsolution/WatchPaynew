import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCommissionRates } from "@/lib/commissionRates";
import { pickUniqueIndianName } from "@/lib/indianNames";
import { syncAndGetTodayStats } from "@/lib/dailyReset";

const ORDER_AMOUNTS = [100, 150, 200, 300, 500, 700, 900, 1000, 1200, 1500];

const IFSC_BANK_MAP: Record<string, string> = {
  SBIN: "State Bank of India",
  HDFC: "HDFC Bank",
  ICIC: "ICICI Bank",
  UTIB: "Axis Bank",
  SCBL: "Standard Chartered Bank",
  BKID: "Bank of India",
  KKBK: "Kotak Mahindra Bank",
  PUNB: "Punjab National Bank",
  CNRB: "Canara Bank",
  BARB: "Bank of Baroda",
  UBIN: "Union Bank of India",
  YESB: "Yes Bank",
  IDFB: "IDFC First Bank",
  INDB: "IndusInd Bank",
};

const KNOWN_BANK_KEYWORDS = [
  "sbi",
  "state bank",
  "hdfc",
  "icici",
  "axis",
  "standard chartered",
  "bank of india",
  "kotak",
  "punjab national",
  "pnb",
  "canara",
  "baroda",
  "union bank",
  "yes bank",
  "idfc",
  "indusind",
];

function resolveBankName(
  bankName: string | null,
  ifscCode: string | null,
  type: string
): string {
  const raw = (bankName || "").trim();
  const lower = raw.toLowerCase();
  if (raw && KNOWN_BANK_KEYWORDS.some((kw) => lower.includes(kw))) {
    return raw;
  }
  const ifscPrefix = (ifscCode || "").trim().slice(0, 4).toUpperCase();
  if (ifscPrefix && IFSC_BANK_MAP[ifscPrefix]) {
    return IFSC_BANK_MAP[ifscPrefix];
  }
  if (raw && lower.includes("bank")) {
    return raw;
  }
  if (type === "UPI") {
    return "State Bank of India";
  }
  return "State Bank of India";
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  if (user.accountStatus !== "ACTIVE") {
    return NextResponse.json({
      success: true,
      active: false,
      credits: [],
      available_balance: user.availableBalance,
      today_commission: user.todayCommission,
      today_volume: user.todayVolume,
      total_commission: user.totalCommission,
      total_withdraw: user.totalWithdraw,
    });
  }

  const accounts = await prisma.linkedAccount.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });

  if (accounts.length === 0) {
    return NextResponse.json({
      success: true,
      active: false,
      credits: [],
      available_balance: user.availableBalance,
      today_commission: user.todayCommission,
      today_volume: user.todayVolume,
      total_commission: user.totalCommission,
      total_withdraw: user.totalWithdraw,
    });
  }

  const picked = accounts[Math.floor(Math.random() * accounts.length)];
  const isCrypto = picked.type === "USDT_TRC20" || picked.type === "USDT_BEP20";

  let usdtRate = 100;
  if (isCrypto) {
    const rateRow = await prisma.systemSetting.findUnique({
      where: { key: "USDT_INR_RATE" },
    });
    const parsedRate = rateRow ? Number(rateRow.value) : 100;
    if (Number.isFinite(parsedRate) && parsedRate > 0) {
      usdtRate = parsedRate;
    }
  }

  const CRYPTO_AMOUNTS = [10, 12, 14, 18, 20, 24, 26, 30, 35, 50];
  const DEBIT_AMOUNTS = [204, 304, 350, 450, 506, 600, 750, 850, 950];

  // Track session order pool (ledger credits minus ledger debits) so debits never touch commission wallet
  const sessionStart = user.sessionStartedAt ?? new Date(Date.now() - 60 * 60 * 1000);
  const sessionTxs = await prisma.transaction.findMany({
    where: {
      userId: user.id,
      createdAt: { gte: sessionStart },
      type: { in: ["CREDIT", "DEBIT"] },
    },
    select: { type: true, direction: true, amount: true, orderAmount: true },
  });
  const sessionCredits = sessionTxs
    .filter((t) => t.type === "CREDIT" && t.direction === "IN")
    .reduce((sum, t) => sum + (t.orderAmount ?? t.amount), 0);
  const sessionDebits = sessionTxs
    .filter((t) => t.type === "DEBIT" && t.direction === "OUT")
    .reduce((sum, t) => sum + t.amount, 0);
  const sessionPool = Math.max(0, sessionCredits - sessionDebits);

  const canDebit = sessionPool >= 150;
  const shouldDebit = canDebit && Math.random() < 0.3;

  let isDebit = false;
  let usdtAmount = 0;
  let amount = 0;

  if (shouldDebit) {
    if (isCrypto) {
      const maxUsdt = Math.floor(sessionPool / usdtRate);
      if (maxUsdt >= 2) {
        isDebit = true;
        usdtAmount = Math.min(maxUsdt, [2, 3, 4, 5, 6, 8, 10][Math.floor(Math.random() * 7)]);
        amount = Number((usdtAmount * usdtRate).toFixed(2));
      }
    } else {
      const maxDebit = Math.floor(sessionPool);
      const eligible = DEBIT_AMOUNTS.filter((v) => v <= maxDebit);
      isDebit = true;
      amount =
        eligible.length > 0
          ? eligible[Math.floor(Math.random() * eligible.length)]
          : Math.max(100, Math.floor(maxDebit * 0.5));
    }
  }

  if (!isDebit) {
    usdtAmount = isCrypto
      ? CRYPTO_AMOUNTS[Math.floor(Math.random() * CRYPTO_AMOUNTS.length)]
      : 0;
    amount = isCrypto
      ? Number((usdtAmount * usdtRate).toFixed(2))
      : ORDER_AMOUNTS[Math.floor(Math.random() * ORDER_AMOUNTS.length)];
  }

  const rates = await getCommissionRates();
  const ratePct = rates[picked.type] ?? 12;
  const commission = isDebit ? 0 : Number((amount * (ratePct / 100)).toFixed(2));
  const recentCounterparties = await prisma.transaction.findMany({
    where: { userId: user.id, counterparty: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 40,
    select: { counterparty: true },
  });
  const senderName = pickUniqueIndianName(recentCounterparties.map((r) => r.counterparty));

  const accTypeLabel = isCrypto
    ? picked.type === "USDT_TRC20"
      ? "USDT TRC20"
      : "USDT BEP20"
    : picked.type === "UPI"
      ? "UPI"
      : picked.type.charAt(0) + picked.type.slice(1).toLowerCase();

  const bankDisplay = isCrypto
    ? picked.walletApp || "USDT Wallet"
    : resolveBankName(picked.bankName, picked.ifscCode, picked.type);

  const last4 = isCrypto
    ? (picked.walletAddress || "0000").slice(-4)
    : picked.accountNumber
      ? picked.accountNumber.slice(-4)
      : picked.upiId || "0000";

  const txTitle = isDebit
    ? isCrypto
      ? `Sent via ${bankDisplay} ($${usdtAmount})`
      : picked.type === "UPI"
        ? `Paid / Sent via ${picked.upiApp || "UPI"}`
        : `Paid / Sent via ${bankDisplay}`
    : isCrypto
      ? `Received in ${bankDisplay} ($${usdtAmount})`
      : picked.type === "UPI"
        ? `Received in ${picked.upiApp || "UPI"}`
        : `Received in ${bankDisplay}`;

  const notifTitle = isDebit ? "Amount Debited" : "Commission Credited";
  const notifCategory = isDebit ? "DEBIT" : "COMMISSION";
  const notifMessage = isDebit
    ? isCrypto
      ? `$${usdtAmount} (₹${amount.toLocaleString("en-IN")}) debited via ${bankDisplay}`
      : `₹${amount.toLocaleString("en-IN")} debited/sent via ${picked.type === "UPI" ? picked.upiApp || "UPI" : bankDisplay}`
    : isCrypto
      ? `₹${commission.toLocaleString("en-IN")} commission (${ratePct}%) credited from $${usdtAmount} ${accTypeLabel} (Rate: ₹${usdtRate}/USDT)`
      : `₹${commission.toLocaleString("en-IN")} commission (${ratePct}%) credited from ${accTypeLabel} (Volume: ₹${amount.toLocaleString("en-IN")})`;

  const result = await prisma.$transaction(async (tx) => {
    const updatedUser = isDebit
      ? await tx.user.findUniqueOrThrow({ where: { id: user.id } })
      : await tx.user.update({
          where: { id: user.id },
          data: {
            availableBalance: { increment: commission },
            todayCommission: { increment: commission },
            totalCommission: { increment: commission },
            todayVolume: { increment: amount },
          },
        });

    const newTx = await tx.transaction.create({
      data: {
        userId: user.id,
        linkedAccountId: picked.id,
        type: isDebit ? "DEBIT" : "CREDIT",
        title: txTitle,
        counterparty: senderName,
        amount: isDebit ? amount : commission,
        orderAmount: amount,
        commissionRate: isDebit ? null : ratePct,
        direction: isDebit ? "OUT" : "IN",
        status: "COMPLETED",
        referenceId: `WP-${isDebit ? "DEB" : "ORD"}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      },
    });

    await tx.notification.create({
      data: {
        userId: user.id,
        title: notifTitle,
        message: notifMessage,
        category: notifCategory,
        isRead: false,
      },
    });

    const recentTransactions = await tx.transaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    const unreadCount = await tx.notification.count({
      where: { userId: user.id, isRead: false },
    });

    return { updatedUser, newTx, recentTransactions, unreadCount };
  });

  const todayStats = await syncAndGetTodayStats(user.id, {
    todayCommission: result.updatedUser.todayCommission,
    todayVolume: result.updatedUser.todayVolume,
  });

  return NextResponse.json({
    success: true,
    active: true,
    credits: [
      {
        tx_type: isDebit ? "DEBIT" : "CREDIT",
        account_id: picked.id,
        account_type: picked.type,
        is_crypto: isCrypto,
        usdt_amount: usdtAmount,
        usdt_rate: usdtRate,
        wallet_app: picked.walletApp,
        wallet_address: picked.walletAddress,
        network: picked.network,
        bank_name: bankDisplay,
        account_number: picked.accountNumber,
        last4,
        upi_id: picked.upiId,
        upi_app: picked.upiApp,
        sender_name: senderName,
        amount,
        commission,
      },
    ],
    available_balance: result.updatedUser.availableBalance,
    today_commission: todayStats.todayCommission,
    today_volume: todayStats.todayVolume,
    total_commission: result.updatedUser.totalCommission,
    total_withdraw: result.updatedUser.totalWithdraw,
    recentTransactions: result.recentTransactions,
    unreadCount: result.unreadCount,
  });
}
