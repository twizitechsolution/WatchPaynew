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

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { accountStatus: action },
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: `ACCOUNT_${action}`,
      details: `Dashboard account status set to ${action}`,
    },
  });

  return NextResponse.json({
    success: true,
    accountStatus: updated.accountStatus,
    message: action === "ACTIVE" ? "Account is now running" : "Account has been stopped",
  });
}
