import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

  return NextResponse.json({
    success: true,
    user: {
      uid: user.uid,
      name: user.name,
      accountStatus: user.accountStatus,
      availableBalance: user.availableBalance,
      commissionWallet: user.commissionWallet,
      todayCommission: user.todayCommission,
      todayVolume: user.todayVolume,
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
  }

  const result = await prisma.$transaction(async (tx) => {
    const fresh = await tx.user.findUnique({
      where: { id: user.id },
      select: { availableBalance: true, commissionWallet: true },
    });

    const remaining =
      action === "STOPPED" && fresh && fresh.availableBalance > 0
        ? Number(fresh.availableBalance.toFixed(2))
        : 0;

    const updated = await tx.user.update({
      where: { id: user.id },
      data:
        remaining > 0
          ? {
              accountStatus: action,
              availableBalance: 0,
              todayVolume: { increment: remaining },
            }
          : { accountStatus: action },
    });

    if (remaining > 0) {
      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "DEBIT",
          title: "Auto Settlement Debit (Stopped)",
          amount: remaining,
          orderAmount: remaining,
          direction: "OUT",
          status: "COMPLETED",
          referenceId: `WP-STOP-${Date.now()}`,
        },
      });
      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Settlement Debited",
          message: `₹${remaining.toLocaleString("en-IN", { minimumFractionDigits: 2 })} remaining balance debited upon stopping account.`,
          category: "DEBIT",
          isRead: false,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: user.id,
        action: `ACCOUNT_${action}`,
        details:
          remaining > 0
            ? `Account stopped; remaining ₹${remaining} auto-debited`
            : `Dashboard account status set to ${action}`,
      },
    });

    const recentTransactions = await tx.transaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    return { updated, remaining, recentTransactions };
  });

  return NextResponse.json({
    success: true,
    accountStatus: result.updated.accountStatus,
    availableBalance: result.updated.availableBalance,
    todayVolume: result.updated.todayVolume,
    commissionWallet: result.updated.commissionWallet,
    debitedAmount: result.remaining,
    recentTransactions: result.recentTransactions,
    message:
      action === "ACTIVE"
        ? "Account is now running"
        : result.remaining > 0
          ? `Account stopped & ₹${result.remaining.toLocaleString("en-IN")} debited`
          : "Account has been stopped",
  });
}
