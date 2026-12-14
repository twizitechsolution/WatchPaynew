import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCommissionRates } from "@/lib/commissionRates";

const ORDER_AMOUNTS = [100, 150, 200, 300, 500, 700, 900, 1000, 1200, 1500];
const SENDER_NAMES = [
  "Zoya",
  "Akriti",
  "Sandeep",
  "Amrita",
  "Asif",
  "Gagandeep",
  "Navdeep Singh",
  "Rachna",
  "Rahul Sharma",
  "Priya Verma",
];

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
  const usdtAmount = isCrypto
    ? CRYPTO_AMOUNTS[Math.floor(Math.random() * CRYPTO_AMOUNTS.length)]
    : 0;
  const amount = isCrypto
    ? Number((usdtAmount * usdtRate).toFixed(2))
    : ORDER_AMOUNTS[Math.floor(Math.random() * ORDER_AMOUNTS.length)];
  const rates = await getCommissionRates();
  const ratePct = rates[picked.type] ?? 12;
  const commission = Number((amount * (ratePct / 100)).toFixed(2));
  const senderName = SENDER_NAMES[Math.floor(Math.random() * SENDER_NAMES.length)];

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

  const txTitle = isCrypto
    ? `Received in ${bankDisplay} ($${usdtAmount})`
    : picked.type === "UPI"
      ? `Received in ${picked.upiApp || "UPI"}`
      : `Received in ${bankDisplay}`;
  const notifMessage = isCrypto
    ? `₹${commission.toLocaleString("en-IN")} commission (${ratePct}%) credited from $${usdtAmount} ${accTypeLabel} (Rate: ₹${usdtRate}/USDT)`
    : `₹${commission.toLocaleString("en-IN")} commission (${ratePct}%) credited from ${accTypeLabel} (Volume: ₹${amount.toLocaleString("en-IN")})`;

  const result = await prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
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
        type: "CREDIT",
        title: txTitle,
        amount: commission,
        orderAmount: amount,
        commissionRate: ratePct,
        direction: "IN",
        status: "COMPLETED",
        referenceId: `WP-ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      },
    });

    await tx.notification.create({
      data: {
        userId: user.id,
        title: "Commission Credited",
        message: notifMessage,
        category: "COMMISSION",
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

  return NextResponse.json({
    success: true,
    active: true,
    credits: [
      {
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
    today_commission: result.updatedUser.todayCommission,
    today_volume: result.updatedUser.todayVolume,
    total_commission: result.updatedUser.totalCommission,
    total_withdraw: result.updatedUser.totalWithdraw,
    recentTransactions: result.recentTransactions,
    unreadCount: result.unreadCount,
  });
}
