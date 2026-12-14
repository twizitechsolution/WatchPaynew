import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const [users, accounts, withdrawals, tickets, popups, deposits, transactions] =
    await Promise.all([
      prisma.user.findMany({
        where: { role: "USER" },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          uid: true,
          name: true,
          mobile: true,
          plainPassword: true,
          isPremium: true,
          accountStatus: true,
          isActivated: true,
          availableBalance: true,
          todayCommission: true,
          todayVolume: true,
          totalCommission: true,
          totalWithdraw: true,
          bonusDiscount: true,
          createdAt: true,
        },
      }),
      prisma.linkedAccount.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { uid: true, name: true, mobile: true } },
        },
      }),
      prisma.withdrawal.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          user: { select: { uid: true, name: true, mobile: true } },
          withdrawalAccount: {
            select: {
              type: true,
              holderName: true,
              bankName: true,
              accountNumber: true,
              ifscCode: true,
              upiApp: true,
              upiId: true,
            },
          },
        },
      }),
      prisma.supportTicket.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { uid: true, name: true, mobile: true } },
        },
      }),
      prisma.loginPopup.findMany({
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      }),
      prisma.deposit.findMany({
        orderBy: { createdAt: "desc" },
        take: 60,
        include: {
          user: { select: { uid: true, name: true, mobile: true } },
          linkedAccount: {
            select: { type: true, bankName: true, upiApp: true, walletApp: true },
          },
        },
      }),
      prisma.transaction.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          user: { select: { uid: true, name: true, mobile: true } },
        },
      }),
    ]);

  // Build 7-day analytics series
  const dayMap = new Map<
    string,
    { day: string; credit: number; deposit: number; withdrawal: number }
  >();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    dayMap.set(key, { day: key, credit: 0, deposit: 0, withdrawal: 0 });
  }

  for (const t of transactions) {
    const key = t.createdAt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    const entry = dayMap.get(key);
    if (entry) {
      if (t.type === "CREDIT" || t.type === "COMMISSION") entry.credit += t.amount;
      else if (t.type === "DEPOSIT") entry.deposit += t.amount;
      else if (t.type === "WITHDRAWAL" || t.type === "DEBIT") entry.withdrawal += t.amount;
    }
  }

  const stats = {
    totalUsers: users.length,
    activeUsers: users.filter((u) => u.accountStatus === "ACTIVE").length,
    totalAccounts: accounts.length,
    activeAccounts: accounts.filter((a) => a.status === "ACTIVE").length,
    pendingAccounts: accounts.filter((a) => a.status === "PENDING_ACTIVATION").length,
    totalBalancePool: users.reduce((s, u) => s + u.availableBalance, 0),
    totalCommissionPaid: users.reduce((s, u) => s + u.totalCommission, 0),
    totalWithdrawals: withdrawals.reduce((s, w) => s + w.amount, 0),
    totalDepositsApproved: deposits
      .filter((d) => d.status === "approved")
      .reduce((s, d) => s + d.amount, 0),
    pendingDepositsCount: deposits.filter((d) => d.status === "pending").length,
    openTickets: tickets.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS").length,
  };

  return NextResponse.json({
    success: true,
    stats,
    chartSeries: Array.from(dayMap.values()),
    users,
    accounts,
    withdrawals,
    tickets,
    popups,
    deposits,
    transactions,
  });
}
