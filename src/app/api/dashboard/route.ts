import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pickUniqueIndianName } from "@/lib/indianNames";
import { syncAndGetTodayStats } from "@/lib/dailyReset";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const recentTransactions = await prisma.transaction.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const rawLinkedAccounts = await prisma.linkedAccount.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  const statusRank: Record<string, number> = {
    ACTIVE: 0,
    INACTIVE: 1,
    PENDING_ACTIVATION: 2,
  };
  const linkedAccounts = [...rawLinkedAccounts].sort(
    (a, b) => (statusRank[a.status] ?? 3) - (statusRank[b.status] ?? 3)
  );
  const primaryAccount =
    linkedAccounts.find((a) => a.status === "ACTIVE") ||
    linkedAccounts.find((a) => a.status !== "PENDING_ACTIVATION") ||
    linkedAccounts[0] ||
    null;

  // Build 7-day analytics series from recent transactions
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);
  const allTx = await prisma.transaction.findMany({
    where: { userId: user.id, createdAt: { gte: sevenDaysAgo } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true, direction: true, amount: true },
  });

  const dayMap = new Map<string, { day: string; credit: number; debit: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    dayMap.set(key, { day: key, credit: 0, debit: 0 });
  }

  for (const t of allTx) {
    const key = t.createdAt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    const entry = dayMap.get(key);
    if (entry) {
      if (t.direction === "IN") entry.credit += t.amount;
      else entry.debit += t.amount;
    }
  }

  const todayStats = await syncAndGetTodayStats(user.id, {
    todayCommission: user.todayCommission,
    todayVolume: user.todayVolume,
  });

  return NextResponse.json({
    success: true,
    user: {
      uid: user.uid,
      name: user.name,
      accountStatus: user.accountStatus,
      availableBalance: user.availableBalance,
      todayCommission: todayStats.todayCommission,
      todayVolume: todayStats.todayVolume,
      totalCommission: user.totalCommission,
      totalWithdraw: user.totalWithdraw,
      linkedAccountsCount: linkedAccounts.length,
      primaryBank: primaryAccount
        ? {
            bankName: primaryAccount.bankName || "",
            ifscCode: primaryAccount.ifscCode || "",
            type: primaryAccount.type,
          }
        : null,
    },
    linkedAccounts: linkedAccounts.map((a) => ({
      id: a.id,
      type: a.type,
      status: a.status,
      holderName: a.holderName,
      bankName: a.bankName,
      accountNumber: a.accountNumber,
      ifscCode: a.ifscCode,
      upiApp: a.upiApp,
      upiId: a.upiId,
      walletApp: a.walletApp,
      walletAddress: a.walletAddress,
      network: a.network,
    })),
    recentTransactions,
    analytics: Array.from(dayMap.values()),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const action = body.action === "run" ? "ACTIVE" : body.action === "stop" ? "STOPPED" : null;
  if (!action) {
    return NextResponse.json({ success: false, message: "Invalid action" }, { status: 400 });
  }

  if (action === "ACTIVE") {
    const activeLinkedCount = await prisma.linkedAccount.count({
      where: { userId: user.id, status: "ACTIVE" },
    });
    if (activeLinkedCount === 0) {
      return NextResponse.json(
        { success: false, message: "Please activate your account first" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { accountStatus: "ACTIVE", sessionStartedAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "ACCOUNT_ACTIVE",
        details: "Dashboard account status set to ACTIVE",
      },
    });

    return NextResponse.json({
      success: true,
      accountStatus: updated.accountStatus,
      message: "Account is now running",
    });
  }

  // Stop Account: calculate session credits, debits, and settle remaining balance
  const sessionStart = user.sessionStartedAt ?? new Date(Date.now() - 60 * 60 * 1000);
  const sessionTxs = await prisma.transaction.findMany({
    where: {
      userId: user.id,
      createdAt: { gte: sessionStart },
      type: { in: ["CREDIT", "DEBIT"] },
    },
    orderBy: { createdAt: "asc" },
  });

  const totalCredits = sessionTxs
    .filter((t) => t.type === "CREDIT" && t.direction === "IN")
    .reduce((sum, t) => sum + (t.orderAmount ?? t.amount), 0);
  const totalDebits = sessionTxs
    .filter((t) => t.type === "DEBIT" && t.direction === "OUT")
    .reduce((sum, t) => sum + t.amount, 0);
  const remainingBalance = Number(Math.max(0, totalCredits - totalDebits).toFixed(2));

  const picked =
    (await prisma.linkedAccount.findFirst({
      where: { userId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    })) ||
    (await prisma.linkedAccount.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }));

  const settlementChunks: number[] = [];
  if (remainingBalance > 0 && picked) {
    if (remainingBalance > 1200) {
      const firstChunk = Math.round(remainingBalance * 0.6);
      const secondChunk = Number((remainingBalance - firstChunk).toFixed(2));
      settlementChunks.push(firstChunk, secondChunk);
    } else {
      settlementChunks.push(remainingBalance);
    }
  }

  const isCrypto = picked
    ? picked.type === "USDT_TRC20" || picked.type === "USDT_BEP20"
    : false;
  let usdtRate = 100;
  if (isCrypto) {
    const rateRow = await prisma.systemSetting.findUnique({
      where: { key: "USDT_INR_RATE" },
    });
    const parsedRate = rateRow ? Number(rateRow.value) : 100;
    if (Number.isFinite(parsedRate) && parsedRate > 0) usdtRate = parsedRate;
  }

  const bankDisplay = picked
    ? isCrypto
      ? picked.walletApp || "USDT Wallet"
      : (picked.bankName || "").trim() || "State Bank of India"
    : "State Bank of India";
  const last4 = picked
    ? isCrypto
      ? (picked.walletAddress || "0000").slice(-4)
      : picked.accountNumber
        ? picked.accountNumber.slice(-4)
        : picked.upiId || "0000"
    : "0000";
  const recentCounterparties = await prisma.transaction.findMany({
    where: { userId: user.id, counterparty: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 40,
    select: { counterparty: true },
  });
  const settleRecipient = pickUniqueIndianName(
    recentCounterparties.map((r) => r.counterparty)
  );

  const settleTitle = picked
    ? isCrypto
      ? `Sent via ${bankDisplay}`
      : picked.type === "UPI"
        ? `Paid / Sent via ${picked.upiApp || "UPI"}`
        : `Paid / Sent via ${bankDisplay}`
    : "Paid / Sent";

  const settleResult = await prisma.$transaction(async (tx) => {
    const updatedUser = await tx.user.update({
      where: { id: user.id },
      data: {
        accountStatus: "STOPPED",
        sessionStartedAt: null,
      },
    });

    for (let i = 0; i < settlementChunks.length; i++) {
      const chunk = settlementChunks[i];
      await tx.transaction.create({
        data: {
          userId: user.id,
          linkedAccountId: picked?.id ?? null,
          type: "DEBIT",
          title: settleTitle,
          counterparty: settleRecipient,
          amount: chunk,
          orderAmount: chunk,
          direction: "OUT",
          status: "COMPLETED",
          referenceId: `WP-STL-${Date.now()}-${i + 1}`,
        },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Session Settlement Debited",
          message: `Remaining session balance ₹${chunk.toLocaleString("en-IN")} debited via ${bankDisplay} on Stop Account.`,
          category: "DEBIT",
          isRead: false,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: "ACCOUNT_STOPPED",
        details: `Stopped session: credits ₹${totalCredits}, debits ₹${totalDebits}, settled ₹${remainingBalance}`,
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

    return { updatedUser, recentTransactions, unreadCount };
  });

  const settlementDebits = picked
    ? settlementChunks.map((chunk) => ({
        tx_type: "DEBIT" as const,
        account_id: picked.id,
        account_type: picked.type,
        is_crypto: isCrypto,
        usdt_amount: isCrypto ? Number((chunk / usdtRate).toFixed(2)) : 0,
        usdt_rate: usdtRate,
        wallet_app: picked.walletApp,
        wallet_address: picked.walletAddress,
        network: picked.network,
        bank_name: bankDisplay,
        account_number: picked.accountNumber,
        last4,
        upi_id: picked.upiId,
        upi_app: picked.upiApp,
        sender_name: settleRecipient,
        amount: chunk,
        commission: 0,
      }))
    : [];

  const todayStats = await syncAndGetTodayStats(user.id, {
    todayCommission: settleResult.updatedUser.todayCommission,
    todayVolume: settleResult.updatedUser.todayVolume,
  });

  return NextResponse.json({
    success: true,
    accountStatus: settleResult.updatedUser.accountStatus,
    message: "Account has been stopped",
    sessionSummary: {
      totalCredits,
      totalDebits,
      remainingBalance,
    },
    settlementDebits,
    available_balance: settleResult.updatedUser.availableBalance,
    today_commission: todayStats.todayCommission,
    today_volume: todayStats.todayVolume,
    total_commission: settleResult.updatedUser.totalCommission,
    total_withdraw: settleResult.updatedUser.totalWithdraw,
    recentTransactions: settleResult.recentTransactions,
    unreadCount: settleResult.unreadCount,
  });
}
